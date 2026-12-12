import { createHash } from "node:crypto";
import { copyFile, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { Ajv } from "ajv";
import { stringify } from "yaml";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { runCli } from "../../src/cli/index.js";
import { applyRulePackOverrides } from "../../src/cli/rule-pack.js";
import { collectFindingAttribution } from "../../src/cli/report/finding-attribution.js";
import { projectRfcCheck } from "../../src/cli/report/static.js";
import { evaluateFindingPolicy } from "../../src/core/report/finding-policy.js";
import { loadReportSchema, validateReport, type ReportV1 } from "../../src/core/report/index.js";

const structure = new Ajv().compile(loadReportSchema());
const fingerprintFixture = "cts/fixtures/state/trigger_unknown_state/Soul.md";
const sectionRule = "rfc1/§20.3.7";
const date = "2030-01-02";
const provider = vi.fn(() => { throw new Error("offline rule pack must not open a client"); });
let root: string;

beforeEach(async () => {
  // KEEP under cwd (OD-002, spec site table site 7): the checked input must stay
  // project-relative — prepareRulePackCheck (src/cli/rule-pack.ts:26-29) rejects any
  // input whose path relative to io.repo?.root ?? io.cwd (src/cli/index.ts:523, where
  // io.cwd is pinned to process.cwd() at :3417) escapes the root. MUSTER_SOUL_ROOT does
  // not move this resolution (src/cli/soul-input.ts:15 confines soul inputs only), and
  // RunCliOptions (src/cli/index.ts:207-222) has no cwd seam. Tests 1/2/5 stage writable
  // custom-byte inputs no repo fixture can replace (test 3 checks a committed fixture and
  // survives regardless). Do not "migrate" this staging: a tmpdir root would fail the
  // project-relative check, and no seam exists to repair it without a src change.
  root = await mkdtemp(join(process.cwd(), ".rule-pack-cli-"));
  vi.stubGlobal("fetch", provider);
  for (const key of ["MUSTER_ENDPOINT", "MUSTER_BASE_URL", "MUSTER_A2A_ENDPOINT", "MUSTER_MODEL", "MUSTER_API_KEY", "OPENAI_API_KEY", "MUSTER_A2A_TOKEN"]) vi.stubEnv(key, undefined);
});
afterEach(async () => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  await rm(root, { recursive: true, force: true });
  expect(provider).not.toHaveBeenCalled();
  provider.mockClear();
});

async function invoke(...args: string[]) {
  let stdout = "";
  let stderr = "";
  const status = await runCli(args, {
    out: chunk => { stdout += chunk; }, err: chunk => { stderr += chunk; },
    clientFactory: provider, skillsTriggerClientFactory: provider,
  });
  return { status, stdout, stderr };
}

async function sideFile(dir: string): Promise<{ bytes: string; report: ReportV1 }> {
  const files = await readdir(dir);
  expect(files).toHaveLength(1);
  const bytes = await readFile(join(dir, files[0]!), "utf8");
  const report: ReportV1 = JSON.parse(bytes);
  expect(structure(report), JSON.stringify(structure.errors)).toBe(true);
  expect(validateReport(report)).toEqual({ valid: true, issues: [] });
  return { bytes, report };
}

const definition = (id: string, values: object) => stringify({ schemaVersion: "1", id, ...values });
const section = (id: string, level = "error") => ({
  id: `org.${id}/escalation`, layer: "markdown", target: { kind: "markdown", path: "**/AGENTS.md" },
  matcher: { kind: "required-section", heading: "Escalation" }, level, citation: "Engineering handbook §2",
});
const digest = (bytes: string) => createHash("sha256").update(bytes).digest("hex");

