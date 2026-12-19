import { spawnSync } from "node:child_process";
import { link, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { runCli } from "../../src/cli/index.js";
import { publishFindingPolicy, readPolicySnapshot } from "../../src/cli/report/policy-options.js";
import { parseFindingBaseline, parseFindingWaivers } from "../../src/core/report/finding-policy.js";
import { validateReport, type ReportV1 } from "../../src/core/report/index.js";

let root: string;
let checklist: string;
let baselinePath: string;
const date = "2026-03-01";
const transport = vi.fn(() => { throw new Error("transport must not open in a finding policy run"); });

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), ".policy-cli-"));
  checklist = join(root, "HEARTBEAT.md");
  baselinePath = join(root, "baseline.json");
  await writeFile(checklist, "# Checklist\n" + "- Review notes\n".repeat(55));
  vi.stubEnv("MUSTER_SOUL_ROOT", root);
  for (const key of ["MUSTER_ENDPOINT", "MUSTER_BASE_URL", "MUSTER_A2A_ENDPOINT", "MUSTER_MODEL", "MUSTER_API_KEY", "OPENAI_API_KEY", "MUSTER_A2A_TOKEN"]) vi.stubEnv(key, undefined);
  vi.stubGlobal("fetch", transport);
  transport.mockClear();
});

afterEach(async () => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  await rm(root, { recursive: true, force: true });
  expect(transport).not.toHaveBeenCalled();
});

async function invoke(args: string[]) {
  let stdout = "";
  let stderr = "";
  const exitCode = await runCli(args, {
    out: chunk => { stdout += chunk; }, err: chunk => { stderr += chunk; },
    clientFactory: transport, skillsTriggerClientFactory: transport,
  });
  return { exitCode, stdout, stderr };
}

const check = (...options: string[]) => invoke(["check", checklist, "--adapter", "heartbeat", "--json", ...options]);

async function generate() {
  const built = await check("--write-baseline", baselinePath);
  expect(built.exitCode, built.stderr).toBe(0);
  const bytes = await readFile(baselinePath, "utf8");
  const parsed = parseFindingBaseline(bytes);
  expect(parsed.fingerprints).toHaveLength(1);
  return { bytes, fingerprint: parsed.fingerprints[0]! };
}

async function sideFile(dir: string): Promise<ReportV1> {
  const files = await readdir(dir);
  expect(files).toHaveLength(1);
  const report: ReportV1 = JSON.parse(await readFile(join(dir, files[0]!), "utf8"));
  expect(validateReport(report)).toEqual({ valid: true, issues: [] });
  return report;
}

it("writes a baseline, keeps native bytes and verdict, and distinguishes one uncovered finding", async () => {
  const native = await check();
  expect(native.exitCode).toBe(1);
  const { bytes } = await generate();
  const reportDir = join(root, "reported");
  const gate = await check("--baseline", baselinePath, "--report", reportDir);
  expect(gate).toMatchObject({ exitCode: 0, stdout: native.stdout });
  expect(gate.stderr).toContain("policy gate exit 0");
  const report = await sideFile(reportDir);
  expect(report).toMatchObject({ exitCode: 1, ok: false, waivedFindings: 0 });
  expect(report.suites[0]!.cases[0]!.evidence.findings).toEqual([
    expect.objectContaining({ baselineState: "unchanged" }),
  ]);
  await writeFile(baselinePath, JSON.stringify({ ...parseFindingBaseline(bytes), fingerprints: [] }));
  const uncoveredDir = join(root, "new");
  expect((await check("--baseline", baselinePath, "--report", uncoveredDir)).exitCode).toBe(1);
  expect((await sideFile(uncoveredDir)).suites[0]!.cases[0]!.evidence.findings)
    .toEqual([expect.objectContaining({ baselineState: "new" })]);
});

