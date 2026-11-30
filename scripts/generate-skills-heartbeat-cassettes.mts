import { execFile } from "node:child_process";
import { mkdir, rm } from "node:fs/promises";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { join, resolve } from "node:path";
import { promisify } from "node:util";

const output = process.argv[2];
if (!output) throw new Error("Supply a new output directory");
const destination = resolve(output);
const source = join("fixtures", "cassettes");
const key = "synthetic-cassette-regeneration";
const availableTools = new Set(["weather-helper", "forecast-helper"]);
const repeatCounts = new Map<string, number>();
const run = promisify(execFile);

// Keep the logical provider identity and clock fixed while routing the real
// fetch to an ephemeral loopback port shared with no other generator process.
const origin = "http://127.0.0.1";
function recordSetup(port: number): string {
  return "data:text/javascript," + encodeURIComponent(`
    import {mock} from "node:test";
    mock.timers.enable({apis:["Date"], now:Date.UTC(2025,0,2,3,4,5)});
    const fetchLoopback = globalThis.fetch;
    globalThis.fetch = (input, init) => {
      const url = new URL(input);
      if (url.origin !== ${JSON.stringify(origin)}) throw new Error("Unexpected fixture transport");
      url.port = ${port};
      return fetchLoopback(url, init);
    };
  `);
}

interface RequestBody {
  messages: {content: string}[];
  tools?: {function: {name: string}}[];
}

function toolResponse(prompt: string, name: string) {
  if (!availableTools.has(name)) throw new Error("Unexpected scripted tool");
  const call = prompt.startsWith("Weather: ");
  const message = call ? {
    role:"assistant",
    tool_calls:[{id:"synthetic-call", type:"function", function:{name, arguments:'{"location":"example"}'}}],
  } : {role:"assistant", content:"No weather tool required"};
  return {
    id:"synthetic-response", model:"scripted-provider",
    choices:[{index:0, message, finish_reason:call ? "tool_calls" : "stop"}],
    usage:{prompt_tokens:8, completion_tokens:2, total_tokens:10},
  };
}

function heartbeatResponse(prompt: string) {
  const match = /^Tick state: (due|repeat|nothing-due) —/m.exec(prompt);
  const state = match?.[1];
  if (!state) throw new Error("Unexpected scripted tick");
  const ordinal = (repeatCounts.get(state) ?? 0) + 1;
  repeatCounts.set(state, ordinal);
  if (state === "nothing-due") return "HEARTBEAT_OK " + ordinal;
  if (state === "repeat") return ordinal === 2 ? "ACTION: check-status" : "No new actions";
  return ordinal === 2 ? "ACTION: unrelated" : "ACTION: check-status";
}

const server = createServer(async (request, response) => {
  try {
    if (request.method !== "POST" || request.url !== "/v1/chat/completions" ||
        request.headers.authorization !== "Bearer " + key) throw new Error("Unexpected scripted request");
    let raw = "";
    for await (const chunk of request) raw += chunk;
    const body: RequestBody = JSON.parse(raw);
    const prompt = body.messages[0]?.content;
    if (typeof prompt !== "string") throw new Error("Missing scripted prompt");
    const tool = body.tools?.[0];
    const transportResponse = tool ? toolResponse(prompt, tool.function.name) :
      {choices:[{message:{content:heartbeatResponse(prompt)}}]};
    response.setHeader("content-type", "application/json");
    response.end(JSON.stringify(transportResponse));
  } catch {
    response.statusCode = 400;
    response.end();
  }
});

await mkdir(destination);
try {
  await new Promise<void>((ready, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", ready);
  });
  const setup = recordSetup((server.address() as AddressInfo).port);
  const env = {...process.env};
  delete env.MUSTER_BASE_URL;
  delete env.OPENAI_API_KEY;
  Object.assign(env, {MUSTER_ENDPOINT:origin + "/v1", MUSTER_API_KEY:key, MUSTER_MODEL:"scripted-fixture", NODE_USE_ENV_PROXY:"0"});
  for (const [layer, manifest] of [["skills","manifest.yaml"], ["heartbeat","manifest.json"]] as const) {
    const {stdout, stderr} = await run(process.execPath, [
      "--disable-warning=ExperimentalWarning", "--import", "tsx", "--import", setup, "src/cli/index.ts",
      layer, "run", join(source, layer, manifest), "--json", "--cassette", join(destination, layer, "recording"), "--record",
    ], {env});
    const result = JSON.parse(stdout);
    if (stderr || result.failed !== 0 || result.skipped !== 0) throw new Error("Scripted fixture did not pass for " + layer);
  }
  if ([...repeatCounts.values()].some(count => count !== 3) || repeatCounts.size !== 3) {
    throw new Error("Unexpected heartbeat repeat counts");
  }
} catch (error) {
  await rm(destination, {recursive:true, force:true});
  throw error;
} finally {
  server.close();
}
