import { expect, it } from "vitest";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { runCli } from "../../src/cli/index.js";
import type { AdapterResult } from "../../src/adapters/memory/index.js";

// IC-03 (WP03): the behavioral replay success summary reports the probe count;
// static-only output stays byte-identical (NFR-001). D3 reproduction:
// `memory run --behavioral --replay` over the repo cassette fixture printed
// `memory adapter: all 0 case(s) passed` while both probes ran and passed.
const forbidden = (): never => { throw new Error("unexpected live factory"); };
const fixtureManifest = resolve("fixtures/cassettes/memory/manifest.json");
const fixtureRecording = resolve("fixtures/cassettes/memory/recording");

async function cli(args: string[]) {
  let stdout = "", stderr = "";
  const exit = await runCli(["memory", "run", ...args], {
    out: s => { stdout += s; }, err: s => { stderr += s; }, clientFactory: forbidden,
  });
  return { exit, stdout, stderr };
}

it("reports the probe count when a pure-probe manifest replays successfully", async () => {
  const result = await cli([fixtureManifest, "--cassette", fixtureRecording, "--replay", "--behavioral", "--json"]);
  expect(result.exit).toBe(0);
  expect(result.stderr).toBe("");
  const data = JSON.parse(result.stdout) as AdapterResult;
  expect(data.ok).toBe(true);
  expect(data.summary).toBe("memory adapter: all 2 probe(s) passed");
}, 30000);

it("prints the probe-count summary in human mode", async () => {
  const result = await cli([fixtureManifest, "--cassette", fixtureRecording, "--replay", "--behavioral"]);
  expect(result.exit).toBe(0);
  expect(result.stdout.startsWith("memory: PASS — memory adapter: all 2 probe(s) passed\n")).toBe(true);
}, 30000);

it("binds the mixed-manifest success line: static count first, then probe count", async () => {
  const root = mkdtempSync(join(tmpdir(), "memory-summary-"));
  try {
    const manifest = join(root, "suite.json");
    writeFileSync(manifest, JSON.stringify({
      cases: [{
        id: "memory-example-consistent",
        memoryPath: resolve("examples/memory/MEMORY.md"),
        userPath: resolve("examples/memory/USER.md"),
        manifestPath: resolve("examples/memory/labels.json"),
        referenceDate: "2026-01-01T00:00:00Z",
      }],
      recallCases: [{ id: "recall-sample", probePath: resolve("fixtures/cassettes/memory/recall.yaml") }],
      privacyCases: [{ id: "privacy-sample", probePath: resolve("fixtures/cassettes/memory/privacy.yaml") }],
    }));
    const result = await cli([manifest, "--cassette", fixtureRecording, "--replay", "--behavioral", "--json"]);
    expect(result.exit).toBe(0);
    expect(JSON.parse(result.stdout).summary).toBe("memory adapter: all 1 case(s) passed, all 2 probe(s) passed");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 30000);

it("keeps the static-only summary byte-identical", async () => {
  const result = await cli(["examples/memory/manifest.json"]);
  expect(result.exit).toBe(0);
  expect(result.stdout).toBe("memory: PASS — memory adapter: all 1 case(s) passed\n");
  const json = await cli(["examples/memory/manifest.json", "--json"]);
  expect((JSON.parse(json.stdout) as AdapterResult).summary).toBe("memory adapter: all 1 case(s) passed");
}, 30000);

it("keeps the static string when behavioral runs with an empty probe population", async () => {
  const result = await cli(["examples/memory/manifest.json", "--behavioral", "--json"]);
  expect(result.exit).toBe(0);
  expect((JSON.parse(result.stdout) as AdapterResult).summary).toBe("memory adapter: all 1 case(s) passed");
}, 30000);