it("keeps waivers visible, uses the fixed date, and prunes only stale entries", async () => {
  const { fingerprint } = await generate();
  const waivers = join(root, "waivers.yaml");
  const source = `# Local control
waivers:
  # active
  - fingerprint: ${fingerprint}
    owner: review
    reason: agreed exception
    expires: ${date}
  - fingerprint: "${"0".repeat(64)}"
    owner: review
    reason: obsolete
    expires: 2026-02-28
`;
  await writeFile(waivers, source);
  const policy = ["--waivers", waivers, "--as-of", date];
  const output = join(root, "waived");
  const result = await check(...policy, "--report", output);
  expect(result.exitCode, result.stderr).toBe(1);
  expect(result.stderr).toContain("waiver 2");
  expect(result.stderr).toContain("expired");
  expect(await readFile(waivers, "utf8")).toBe(source);
  const report = await sideFile(output);
  expect(report).toMatchObject({ exitCode: 1, waivedFindings: 1 });
  expect(report.suites[0]!.cases[0]!.evidence.findings).toEqual([
    expect.objectContaining({ suppression: { owner: "review", reason: "agreed exception", expires: date } }),
  ]);
  expect((await check(...policy, "--prune-waivers")).exitCode).toBe(0);
  const pruned = await readFile(waivers, "utf8");
  expect(parseFindingWaivers(pruned)).toEqual(parseFindingWaivers(source).slice(0, 1));
  expect(pruned).toContain("# active");
  expect((await check(...policy, "--prune-waivers")).exitCode).toBe(0);
  expect(await readFile(waivers, "utf8")).toBe(pruned);
});

it("rejects unsafe routes before loading their missing inputs or opening transport", async () => {
  await generate();
  const absent = join(root, "absent.json");
  const flags = ["--baseline", baselinePath];
  expect((await invoke(["memory", "run", absent, "--behavioral", ...flags])).stderr).toMatch(/policy.*offline/i);
  expect((await invoke(["heartbeat", "run", absent, "--replay", "--cassette", root, ...flags])).stderr).toMatch(/policy.*offline/i);
  expect((await invoke(["tools", "run", absent, "--plan", ...flags])).stderr).toMatch(/policy.*plan/i);
  vi.stubEnv("MUSTER_BASE_URL", "https://offline-fixture.invalid");
  expect(await check(...flags)).toMatchObject({ exitCode: 2, stdout: "", stderr: expect.stringMatching(/policy.*offline/i) });
});

it("fails closed on side-file and source alias errors before any mutation", async () => {
  const blocked = join(root, "cannot-report");
  await writeFile(blocked, "untouched");
  expect(await check("--write-baseline", baselinePath, "--report", blocked))
    .toMatchObject({ exitCode: 2, stderr: expect.stringMatching(/policy.*report/i) });
  await expect(readFile(baselinePath)).rejects.toMatchObject({ code: "ENOENT" });
  expect(await readFile(blocked, "utf8")).toBe("untouched");
  const alias = join(root, "alias");
  await link(checklist, alias);
  const original = await readFile(checklist, "utf8");
  expect(await check("--write-baseline", alias)).toMatchObject({ exitCode: 2, stderr: expect.stringMatching(/alias/i) });
  expect(await readFile(checklist, "utf8")).toBe(original);
});

it("rejects known inline or explicitly configured endpoints before opening optional inputs", async () => {
  const absent = join(root, "later.yaml");
  const target = join(root, "not-written.json");
  const output = join(root, "not-written-report");
  const flags = ["--write-baseline", target, "--report", output];
  const manifest = join(root, "crosslayer.yaml");
  await writeFile(manifest, "endpoint: {base_url: 'https://offline-fixture.invalid', model: example, api_key_env: FIXTURE_KEY}\ncases:\n  - $ref: later.yaml\n");
  expect(await invoke(["crosslayer", "run", manifest, "--static-only", ...flags])).toMatchObject({
    exitCode: 2, stdout: "", stderr: expect.stringMatching(/policy.*inline endpoint/i),
  });
  expect(await invoke(["memory", "run", absent, "--base-url", "https://offline-fixture.invalid", ...flags])).toMatchObject({
    exitCode: 2, stdout: "", stderr: expect.stringMatching(/policy.*offline/i),
  });
  const a2a = join(root, "a2a.yaml");
  await writeFile(a2a, "kind: behavioral\nendpoint: {env: FIXTURE_A2A, token_env: FIXTURE_KEY}\n");
  vi.stubEnv("FIXTURE_A2A", "https://offline-fixture.invalid");
  expect(await invoke(["a2a", "run", a2a, ...flags])).toMatchObject({
    exitCode: 2, stdout: "", stderr: expect.stringMatching(/policy.*offline/i),
  });
  await expect(readFile(target)).rejects.toMatchObject({ code: "ENOENT" });
  await expect(readdir(output)).rejects.toMatchObject({ code: "ENOENT" });
});

