import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parse } from "yaml";
import { runCli } from "../../src/cli/index.js";
import { makeClientWithTools } from "../../src/core/behavioral/client.js";
import { computeRequestHash, type CassetteCaseFile, type CassetteSuiteIndex } from "../../src/core/cassette/index.js";

vi.mock("../../src/core/behavioral/client.js", async importActual => {
  const clients = await importActual<typeof import("../../src/core/behavioral/client.js")>();
  return {...clients, makeClientWithTools:vi.fn(clients.makeClientWithTools)};
});

const faults = vi.hoisted(() => ({commit:false, cleanup:false}));
vi.mock("node:fs", async importActual => {
  const fs = await importActual<typeof import("node:fs")>();
  return {
    ...fs,
    linkSync(source: string, target: string) {
      if (faults.commit && target.endsWith("/_suite-index.json")) {
        faults.commit = false;
        fs.writeFileSync(target, "foreign index");
      }
      fs.linkSync(source, target);
    },
    rmSync(path: string, options: Parameters<typeof fs.rmSync>[1]) {
      if (faults.cleanup && path.includes(".muster-cassette-stage-")) {
        faults.cleanup = false;
        throw new Error("synthetic private cleanup detail");
      }
      fs.rmSync(path, options);
    },
  };
});

let root: string;
let directory: string;
let manifest: string;
let cases: object[];
const fixture = resolve("examples/skills");
const endpoint = "http://127.0.0.1:49210/v1";
const secret = "synthetic-cassette-key";
const queries = parse(readFileSync(join(fixture, "trigger-queries/weather-skill-queries.yaml"), "utf8")) as {
  shouldTrigger: string[]; nearMiss: string[];
};
const tape = (name: string) => join(directory, name + ".json");
const read = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8"));
const write = (path: string, data: unknown) => writeFileSync(path, JSON.stringify(data));

async function cli(args: string[], json = true) {
  let stdout = "", stderr = "";
  const exit = await runCli(["skills", "run", manifest, ...(json ? ["--json"] : []), ...args], {
    out: text => { stdout += text; },
    err: text => { stderr += text; },
  });
  return {exit, stdout, stderr};
}

function flag(mode: string): string[] {
  return ["--cassette", directory, mode];
}

function payload(query: string, tool: string) {
  const call = queries.shouldTrigger.includes(query);
  return {
    id:"synthetic-result", model:"synthetic-served", usage:{completion_tokens:2},
    choices:[{
      finish_reason:call ? "tool_calls" : "stop",
      message:call
        ? {tool_calls:[{id:"synthetic-call", type:"function", function:{name:tool, arguments:'{"city":"test"}'}}]}
        : {content:"Synthetic no-call response"},
    }],
  };
}

function scriptedProvider(augment: (response: object) => object = response => response) {
  vi.stubEnv("MUSTER_ENDPOINT", endpoint);
  vi.stubEnv("MUSTER_API_KEY", secret);
  const fetch = vi.fn(async (_url: string, init: {body: string}) => {
    const request = JSON.parse(init.body);
    return Response.json(augment(payload(request.messages[0].content, request.tools[0].function.name)));
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

function offline() {
  for (const name of ["MUSTER_ENDPOINT", "MUSTER_BASE_URL", "MUSTER_API_KEY", "OPENAI_API_KEY"]) vi.stubEnv(name, undefined);
  vi.mocked(makeClientWithTools).mockClear();
  const never = vi.fn(async () => { throw new Error("Unexpected transport"); });
  vi.stubGlobal("fetch", never);
  return never;
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "skills-cassette-"));
  directory = join(root, "cassette");
  manifest = join(root, "manifest.json");
  const behavior = {
    type:"behavioral", profile:"base", querySetPath:join(fixture,"trigger-queries/weather-skill-queries.yaml"),
    runsPerQuery:2, threshold:0.5, isControl:false,
  };
  cases = [
    {id:"static", type:"static", profile:"base", skillDir:join(fixture,"valid/minimal"), expectations:{ok:true}},
    {...behavior, id:"weather", skillDir:join(fixture,"valid/weather-lookup")},
    {...behavior, id:"sibling", skillDir:join(fixture,"valid/minimal")},
  ];
  write(manifest, {cases});
  offline();
});

