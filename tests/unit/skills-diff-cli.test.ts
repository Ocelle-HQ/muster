import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { copyFileSync, cpSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { runCli } from "../../src/cli/index.js";

const names = ["track", "returns"];
function report(revision: boolean, excludedExpectation = "ambiguous") {
  const cases = [
    ["out", "Where is my parcel?", "track", revision ? "ttr" : "trr"],
    ["back", "Has my return arrived?", "returns", revision ? "rtt" : "rrt"],
    ["same", "Check shipping", "track", revision ? "trn" : "trr"],
    ["partial", "Where now?", "track", revision ? "tt" : "te"],
    ["excluded", revision ? "changed" : "original", excludedExpectation, "u"],
  ];
  const confusions = new Map<string, { expected: string; observed: string; count: number; queryIds: string[] }>();
  const queries = cases.map(([id, text, expected, sequence]) => {
    const routes = [...sequence];
    const candidates = names.map((name, i) => ({ name, count: routes.filter(r => r === ["t", "r"][i]).length }));
    const none = routes.filter(r => r === "n").length;
    for (const { name, count } of [...candidates, { name: "none", count: none }]) {
      if (!count || expected === "ambiguous" || expected === name) continue;
      const key = expected + "/" + name;
      const pair = confusions.get(key) ?? { expected, observed: name, count: 0, queryIds: [] };
      pair.count += count;
      pair.queryIds.push(id);
      confusions.set(key, pair);
    }
    const outcomes = {
      t: { kind: "candidate", name: "track" }, r: { kind: "candidate", name: "returns" }, n: { kind: "none" },
      e: { kind: "endpoint_error" }, u: { kind: "unknown_name", name: "diagnostic" }
    };
    const attempts = routes.map((r, i) => ({ repeat: i + 1, outcome: outcomes[r as keyof typeof outcomes] }));
    return {
      id, text, expected, scheduled: 3, attempted: routes.length, attempts, scored: expected === "ambiguous" ? 0 : routes.length,
      correct: candidates.find(c => c.name === expected)?.count ?? 0, routeCounts: { candidates, none },
      errorCounts: { unknown_name: routes.filter(r => r === "u").length, endpoint_error: routes.filter(r => r === "e").length, malformed_reply: 0, multiple_calls: 0 }
    };
  });
  const sum = (key: "correct" | "scored" | "scheduled" | "attempted") => queries.reduce((s, q) => s + q[key], 0);
  return {
    schemaVersion: 1, status: "completed", candidates: names.map((name, i) => ({ name, descriptionSha256: (revision && !i ? "b" : "a").repeat(64) })),
    settings: { runs: 3, model: "offline", offeredOrder: names, toolChoice: "auto", sampling: {}, endpointIdentity: { status: "usable", origin: "https://example.org", path: "/v1" } },
    queries, confusions: [...confusions.values()], totals: { correct: sum("correct"), scored: sum("scored"), attempted: sum("attempted"), scheduled: sum("scheduled"), accuracy: sum("correct") / sum("scored") }
  };
}
let dir: string;
function save(name: string, data: unknown) {
  const path = join(dir, name);
  writeFileSync(path, JSON.stringify(data));
  return path;
}
let args: string[];
const fetchTrap = vi.fn(() => { throw new Error("unexpected fetch"); });
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "muster-diff-"));
  vi.stubGlobal("fetch", fetchTrap);
  args = ["skills", "diff", save("baseline", report(false)), save("revision", report(true)), "--splits",
    save("splits", ["out", "back", "same"].map(id => ({ id, split: id === "same" ? "held-out" : "tuning" })))];
});
afterEach(() => {
  vi.unstubAllGlobals();
  rmSync(dir, { recursive: true, force: true });
  expect(fetchTrap).not.toHaveBeenCalled();
});
async function invoke(argv: string[]) {
  let stdout = "", stderr = "";
  const code = await runCli(argv, { out: s => { stdout += s; }, err: s => { stderr += s; } });
  return { code, stdout, stderr };
}
it("exits zero on opposing movements and prints both route margins and split totals", async () => {
  const { code, stdout, stderr } = await invoke(args);
  expect(code).toBe(0);
  expect(stderr).toBe("");
  expect(stdout).toContain("track  " + "a".repeat(64) + " -> " + "b".repeat(64));
  expect(stdout).toContain("Control differences: none");
  expect(stdout).toContain("Baseline settings:");
  expect(stdout).toContain("Revision settings:");
  expect(stdout).toContain("tuning  3/6 -> 3/6");
  expect(stdout).toContain("held-out  1/3 -> 1/3");
  expect(stdout).toContain("unassigned  1/3 -> 2/3");
  const settings = stdout.indexOf("Baseline settings:");
  const details = stdout.indexOf('  "back"  regressed');
  expect(settings).toBeGreaterThan(stdout.indexOf("unassigned  1/3 -> 2/3"));
  expect(details).toBeGreaterThan(stdout.indexOf("Description fingerprints"));
  expect(stdout.slice(0, settings).match(/eligible \d+, excluded \d+, ambiguous \d+/g)).toHaveLength(3);
  for (const [id, movement, text, label] of [
    ["back", "regressed", "Has my return arrived?", "returns"],
    ["out", "improved", "Where is my parcel?", "track"],
  ]) {
    const block = stdout.split('  "' + id + '"  ' + movement)[1]?.split(/\n  "/)[0];
    expect(block).toContain('"' + text + '"  expected "' + label + '"');
    expect(block).toContain("baseline routes: returns 2, track 1, none 0\n    revision routes: returns 1, track 2, none 0\n");
    expect(block).toContain("marginal changes: returns -1, track +1, none 0");
  }
  expect(stdout).toMatch(/"same"  unchanged[^\n]*distribution changed[\s\S]*?none \+1/);
  expect(stdout).toMatch(/"partial"  improved[^\n]*1\/3 -> 2\/3[^\n]*endpoint_error -1/);
});
it.each([
  { kind: "excluded", label: "excluded 1, ambiguous 0", sharedText: false },
  { kind: "ambiguous", label: "excluded 0, ambiguous 1", sharedText: true },
])("marks accuracy unavailable for a split with only an $kind row", async ({ label, sharedText }) => {
  const expectation = sharedText ? "ambiguous" : "track";
  save("baseline", report(false, expectation));
  const revision = report(true, expectation);
  if (sharedText) revision.queries[4].text = "original";
  save("revision", revision);
  save("splits", [
    { id: "excluded", split: "held-out" },
    ...["out", "back", "same", "partial"].map(id => ({ id, split: "tuning" })),
  ]);
  const human = await invoke(args);
  expect(human).toMatchObject({ code: 0, stderr: "" });
  expect(human.stdout).toMatch(/unassigned  0\/0 -> 0\/0 expected hits  \(accuracy unavailable\)/);
  expect(human.stdout).toMatch(/tuning  5\/12 -> 6\/12 expected hits\n[^\n]+\n  Scored eligible labeled rows: errors 1 -> 0, missing 1 -> 1/);
  expect(human.stdout).toMatch(/held-out  0\/0 -> 0\/0 expected hits  \(accuracy unavailable\)/);
  expect(human.stdout).toContain(label);
  expect(human.stdout).toContain("Scored eligible labeled rows: errors 0 -> 0, missing 0 -> 0");
  expect(human.stdout).toContain('baseline coverage: observed 1/3, missing 2, errors {"endpoint_error":0,"malformed_reply":0,"multiple_calls":0,"unknown_name":1}');
  const machine = await invoke([...args, "--json"]);
  expect(machine.code).toBe(0);
  const summary = JSON.parse(machine.stdout).summaries.find((s: { split: string }) => s.split === "held-out");
  const zero = { hits: 0, scheduled: 0, accuracy: null, errors: 0, missing: 0 };
  expect(summary).toMatchObject({ baseline: zero, revision: zero });
});

it("emits pure deterministic JSON retaining excluded attempts and the scheduled denominator", async () => {
  const response = await invoke(["--json", ...args]);
  expect(response.code).toBe(0);
  expect(await invoke([...args, "--json"])).toEqual(response);
  const { summaries, queries } = JSON.parse(response.stdout);
  expect(summaries[2].baseline.accuracy).toBe(1 / 3);
  expect(summaries[2].revision.accuracy).toBe(2 / 3);
  expect(summaries[2].excluded).toEqual([{ id: "excluded", reasons: ["query-text"] }]);
  expect(queries.find((q: { id: string }) => q.id === "excluded").baseline.attempts).toEqual([{ repeat: 1, outcome: { kind: "unknown_name", name: "diagnostic" } }]);
  expect(queries.find((q: { id: string }) => q.id === "same")).toMatchObject({
    movement: "unchanged", distributionChanged: true,
    margins: [{ name: "returns", delta: -1 }, { name: "track", delta: 0 }, { name: "none", delta: 1 }],
  });
  expect(queries.find((q: { id: string }) => q.id === "partial")).toMatchObject({ affected: true, errorDelta: { endpoint_error: -1 } });
  const legacy = await invoke(["--json", ...args.slice(0, 4)]);
  expect(JSON.parse(legacy.stdout).summaries[2].eligibleCount).toBe(4);
});
const heldOut = { id: "out", split: "held-out" };
it.each([
  { label: "non-array", value: {}, diagnostic: /array.*splits/i },
  { label: "non-record", value: [null], diagnostic: /splits entry/i },
  { label: "unknown split", value: [{ id: "out", split: "private" }], diagnostic: /splits entry/i },
  { label: "unknown ID", value: [{ id: "private", split: "tuning" }], diagnostic: /unknown query ID/i },
  { label: "equal duplicates", value: [heldOut, heldOut], diagnostic: /duplicate query ID/i },
  { label: "conflicting duplicates", value: [heldOut, { id: "out", split: "tuning" }], diagnostic: /duplicate query ID/i },
])("rejects $label in split assignments", async ({ value, diagnostic }) => {
  save("splits", value);
  const response = await invoke(args);
  expect(response).toMatchObject({ code: 2, stdout: "" });
  expect(response.stderr).toMatch(diagnostic);
  expect(response.stderr).not.toContain("private");
});
it.each(["contradictory count", "unsupported version", "unsupported status"])(
  "rejects %s in a saved revision", async flaw => {
    const revision = report(true);
    revision.settings.model = "private-model-sentinel";
    if (flaw === "contradictory count") revision.queries[0].correct = 1000;
    if (flaw === "unsupported version") revision.schemaVersion = 1000;
    if (flaw === "unsupported status") revision.status = "private-status-sentinel";
    save("revision", revision);
    const response = await invoke([...args, "--json"]);
    expect(response).toMatchObject({ code: 2, stdout: "" });
    expect(response.stderr).toContain("revision: Invalid routing evidence:");
    expect(response.stderr).not.toMatch(/private|1000/);
  }
);
it("identifies a rejected operand without echoing identity, invalid JSON or a path", async () => {
  const b = report(true);
  b.settings.endpointIdentity.origin = "https://private@example.org";
  save("revision", b);
  for (const invalid of ["identity", "json", "missing"]) {
    if (invalid === "json") writeFileSync(args[3], "private");
    if (invalid === "missing") args[3] = join(dir, "private");
    const response = await invoke(args);
    expect(response).toMatchObject({ code: 2, stdout: "" });
    expect(response.stderr).toContain("revision");
    expect(response.stderr).not.toContain("private");
  }
});
it("escapes terminal controls and delimiters while preserving machine strings", async () => {
  const injected = "hello\u009b|\u202e\n\u001b";
  for (const revision of [false, true]) {
    const r = report(revision);
    r.settings.model = injected;
    r.queries[0].text = injected;
    save(revision ? "revision" : "baseline", r);
  }
  expect((await invoke(args)).stdout).not.toMatch(/[\u009b|\u202e\u001b]/);
  expect(JSON.parse((await invoke([...args, "--json"])).stdout).settings.baseline.model).toBe(injected);
});

it("runs the compiled bin offline and demonstrates the scripted comparison phases", () => {
  const root = fileURLToPath(new URL("../../", import.meta.url));
  const compiled = join(dir, "dist");
  execFileSync(process.execPath, [
    join(root, "node_modules/typescript/bin/tsc"), "--project", join(root, "tsconfig.json"),
    "--noCheck", "--declaration", "false", "--sourceMap", "false", "--outDir", compiled,
  ]);
  copyFileSync(join(root, "src/adapters/rfc1/schema.json"), join(compiled, "adapters/rfc1/schema.json"));
  symlinkSync(join(root, "node_modules"), join(dir, "node_modules"), "junction");
  copyFileSync(join(root, "package.json"), join(dir, "package.json"));
  const trap = join(dir, "fetch-trap.mjs");
  writeFileSync(trap, "globalThis.fetch = function denyProviderRequest() { process.exit(79); };");
  const child = (argv: string[]) => spawnSync(process.execPath, ["--import", trap, ...argv], {
    cwd: dir, env: {}, encoding: "utf8", timeout: 15000,
  });
  expect(child(["--eval", "process.exit(globalThis.fetch.name === 'denyProviderRequest' ? 0 : 1)"]).status).toBe(0);
  const result = child([join(compiled, "cli/index.js"), ...args, "--json"]);
  expect(result.stderr).toBe("");
  expect(result.status).toBe(0);
  expect(JSON.parse(result.stdout).summaries[0].revision.hits).toBe(3);

  const example = join(dir, "examples/skills-diff");
  cpSync(join(root, "examples/skills-diff"), example, { recursive: true });
  const scripted = spawnSync(process.execPath, [join(example, "scripted.mjs")], {
    cwd: dir, env: {}, encoding: "utf8", timeout: 20000,
  });
  expect(scripted.stderr).toBe("");
  expect(scripted.status).toBe(0);
  expect(scripted.stdout).toMatch(/Fresh tuning expected hits: 3\/6 -> 3\/6[\s\S]+Revision frozen after 12 tuning requests\.[\s\S]+Fresh held-out expected hits: 8\/9 -> 9\/9[\s\S]+Saved tuning replay expected hits: 3\/6 -> 3\/6/);
  const tuning = scripted.stdout.split("Revision frozen")[0];
  expect(tuning).toContain('"Where is the package you shipped me?" (expected track-order): improved 1/3 -> 2/3');
  expect(tuning).toContain('"Where is the package I shipped back to you?" (expected manage-return): regressed 2/3 -> 1/3');
  const routes = "    routes: track-order 1, manage-return 2, none 0 -> track-order 2, manage-return 1, none 0";
  expect(tuning.split(routes)).toHaveLength(3);
}, 30000);

it("rejects distinct serialized sampling seeds that round to the same number", async () => {
  const baseline = JSON.stringify(report(false)).replace('"sampling":{}', '"sampling":{"seed":9007199254740992}');
  const revision = JSON.stringify(report(true)).replace('"sampling":{}', '"sampling":{"seed":9007199254740993}');
  writeFileSync(args[2], baseline);
  writeFileSync(args[3], revision);
  for (const role of ["baseline", "revision"]) {
    const result = await invoke([...args, "--json"]);
    expect(result).toMatchObject({ code: 2, stdout: "" });
    expect(result.stderr).toContain(role + ": Invalid routing evidence: settings.sampling");
    expect(result.stderr).not.toMatch(/900719925474099[23]/);
    if (role === "baseline") save("baseline", report(false));
  }
});
