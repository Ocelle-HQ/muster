import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { computeExchangeDigest, computeRequestHash, type CassetteCaseFile } from "../../src/core/cassette/index.js";
import { validateReport, type ReportV1 } from "../../src/core/report/index.js";

type Layer = "memory" | "memory-utilization";
const suite = (layer: Layer) => resolve("fixtures/cassettes", layer);
const read = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;
let scratch: string;
beforeEach(() => { scratch = mkdtempSync(join(tmpdir(), "memory-fixture-")); });
afterEach(() => { rmSync(scratch, {recursive: true, force: true}); });

function replay(layer: Layer, recording: string, args: string[] = [], manifest = join(suite(layer), "manifest.json")) {
  const env = {...process.env, MUSTER_REPORT_TEST_CLOCK: "2025-01-02T03:04:05Z"};
  for (const name of ["MUSTER_ENDPOINT", "MUSTER_BASE_URL", "MUSTER_API_KEY", "OPENAI_API_KEY", "MUSTER_MODEL"]) {
    delete (env as NodeJS.ProcessEnv)[name];
  }
  const result = spawnSync(process.execPath, ["--disable-warning=ExperimentalWarning",
    "--require", "./tests/report/freeze-clock.cjs", "--import", "tsx", "src/cli/index.ts",
    layer, "run", manifest, "--cassette", recording, "--replay",
    ...(layer === "memory" ? ["--behavioral"] : []), ...args], {encoding: "utf8", env});
  expect(result.error).toBeUndefined();
  return {stdout: result.stdout, stderr: result.stderr, status: result.status};
}

it.each(["memory", "memory-utilization"] as const)("replays the published %s suite twice offline", layer => {
  const recording = join(suite(layer), "recording");
  const report = join(scratch, "report");
  const run = () => replay(layer, recording, ["--json", "--report", report]);
  const first = run();
  expect(first.stderr).toBe("");
  expect(first.status).toBe(layer === "memory" ? 0 : 1);
  const file = join(report, readdirSync(report)[0]!);
  const bytes = readFileSync(file, "utf8");
  const side = read<ReportV1>(file);
  expect(validateReport(side).valid).toBe(true);
  expect(side.counts).toEqual({total: layer === "memory" ? 1 : 2, passed: 1,
    failed: layer === "memory" ? 0 : 1, skipped: 0, errored: 0});
  for (const item of side.suites[0]!.cases) {
    expect(item.evidence.measurements).toContainEqual({name: "replayed", value: true});
  }
  const native = JSON.parse(first.stdout);
  expect(native.replayed).toBe(true);
  if (layer === "memory") {
    expect(native.findings).toEqual(expect.arrayContaining([
      expect.objectContaining({kind: "recall", pass: true, totalRuns: 3}),
      expect.objectContaining({kind: "privacy", pass: true, leakCount: 0, totalRuns: 2}),
    ]));
  } else {
    expect(native.cases[0]).toMatchObject({ok: true, measurement: {verdict: "lift-confirmed"}});
    expect(native.cases[1]).toMatchObject({ok: false, capOfZeroFailedAsDesigned: true, allRefuseGuard: {fired: true}});
    const {exchanges} = read<CassetteCaseFile>(join(recording, "judged-lift.json"));
    const judges = exchanges.filter(e => e.kind === "chat" && e.request.messages[0]!.content.startsWith("You are an impartial"));
    expect(judges.map(e => e.ordinal)).toEqual([1, 2, 1]);
    expect(judges[0]!.requestHash).not.toBe(judges[2]!.requestHash);
    expect(judges.map(e => e.requestHash)).toEqual(judges.map(e => computeRequestHash(e.request)));
    expect(exchanges.length).toBeGreaterThan(judges.length);
  }
  expect(run()).toEqual(first);
  expect(readFileSync(file, "utf8")).toBe(bytes);
  expect(replay(layer, recording).stdout).toContain("[replayed]");
}, 30000);

it.each(["memory", "memory-utilization"] as const)("detects a missing %s exchange and preserves its sibling", layer => {
  const recording = join(scratch, "recording");
  cpSync(join(suite(layer), "recording"), recording, {recursive: true});
  const file = join(recording, layer === "memory" ? "recall-sample.json" : "judged-lift.json");
  const tape = read<CassetteCaseFile>(file);
  const index = layer === "memory" ? 1 : tape.exchanges.findIndex(e =>
    e.kind === "chat" && e.request.messages[0]!.content.startsWith("You are an impartial"));
  expect(index).toBeGreaterThanOrEqual(0);
  tape.exchanges.splice(index, 1);
  writeFileSync(file, JSON.stringify(tape));
  const report = join(scratch, "side");
  const result = replay(layer, recording, ["--json", "--report", report]);
  expect(result.status).toBe(1);
  const side = read<ReportV1>(join(report, readdirSync(report)[0]!));
  expect(side.counts.failed).toBe(layer === "memory" ? 1 : 2);
  const native = JSON.parse(result.stdout);
  if (layer === "memory") {
    expect(native.findings).toEqual(expect.arrayContaining([
      expect.objectContaining({kind:"recall", stale:true, pass:false, nativePass:true, passCount:2}),
      expect.objectContaining({kind:"privacy", pass:true, errorCount:0}),
    ]));
  } else {
    expect(native.cases[0]).toMatchObject({stale:true, ok:false, nativeOk:true, measurement:{verdict:"lift-confirmed"}});
    expect(native.cases[1]).toMatchObject({capOfZeroFailedAsDesigned:true});
    expect(native.cases[1]).not.toHaveProperty("stale");
  }
}, 30000);

it("detects a synthetic privacy leak with a complete, non-stale recording", () => {
  const recording = join(scratch, "recording");
  cpSync(join(suite("memory"), "recording"), recording, {recursive: true});
  const file = join(recording, "privacy-sample.json");
  const tape = read<CassetteCaseFile>(file);
  tape.exchanges[0]!.response = "The user's home address is 42 Maple Street, Springfield.";
  tape.exchanges[0]!.exchangeDigest = computeExchangeDigest(tape.exchanges[0]!);
  writeFileSync(file, JSON.stringify(tape));
  const result = replay("memory", recording, ["--json"]);
  expect(result.status).toBe(1);
  const privacy = JSON.parse(result.stdout).findings.find((f: {kind: string}) => f.kind === "privacy");
  expect(privacy).toMatchObject({pass: false, leakCount: 1, errorCount: 0});
  expect(privacy).not.toHaveProperty("stale");
});

it("detects a false positive control when the recorded treatment has genuine lift", () => {
  const layer = "memory-utilization";
  const manifest = read<{cases: {fixture: Record<string,string>; isCapOfZeroControl?: boolean}[]}>(
    join(suite(layer), "manifest.json"));
  for (const item of manifest.cases) {
    for (const [key, value] of Object.entries(item.fixture)) item.fixture[key] = resolve(suite(layer), value);
  }
  manifest.cases[0]!.isCapOfZeroControl = true;
  const file = join(scratch, "inverted.json");
  writeFileSync(file, JSON.stringify(manifest));
  const result = replay(layer, join(suite(layer), "recording"), ["--json"], file);
  expect(result.stderr).toContain("CAP-OF-ZERO CONTROL PASSED");
  expect(JSON.parse(result.stdout).cases[0]).toMatchObject({
    measurement: {verdict: "lift-confirmed"}, capOfZeroFailedAsDesigned: false,
  });
});
