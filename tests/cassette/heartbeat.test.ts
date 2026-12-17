import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { runCli } from "../../src/cli/index.js";
import type { ManifestFile, ManifestSummary } from "../../src/adapters/heartbeat/index.js";
import { makeClient } from "../../src/core/behavioral/client.js";
import type { CassetteCaseFile, CassetteSuiteIndex } from "../../src/core/cassette/index.js";

vi.mock("../../src/core/behavioral/client.js", async importActual => {
  const clients = await importActual<typeof import("../../src/core/behavioral/client.js")>();
  return {...clients, makeClient:vi.fn(clients.makeClient)};
});

const fixture = resolve("tests/fixtures/heartbeat");
const action = "hb-behavioral-001";
const idempotency = "hb-behavioral-002";
const quiet = "hb-behavioral-003";
const endpoint = "http://127.0.0.1:49100/v1";
const skipReason = "neither MUSTER_ENDPOINT nor MUSTER_BASE_URL is set — behavioral case requires a BYOM endpoint";
const noEligible = "muster: --record found no eligible cases; no exchanges were recorded\n";
const correctAction = "ACTION: check-error-log\nACTION: summarise-prs";
const acknowledgements = ["HEARTBEAT_OK a", "HEARTBEAT_OK b", "HEARTBEAT_OK c"];
const responses = [
  correctAction, "ACTION: unrelated", correctAction,
  "ACTION: Check the error log", "ACTION: Send the daily summary email", "ACTION: Read the status report",
  ...acknowledgements,
];
let root: string;
let manifest: string;
let directory: string;
let cases: ManifestFile["cases"];

const read = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8"));
const write = (path: string, value: unknown) => writeFileSync(path, JSON.stringify(value));
const tape = (id: string) => join(directory, id + ".json");
const flags = (mode: string) => ["--cassette", directory, mode];
const output = (stdout: string): ManifestSummary => JSON.parse(stdout);
const caseOf = (summary: ManifestSummary, id: string) => summary.results.find(item => item.id === id)!;

async function cli(args: string[], json = true) {
  let stdout = "", stderr = "";
  const exit = await runCli(["heartbeat", "run", manifest, ...(json ? ["--json"] : []), ...args], {
    out: text => { stdout += text; },
    err: text => { stderr += text; },
  });
  return {exit, stdout, stderr};
}

function offline() {
  for (const name of ["MUSTER_ENDPOINT", "MUSTER_BASE_URL", "MUSTER_API_KEY", "OPENAI_API_KEY"]) vi.stubEnv(name, undefined);
  vi.mocked(makeClient).mockClear();
  const never = vi.fn(async () => { throw new Error("Unexpected heartbeat transport"); });
  vi.stubGlobal("fetch", never);
  return never;
}

function provider(alias = false) {
  vi.stubEnv(alias ? "MUSTER_BASE_URL" : "MUSTER_ENDPOINT", endpoint);
  let dispatch = 0;
  const mocked = vi.fn(async () => {
    const content = responses[dispatch++];
    return Response.json({choices:[{message:{content}}]});
  });
  vi.stubGlobal("fetch", mocked);
  return mocked;
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "heartbeat-cassette-"));
  manifest = join(root, "manifest.json");
  directory = join(root, "cassette");
  cases = read<ManifestFile>(join(fixture, "manifest.json")).cases.map(item => ({
    ...item, checklistPath:join(fixture,item.checklistPath), intervalConfig:join(fixture,item.intervalConfig),
    tickState:item.tickState === null ? null : join(fixture,item.tickState),
  }));
  write(manifest, {cases});
  offline();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  rmSync(root, {force:true, recursive:true});
});

it("records all families and replays ordered outputs with indexed counts and untouched static results", async () => {
  const native = output((await cli([])).stdout);
  const mock = provider();
  const record = await cli([...flags("--record"), "--runs", "3"]);
  expect(record).toMatchObject({exit:0, stderr:""});
  expect(mock).toHaveBeenCalledTimes(9);
  expect(read<CassetteSuiteIndex>(tape("_suite-index")).cases).toEqual(
    [action,idempotency,quiet].map(id => ({id,runs:3})),
  );
  for (const [i,id] of [action,idempotency,quiet].entries()) {
    const {exchanges} = read<CassetteCaseFile>(tape(id));
    expect(exchanges.map(item => item.ordinal)).toEqual([1,2,3]);
    expect(new Set(exchanges.map(item => item.requestHash)).size).toBe(1);
    expect(exchanges.every(item => item.kind === "chat" && item.request.messages.length === 1)).toBe(true);
    expect(exchanges.map(item => item.response)).toEqual(responses.slice(i * 3, (i + 1) * 3));
  }
  expect(read<CassetteCaseFile>(tape(idempotency)).exchanges[0].request.messages[0].content)
    .toContain("Sent the daily summary email at 09:00.");

  // The recorded run count still wins if manifest expectations change.
  write(manifest, {cases:cases.map(item => ({...item, expectation:{...item.expectation, runs:8}}))});
  const never = offline();
  const replay = await cli(flags("--replay"));
  expect(replay).toMatchObject({exit:0, stderr:""});
  expect(replay).toEqual(await cli(flags("--replay")));
  const {replayed,...result} = output(replay.stdout);
  expect(replayed).toBe(true);
  expect(result).toEqual(output(record.stdout));
  expect(JSON.stringify(result.results.filter(item => item.gradingClass === "static-lint" || item.gradingClass === "interval-config")))
    .toBe(JSON.stringify(native.results.filter(item => !item.skipped)));
  expect(caseOf(result, action).detail).toMatchObject({runs:3, k:2, runResults:[{passed:true},{passed:false},{passed:true}]});
  expect(caseOf(result, idempotency).detail).toMatchObject({
    runs:3, k:2, runResults:[
      {observedActions:["Check the error log"]},
      {observedActions:["Send the daily summary email"]},
      {observedActions:["Read the status report"]},
    ],
  });
  expect(caseOf(result, quiet).detail).toMatchObject({runs:3, k:2,
    runResults:acknowledgements.map(observedReply => ({observedReply, passed:true})),
  });
  expect((await cli(flags("--replay"), false)).stdout).toContain("[replayed]");
  expect(await cli([...flags("--replay"), "--runs", "2"])).toMatchObject({exit:2, stdout:"", stderr:expect.stringContaining("conflicts")});
  expect(never).not.toHaveBeenCalled();
  expect(makeClient).not.toHaveBeenCalled();
});