afterEach(() => {
  faults.commit = false;
  faults.cleanup = false;
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  rmSync(root, {force:true, recursive:true});
});

it("round-trips full raw call and no-call bytes and uses tools and indexed repeats", async () => {
  const provider = scriptedProvider();
  const record = await cli(flag("--record"));
  expect(record).toMatchObject({exit:0, stderr:""});
  expect(provider).toHaveBeenCalledTimes(80);
  const first = read<CassetteCaseFile>(tape("weather")).exchanges;
  const sibling = read<CassetteCaseFile>(tape("sibling")).exchanges;
  const trigger = first[0];
  const noCall = first.find(item => item.request.messages[0].content === queries.nearMiss[0]);
  expect(trigger).toMatchObject({kind:"chatWithTools", ordinal:1});
  if (trigger.kind !== "chatWithTools") throw new Error("Expected raw tool exchange");
  expect(trigger.response).toEqual(payload(queries.shouldTrigger[0], "weather-lookup"));
  expect(noCall?.response).toEqual(payload(queries.nearMiss[0], "weather-lookup"));
  expect(trigger.request.messages).toEqual(sibling[0].request.messages);
  expect(trigger.requestHash).not.toBe(sibling[0].requestHash);
  expect(first[1]).toMatchObject({requestHash:trigger.requestHash, ordinal:2});
  expect(read<CassetteSuiteIndex>(tape("_suite-index")).cases).toEqual([{id:"weather",runs:2},{id:"sibling",runs:2}]);
  const never = offline();
  vi.stubEnv("MUSTER_BASE_URL", endpoint);
  const replay = await cli(flag("--replay"));
  expect(replay).toEqual(await cli(flag("--replay")));
  expect(replay).toMatchObject({exit:0, stderr:""});
  const {replayed,...verdict} = JSON.parse(replay.stdout);
  expect(replayed).toBe(true);
  expect(verdict).toEqual(JSON.parse(record.stdout));
  expect((await cli(flag("--replay"), false)).stdout).toContain("[replayed]");
  expect(never).not.toHaveBeenCalled();
  expect(makeClientWithTools).not.toHaveBeenCalled();
  expect(await cli([...flag("--replay"), "--runs", "1"])).toMatchObject({exit:2, stdout:"", stderr:expect.stringContaining("conflicts")});
});