it("runs a Markdown pack offline and binds exact declaring and checked bytes", async () => {
  const source = join(root, "AGENTS.md");
  const pack = join(root, "pack.yaml");
  const child = join(root, "shared.yaml");
  const bytes = "# Notes\r\n";
  const childBytes = definition("shared", { rules: [section("shared")] }).replaceAll("\n", "\r\n");
  const packBytes = definition("team", { extends: ["shared.yaml"], rules: [section("team", "warning")] });
  await Promise.all([writeFile(source, bytes), writeFile(pack, packBytes), writeFile(child, childBytes)]);
  const args = ["check", source, "--adapter", "markdown", "--rule-pack", pack, "--json"];
  const firstDir = join(root, "first");
  const secondDir = join(root, "second");
  const first = await invoke(...args, "--report", firstDir);
  expect(first).toMatchObject({ status: 1, stderr: expect.stringContaining("native exit 1") });
  expect(JSON.parse(first.stdout)).toMatchObject({ ok: false, findings: [
    { ruleId: "org.shared/escalation", citation: "Engineering handbook §2", level: "error" },
    { ruleId: "org.team/escalation", citation: "Engineering handbook §2", level: "warning" },
  ] });
  expect(await invoke(...args, "--report", secondDir)).toEqual(first);
  const { bytes: original, report } = await sideFile(firstDir);
  expect((await sideFile(secondDir)).bytes).toBe(original);
  expect(report).toMatchObject({ exitCode: 1, ok: false, rules: [
    { id: "org.shared/escalation", shortDescription: "Engineering handbook §2" },
    { id: "org.team/escalation", shortDescription: "Engineering handbook §2" },
  ] });
  expect(report.suites[0]?.binding).toMatchObject({
    method: "static",
    ruleRevisions: [
      { ruleId: "org.shared/escalation", rulePackSha256: digest(childBytes) },
      { ruleId: "org.team/escalation", rulePackSha256: digest(packBytes) },
    ],
  });
  expect(report.suites[0]?.binding?.artifacts.map(({ role, sha256 }) => ({ role, sha256 }))).toEqual([
    { role: "checked-file", sha256: digest(bytes) }, { role: "rule-pack", sha256: digest(packBytes) },
    { role: "rule-pack", sha256: digest(childBytes) },
  ]);
  const incompatible = structuredClone(report);
  incompatible.suites[0]!.binding!.ruleRevisions![0]!.rulePackSha256 = "f".repeat(64);
  expect(structure(incompatible)).toBe(true);
  expect(validateReport(incompatible)).toMatchObject({ valid: false, issues: [
    { path: "/suites/0/binding/ruleRevisions/0/rulePackSha256" },
  ] });
  delete incompatible.suites[0]!.binding!.ruleRevisions;
  expect(structure(incompatible)).toBe(true);
  expect(validateReport(incompatible)).toMatchObject({ valid: false, issues: [
    { path: "/suites/0/binding/ruleRevisions" },
  ] });
  const merged = await invoke("report", "merge", firstDir);
  expect(merged.status).toBe(1);
  expect(JSON.parse(merged.stdout).suites[0].binding).toEqual(report.suites[0]?.binding);
});

it("requires a real active waiver for every protected error and preserves the native report", async () => {
  const pack = join(root, "pack.yaml");
  const baseline = join(root, "baseline.json");
  const waivers = join(root, "waivers.yaml");
  const source = join(root, "Soul.md");
  await copyFile(fingerprintFixture, source);
  await writeFile(pack, definition("team", { overrides: [{ ruleId: sectionRule, level: "warning" }] }));
  const plain = ["check", source, "--json"];
  const args = [...plain, "--rule-pack", pack];
  const native = await invoke(...plain);
  expect(native.status).toBe(1);
  expect((await invoke(...plain, "--write-baseline", baseline)).status).toBe(0);
  const { fingerprints } = JSON.parse(await readFile(baseline, "utf8"));
  expect(fingerprints).toHaveLength(1);
  for (const options of [[], ["--baseline", baseline]]) {
    expect(await invoke(...args, ...options)).toMatchObject({
      status: 1, stdout: native.stdout, stderr: expect.stringContaining(sectionRule),
    });
  }
  const suppression = { owner: "policy", reason: "Reviewed exception", expires: date };
  const entry = { fingerprint: fingerprints[0], ...suppression };
  await writeFile(waivers, stringify({ waivers: [entry] }));
  expect(await invoke(...args, "--waivers", waivers, "--as-of", "2030-01-03")).toMatchObject({ status: 1 });
  const dir = join(root, "waived");
  expect(await invoke(...args, "--waivers", waivers, "--as-of", date, "--report", dir))
    .toMatchObject({ status: 0, stdout: native.stdout, stderr: expect.stringContaining("native exit 1") });
  const { report } = await sideFile(dir);
  expect(report).toMatchObject({ exitCode: 1, ok: false, waivedFindings: 1 });
  expect(report.suites[0]?.cases[0]?.evidence.findings?.[0])
    .toMatchObject({ ruleId: sectionRule, level: "error", fingerprint: fingerprints[0], suppression });

  const generation = join(root, "pack-baseline.json");
  expect(await invoke(...args, "--write-baseline", generation)).toMatchObject({ status: 1 });
  expect(JSON.parse(await readFile(generation, "utf8")).fingerprints).toEqual([]);

  const originalMarkdown = await readFile(source, "utf8");
  const extraFinding = originalMarkdown.replace("  triggers:", "    extra:\n      state: {}\n  triggers:");
  await writeFile(source, extraFinding);
  const residualDir = join(root, "independent-failure");
  const residual = await invoke(...args, "--waivers", waivers, "--as-of", date, "--report", residualDir);
  expect(residual).toMatchObject({ status: 1, stderr: expect.stringContaining("native exit 1") });
  expect(JSON.parse(residual.stdout).errors.map((error: { section: string }) => error.section))
    .toEqual(expect.arrayContaining(["§20.1.1", "§20.3.7"]));
  expect((await sideFile(residualDir)).report).toMatchObject({ waivedFindings: 1, exitCode: 1 });

  await writeFile(source, originalMarkdown.replace("duration: session", "duration: timed"));
  const multiple = join(root, "partially-waived");
  expect(await invoke(...args, "--waivers", waivers, "--as-of", date, "--report", multiple))
    .toMatchObject({ status: 1, stderr: expect.stringContaining("requires an active waiver") });
  expect((await sideFile(multiple)).report).toMatchObject({ waivedFindings: 1, exitCode: 1 });
  await writeFile(source, originalMarkdown);

  await writeFile(waivers, stringify({ waivers: [entry, { ...suppression, ruleId: sectionRule, path: "**/Soul.md" }] }));
  expect(await invoke(...args, "--waivers", waivers, "--as-of", date))
    .toMatchObject({ status: 2, stderr: expect.stringMatching(/overlaps/u) });
});