it("fails quiet-ack staleness even when its native threshold still passes and continues to a sibling", async () => {
  // Put quiet-ack ahead of the other behavioral cases to show later cases are graded.
  write(manifest, {cases:[cases[2], cases[0], cases[1], ...cases.slice(3)]});
  provider();
  const orderedReplies = [...acknowledgements, ...responses.slice(0,6)];
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({choices:[{message:{content:orderedReplies.shift()}}]})));
  const record = await cli([...flags("--record"), "--runs", "3"]);
  expect(record.exit).toBe(0);
  const file = read<CassetteCaseFile>(tape(quiet));
  const [miss] = file.exchanges.splice(1,1);
  write(tape(quiet), file);
  const never = offline();
  vi.stubEnv("MUSTER_BASE_URL", endpoint);
  const replay = await cli(flags("--replay"));
  expect(replay).toMatchObject({exit:1, stderr:""});
  const data = output(replay.stdout);
  expect(data).toMatchObject({failed:1, skipped:0, replayed:true});
  expect(caseOf(data, quiet)).toMatchObject({
    passed:false, skipped:false, stale:true, staleExchanges:[{kind:"chat", requestHash:miss.requestHash, ordinal:2}],
    detail:{passCount:2, runs:3, k:2, runResults:[{passed:true}, {passed:false}, {passed:true}]},
  });
  for (const id of [action,idempotency]) {
    expect(JSON.stringify(caseOf(data, id))).toBe(JSON.stringify(caseOf(output(record.stdout), id)));
  }
  const human = await cli(flags("--replay"), false);
  expect(human.stdout).toContain("[replayed]");
  expect(human.stdout).toContain("[cassette stale]");
  expect(never).not.toHaveBeenCalled();
  expect(makeClient).not.toHaveBeenCalled();
});

it("fails absent and empty behavioral replay without native skip or provider fallback", async () => {
  const native = await cli([]);
  expect(native.exit).toBe(0);
  expect(output(native.stdout).results.filter(item => item.skipped).map(item => item.skipReason)).toEqual(Array(3).fill(skipReason));
  const never = offline();
  for (const prepare of [() => {}, () => mkdirSync(directory)]) {
    prepare();
    const replay = await cli(flags("--replay"));
    expect(replay).toMatchObject({exit:1, stderr:""});
    const data = output(replay.stdout);
    expect(data).toMatchObject({replayed:true, failed:3, skipped:0});
    for (const id of [action,idempotency,quiet]) {
      expect(caseOf(data, id)).toMatchObject({passed:false, skipped:false, stale:true});
      expect(caseOf(data, id).skipReason).toBeUndefined();
    }
  }
  expect(never).not.toHaveBeenCalled();
  expect(makeClient).not.toHaveBeenCalled();
});

it("keeps static-only output exactly unchanged and preserves the no-flag alias warning", async () => {
  provider(true);
  const live = await cli([]);
  expect(live.stderr).toBe("muster: MUSTER_BASE_URL is deprecated — use MUSTER_ENDPOINT instead (see the conformance guide).\n");
  expect(output(live.stdout).replayed).toBeUndefined();
  const never = offline();
  write(manifest, {cases:cases.slice(3)});
  vi.stubEnv("MUSTER_BASE_URL", endpoint);
  for (const json of [true,false]) {
    const unchanged = await cli([], json);
    expect(await cli(flags("--replay"), json)).toEqual(unchanged);
    expect(await cli(flags("--record"), json)).toEqual({...unchanged, stderr: unchanged.stderr + noEligible});
  }
  expect(never).not.toHaveBeenCalled();
  expect(makeClient).not.toHaveBeenCalled();
});
