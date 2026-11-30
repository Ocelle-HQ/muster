import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { runCli as RunCli } from "../../src/cli/index.js";

const { runCli } = await import(pathToFileURL(resolve("src/cli/index.ts")).href) as { runCli: typeof RunCli };
const [mode, ...args] = process.argv.slice(2);
const endpoint = "http://baseline.invalid/v1";
const reply = "A deterministic sample response.";

if (mode.startsWith("a2a-")) {
  process.env.MUSTER_A2A_ENDPOINT = endpoint;
} else if (mode === "alias" || mode === "both") {
  process.env.MUSTER_BASE_URL = "http://alias-baseline.invalid/v1";
  if (mode === "both") process.env.MUSTER_ENDPOINT = endpoint;
  process.env.MUSTER_API_KEY = "stub-key";
}

globalThis.fetch = async () => {
  if (mode === "a2a-error") return new Response("controlled offline failure", { status: 503 });
  if (mode === "a2a-reply") {
    return Response.json({
      jsonrpc: "2.0",
      result: { kind: "message", contextId: "baseline-context", parts: [{ kind: "text", text: reply }] },
    });
  }
  if (mode === "alias" || mode === "both") {
    return Response.json({ choices: [{ message: { content: reply } }] });
  }
  throw new Error("network is disabled in baseline capture");
};

process.exitCode = await runCli(args, {
  clientFactory: () => ({
    async chat() {
      if (mode === "error") throw new Error("controlled offline transport failure");
      return reply;
    },
  }),
  skillsTriggerClientFactory: () => ({
    async chatWithTools() {
      return null;
    },
  }),
});