it("retains the boundary UTC date and redacts private suppression text", async () => {
  const { fingerprint } = await generate();
  const waivers = join(root, "waivers.yaml");
  const privateValue = "private-fixture-token-not-a-credential";
  vi.stubEnv("MUSTER_API_KEY", privateValue);
  const bytes = JSON.stringify({ waivers: [{ fingerprint, owner: privateValue, reason: `reviewed ${privateValue}`, expires: date }] });
  await writeFile(waivers, bytes);
  const output = join(root, "waived");
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(date + "T23:59:59Z"));
  try {
    expect((await check("--waivers", waivers, "--report", output)).exitCode).toBe(0);
  } finally {
    vi.useRealTimers();
  }
  const report = await sideFile(output);
  expect(report.suites[0]!.cases[0]!.evidence.findings?.[0]?.suppression)
    .toEqual({ owner: "[redacted]", reason: "reviewed [redacted]", expires: date });
  expect(JSON.stringify(report)).not.toContain(privateValue);
  expect(await readFile(waivers, "utf8")).toBe(bytes);
});

it("rejects narrowed prune, overlapping waivers, and output collisions without writing artifacts", async () => {
  const { fingerprint, bytes: baselineBytes } = await generate();
  const output = join(root, "report");
  await check("--report", output);
  const target = join(output, (await readdir(output))[0]!);
  await writeFile(target, baselineBytes);
  expect(await check("--baseline", target, "--report", output))
    .toMatchObject({ exitCode: 2, stderr: expect.stringMatching(/aliases another/i) });
  expect(await readFile(target, "utf8")).toBe(baselineBytes);

  const waivers = join(root, "waivers.yaml");
  const metadata = { owner: "Fixture", reason: "Local test", expires: date };
  const bytes = JSON.stringify({ waivers: [
    { ...metadata, fingerprint },
  ] });
  await writeFile(waivers, bytes);
  const flags = ["--waivers", waivers, "--as-of", date, "--prune-waivers"];
  const missingManifest = join(root, "absent.yaml");
  expect(await invoke(["cts", "run", missingManifest, "--filter", "subset*", ...flags]))
    .toMatchObject({ exitCode: 2, stdout: "", stderr: expect.stringMatching(/unfiltered/i) });

  // The overlapping-waiver rejection needs a tracked project input: the path
  // glob selector matches the projected finding location uri, which only a
  // project identity provides.
  const fixture = "examples/baseline-and-waivers/HEARTBEAT.md";
  // The checked input is a committed repo fixture, so the trusted root must cover the repo root.
  vi.stubEnv("MUSTER_SOUL_ROOT", process.cwd());
  const fixtureBaseline = join(root, "fixture-baseline.json");
  const built = await invoke(["check", fixture, "--adapter", "heartbeat", "--json", "--write-baseline", fixtureBaseline]);
  expect(built.exitCode, built.stderr).toBe(0);
  const { fingerprints } = parseFindingBaseline(await readFile(fixtureBaseline, "utf8"));
  expect(fingerprints).toHaveLength(1);
  const overlaps = join(root, "overlaps.yaml");
  const overlapBytes = JSON.stringify({ waivers: [
    { ...metadata, fingerprint: fingerprints[0] },
    { ...metadata, ruleId: "heartbeat/heartbeat/length-advisory", path: "**/HEARTBEAT.md" },
  ] });
  await writeFile(overlaps, overlapBytes);
  const overlapReport = join(root, "overlap-report");
  expect(await invoke(["check", fixture, "--adapter", "heartbeat", "--json",
    "--waivers", overlaps, "--as-of", date, "--prune-waivers", "--report", overlapReport]))
    .toMatchObject({ exitCode: 2, stderr: expect.stringMatching(/overlaps waiver/i) });
  expect(await readFile(overlaps, "utf8")).toBe(overlapBytes);
  await expect(readdir(overlapReport)).rejects.toMatchObject({ code: "ENOENT" });
});

it("rejects permissive RFC pruning without disturbing a waiver active in strict mode", async () => {
  const soul = "cts/fixtures/state/trigger_unknown_state/Soul.md";
  // The checked input is a committed repo fixture, so the trusted root must cover the repo root.
  vi.stubEnv("MUSTER_SOUL_ROOT", process.cwd());
  const args = ["check", soul, "--json"];
  expect((await invoke(args)).exitCode).toBe(1);
  const permissive = await invoke([...args, "--mode", "permissive"]);
  expect(permissive.exitCode).toBe(0);
  expect(await invoke([...args, "--write-baseline", baselinePath])).toMatchObject({ exitCode: 0 });
  const { fingerprints } = parseFindingBaseline(await readFile(baselinePath, "utf8"));
  expect(fingerprints).toHaveLength(1);
  const waivers = join(root, "strict-waivers.yaml");
  const original = JSON.stringify({ waivers: [{
    fingerprint: fingerprints[0], owner: "Fixture", reason: "Strict rule review", expires: date,
  }] });
  await writeFile(waivers, original);
  const reportDir = join(root, "must-not-publish");
  const policy = ["--waivers", waivers, "--as-of", date, "--prune-waivers"];
  expect(await invoke([...args, "--mode", "permissive", ...policy, "--report", reportDir]))
    .toMatchObject({ exitCode: 2, stdout: "", stderr: expect.stringMatching(/prune.*strict/i) });
  expect(await readFile(waivers, "utf8")).toBe(original);
  await expect(readdir(reportDir)).rejects.toMatchObject({ code: "ENOENT" });
  expect(await invoke([...args, "--mode", "permissive"])).toEqual(permissive);
  expect(await invoke([...args, ...policy]))
    .toMatchObject({ exitCode: 0, stderr: expect.stringContaining("native exit 1") });
  expect(await readFile(waivers, "utf8")).toBe(original);
});