it("offers ordered competitors on both axes, replays exact requests and fails closed on a changed description", async () => {
  const distractorTools = [
    {name:"trip-planner", description:"Suggest travel itineraries."},
    {name:"calendar-helper", description:"Find dates for meetings."},
  ];
  cases[1] = {...cases[1], distractorTools};
  write(manifest, {cases});
  const provider = scriptedProvider();
  const recorded = await cli(flag("--record"));
  expect(recorded).toMatchObject({exit:0, stderr:""});
  const weather = read<CassetteCaseFile>(tape("weather")).exchanges;
  const expected = [
    {type:"function", function:expect.objectContaining({name:"weather-lookup"})},
    ...distractorTools.map(tool => ({type:"function", function:tool})),
  ];
  const requests = weather.map(exchange => {
    if (exchange.kind !== "chatWithTools") throw new Error("Expected raw tool requests");
    expect(exchange.request.tools).toEqual(expected);
    expect(computeRequestHash(exchange.request)).toBe(exchange.requestHash);
    return exchange.request;
  });
  const first = requests[0]!;
  expect(first.messages[0]?.content).toBe(queries.shouldTrigger[0]);
  expect(requests.some(r => r.messages[0]?.content === queries.nearMiss[0])).toBe(true);
  expect(provider).toHaveBeenCalledTimes(80);

  const never = offline();
  const replayed = await cli(flag("--replay"));
  expect(replayed).toMatchObject({exit:0, stderr:""});
  expect(JSON.parse(replayed.stdout)).toEqual({...JSON.parse(recorded.stdout), replayed:true});
  const changedTools = [{...distractorTools[0]!, description:"Suggest routes for short trips."}, distractorTools[1]!];
  cases[1] = {...cases[1], distractorTools:changedTools};
  write(manifest, {cases});
  const changedRequest = {...first, tools:[
    first.tools[0], ...changedTools.map(tool => ({type:"function", function:tool})),
  ]};
  const changedHash = computeRequestHash(changedRequest);
  expect(changedHash).not.toBe(weather[0]?.requestHash);
  const stale = await cli(flag("--replay"));
  expect(stale).toMatchObject({exit:1, stderr:""});
  const result = JSON.parse(stale.stdout);
  expect(result.results[1]).toMatchObject({id:"weather", passed:false, stale:true,
    staleExchanges:expect.arrayContaining([{kind:"chatWithTools", ordinal:1, requestHash:changedHash}]),
  });
  expect(result.results[2]).toEqual(JSON.parse(recorded.stdout).results[2]);
  expect(never).not.toHaveBeenCalled();
  expect(makeClientWithTools).not.toHaveBeenCalled();
});

it("forces a native-compliant near-miss stale case to fail and preserves the later sibling", async () => {
  scriptedProvider();
  const {stdout} = await cli(flag("--record"));
  const pristine = JSON.parse(stdout);
  const file = read<CassetteCaseFile>(tape("weather"));
  const index = file.exchanges.findIndex(item => item.request.messages[0].content === queries.nearMiss[0]);
  const [miss] = file.exchanges.splice(index + 1, 1);
  write(tape("weather"), file);
  const never = offline();
  const replay = await cli(flag("--replay"));
  expect(replay.exit).toBe(1);
  const data = JSON.parse(replay.stdout);
  expect(data).toMatchObject({replayed:true, failed:1, skipped:0});
  expect(data.results[1]).toMatchObject({
    skipped:false, passed:false, stale:true, nearMissAxis:{passed:true}, shouldTriggerAxis:{passed:true},
    staleExchanges:[{kind:"chatWithTools", ordinal:2, requestHash:miss.requestHash}],
  });
  expect(JSON.stringify(data.results[2])).toBe(JSON.stringify(pristine.results[2]));
  expect((await cli(flag("--replay"), false)).stdout).toContain("[cassette stale]");
  expect(never).not.toHaveBeenCalled();
});

it("fails absent and empty replay, preserves native skips and leaves static-only output unmarked", async () => {
  for (const prepare of [() => {}, () => mkdirSync(directory)]) {
    prepare();
    const missing = await cli(flag("--replay"));
    expect(missing.exit).toBe(1);
    expect(JSON.parse(missing.stdout)).toMatchObject({replayed:true, passed:1, failed:2, skipped:0});
  }
  expect(JSON.parse((await cli([])).stdout)).toMatchObject({passed:1, failed:0, skipped:2});
  expect((await cli([], false)).stdout).not.toContain("[replayed]");
  write(manifest, {cases:cases.slice(0,1)});
  for (const json of [true, false]) expect(await cli(flag("--replay"), json)).toEqual(await cli([], json));
});

it("explains an empty recording on a static-only manifest without creating a cassette", async () => {
  write(manifest, {cases: cases.slice(0,1)});
  const absent = await cli(flag("--record"));
  expect(absent).toMatchObject({exit:0});
  expect(absent.stderr).toContain("no eligible cases");
  expect(existsSync(directory)).toBe(false);
  mkdirSync(directory);
  writeFileSync(tape("keep"), "foreign data");
  for (const extra of [[], ["--force"]]) {
    const populated = await cli([...flag("--record"), ...extra]);
    expect(populated).toMatchObject({exit:0});
    expect(populated.stderr).toContain("no eligible cases");
    expect(readdirSync(directory)).toEqual(["keep.json"]);
    expect(readFileSync(tape("keep"), "utf8")).toBe("foreign data");
  }
});