it("rejects unrecognized, absent, malformed and non-passive configurations without reports", async () => {
  const pack = join(root, "pack.yaml");
  const dir = join(root, "not-written");
  const args = ["check", fingerprintFixture, "--rule-pack", pack, "--report", dir];
  expect(await invoke("check", fingerprintFixture, "--adapter", "markdown", "--report", dir))
    .toMatchObject({ status: 2, stdout: "", stderr: expect.stringContaining("--rule-pack") });
  await writeFile(pack, definition("team", { overrides: [{ ruleId: "rfc1/§999.1", level: "warning" }] }));
  expect(await invoke(...args)).toMatchObject({ status: 2, stderr: expect.stringContaining("rfc1/§999.1") });
  await writeFile(pack, definition("team", { overrides: [{ ruleId: sectionRule, level: "warning" }] }));
  expect(await invoke(...args, "--mode", "permissive")).toMatchObject({ status: 2, stderr: expect.stringMatching(/strict/u) });
  expect(await invoke(...args, "--adapter", "heartbeat")).toMatchObject({ status: 2, stderr: expect.stringMatching(/adapter/u) });
  const broken = section("team");
  const { citation, ...uncited } = broken;
  expect(citation).toBeTruthy();
  await writeFile(pack, definition("team", { rules: [uncited] }));
  expect(await invoke(...args)).toMatchObject({ status: 2, stderr: expect.stringContaining(broken.id) });
  await expect(readdir(dir)).rejects.toMatchObject({ code: "ENOENT" });
});

it("promotes a native warning only in the effective gate", () => {
  // Current strict RFC checks do not emit this warning. Exercise the native
  // report/projection seam directly without changing grading or relaxing mode.
  const native = projectRfcCheck({
    spec: "1.0.0-rc1", soul_id: "org.example.control", mode: "strict", profile: "default",
    state: null, ok: true, errors: [], warnings: [{ path: "state.triggers", section: "§20.3.7", message: "Warning control" }],
  });
  const emitted: string[] = [];
  const { attribution } = applyRulePackOverrides([{ ruleId: sectionRule, level: "error" }],
    native, native, collectFindingAttribution(native), text => emitted.push(text), text => text);
  expect(evaluateFindingPolicy(attribution)).toMatchObject({ status: "evaluated", exitCode: 1 });
  expect(native).toMatchObject({ exitCode: 0, ok: true, suites: [{ cases: [{ status: "passed", evidence: { findings: [{ level: "warning" }] } }] }] });
  expect(emitted).toEqual([`muster: rule pack promotes ${sectionRule} to error for the gate`]);
});

it("keeps local citation URI text out of CLI and report evidence", async () => {
  const input = join(root, "AGENTS.md");
  const pack = join(root, "pack.yaml");
  const output = join(root, "reports");
  await writeFile(input, "# Workspace\n");
  const citation = "Policy https://example.invalid/team-policy file:///mnt/synthetic/nonpublic";
  await writeFile(pack, definition("team", { rules: [{ ...section("team"), citation }] }));
  const result = await invoke("check", input, "--adapter", "markdown", "--rule-pack", pack, "--report", output);
  expect(result).toMatchObject({ status: 1, stdout: expect.stringContaining("org.team/escalation") });
  expect(result.stdout).toContain("https://example.invalid/team-policy [private citation URI]");
  expect(result.stdout).not.toContain("nonpublic");
  const { bytes, report } = await sideFile(output);
  expect(bytes).not.toContain("nonpublic");
  expect(report.rules[0]).toMatchObject({ helpUri: "https://example.invalid/team-policy" });
});