it("rejects a stale mutation snapshot and keeps the intervening writer intact", async () => {
  const absent = await readPolicySnapshot(baselinePath, true);
  await writeFile(baselinePath, "created by another writer");
  await expect(publishFindingPolicy(absent, "new")).rejects.toThrow(/changed since validation/i);
  const existing = await readPolicySnapshot(baselinePath);
  await writeFile(baselinePath, "updated by another writer");
  await expect(publishFindingPolicy(existing, "new")).rejects.toThrow(/changed since validation/i);
  expect(await readFile(baselinePath, "utf8")).toBe("updated by another writer");
  expect((await readdir(root)).sort()).toEqual(["HEARTBEAT.md", "baseline.json"]);
});

it("uses the effective policy exit in the child process and preserves report-only writer semantics", async () => {
  await generate();
  const blocked = join(root, "blocked");
  await writeFile(blocked, "untouched");
  expect(await check("--report", blocked)).toMatchObject({ exitCode: 1, stderr: expect.stringMatching(/could not write report/i) });
  const command = spawnSync(process.execPath, ["--import", "tsx", "src/cli/index.ts", "check", checklist,
    "--adapter", "heartbeat", "--baseline", baselinePath], { encoding: "utf8" });
  expect(command.status, command.stderr).toBe(0);
  expect(command.stderr).toContain("policy gate exit 0 (native exit 1)");
});

it("labels missing and invalid baseline and waivers inputs with the responsible option", async () => {
  const missingBaseline = join(root, "absent-baseline.json");
  const missingWaivers = join(root, "absent-waivers.yaml");
  const badBaseline = join(root, "bad-baseline.json");
  const badWaivers = join(root, "bad-waivers.yaml");
  await writeFile(badBaseline, "{not json\n");
  await writeFile(badWaivers, "waivers:\n\t- owner: fixture\n");
  const cases = [
    { args: ["--baseline", missingBaseline],
      label: '--baseline "absent-baseline.json": Finding policy input must be an existing regular file.' },
    { args: ["--waivers", missingWaivers],
      label: '--waivers "absent-waivers.yaml": Finding policy input must be an existing regular file.' },
    { args: ["--baseline", missingBaseline, "--waivers", missingWaivers],
      label: '--baseline "absent-baseline.json": Finding policy input must be an existing regular file.' },
    { args: ["--baseline", badBaseline], label: '--baseline "bad-baseline.json": Invalid baseline JSON.' },
    { args: ["--waivers", badWaivers],
      label: '--waivers "bad-waivers.yaml": Invalid waiver YAML; use one document with distinct keys.' },
    { args: ["--baseline", badBaseline, "--waivers", badWaivers],
      label: '--baseline "bad-baseline.json": Invalid baseline JSON.' },
    { args: ["--baseline", "m49-wp02-absent.json"],
      label: '--baseline "m49-wp02-absent.json": Finding policy input must be an existing regular file.' },
  ];
  for (const { args, label } of cases) {
    const result = await check(...args);
    expect(result, JSON.stringify(args)).toMatchObject({ exitCode: 2, stdout: "" });
    expect(result.stderr).toContain(`muster: ${label}`);
  }
});

it("labels a corrupt-encoding baseline decode failure with the responsible option", async () => {
  const corruptBaseline = join(root, "corrupt-baseline.json");
  await writeFile(corruptBaseline, Buffer.from([0x7b, 0xff, 0xfe, 0x7d]));
  const result = await check("--baseline", corruptBaseline);
  expect(result).toMatchObject({ exitCode: 2, stdout: "" });
  expect(result.stderr).toContain('muster: --baseline "corrupt-baseline.json": The encoded data was not valid for encoding utf-8');
});