it("rejects malformed preflight input, unsafe counts and record without endpoint", async () => {
  expect(await cli(flag("--record"))).toMatchObject({exit:2, stdout:""});
  for (const args of [["--replay"], ["--cassette", directory], [...flag("--replay"), "--record"],
    [...flag("--replay"), "--runs", "9007199254740993"], ["--runs", "2"]]) {
    expect(await cli(args)).toMatchObject({exit:2, stdout:""});
  }
  mkdirSync(directory);
  writeFileSync(tape("weather"), Buffer.from([0xff]));
  expect(await cli(flag("--replay"))).toMatchObject({exit:2, stdout:"", stderr:expect.stringContaining("cassette metadata")});
});

it.each([secret, endpoint, endpoint.replace("http:", "HTTP:") + "/", "MUSTER_API_KEY"])("refuses a synthetic forbidden echo in raw keys or values", async sentinel => {
  for (const nested of [{[sentinel]:"benign"}, {data:sentinel}]) {
    scriptedProvider(response => ({...response, nested:[nested]}));
    const recorded = await cli(flag("--record"));
    expect(recorded).toMatchObject({exit:2, stdout:"", stderr:expect.stringContaining("Unsafe cassette content")});
    expect(recorded.stderr).not.toContain(sentinel);
    expect(readdirSync(root)).toEqual(["manifest.json"]);
  }
});

it("never replaces existing recordings and rolls back its own additions on precommit failure", async () => {
  const provider = scriptedProvider();
  mkdirSync(directory);
  writeFileSync(tape("unrelated"), "foreign data");
  faults.commit = true;
  expect(await cli(flag("--record"))).toMatchObject({exit:2, stdout:"", stderr:expect.stringContaining("Cannot publish")});
  expect(readdirSync(directory).sort()).toEqual(["_suite-index.json", "unrelated.json"]);
  expect(readFileSync(tape("_suite-index"), "utf8")).toBe("foreign index");
  expect(readFileSync(tape("unrelated"), "utf8")).toBe("foreign data");

  rmSync(tape("_suite-index"));
  expect((await cli(flag("--record"))).exit).toBe(0);
  const files = readdirSync(directory);
  const before = files.map(name => readFileSync(join(directory, name), "utf8"));
  provider.mockClear();
  expect(await cli(flag("--record"))).toMatchObject({exit:2, stdout:"", stderr:expect.stringContaining("already exists")});
  expect(provider).not.toHaveBeenCalled();
  expect(files.map(name => readFileSync(join(directory, name), "utf8"))).toEqual(before);
});

it("re-records an existing cassette with --force", async () => {
  const provider = scriptedProvider();
  expect((await cli(flag("--record"))).exit).toBe(0);
  provider.mockClear();
  expect((await cli(flag("--record"))).exit).toBe(2);
  expect(provider).not.toHaveBeenCalled();
  expect((await cli([...flag("--record"), "--force"])).exit).toBe(0);
  expect(provider).toHaveBeenCalled();
});

it("keeps the native verdict and reports only a safe warning when postcommit cleanup fails", async () => {
  scriptedProvider();
  const native = await cli([]);
  faults.cleanup = true;
  const record = await cli(flag("--record"));
  expect(record.exit).toBe(native.exit);
  expect(record.stdout).toBe(native.stdout);
  expect(record.stderr).toBe("muster: cassette recorded, but temporary file cleanup was incomplete\n");
  expect(read<CassetteSuiteIndex>(tape("_suite-index")).cases).toHaveLength(2);
});
