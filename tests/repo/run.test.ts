import { execFileSync, spawnSync } from "node:child_process";
import { copyFile, cp, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { stringify } from "yaml";
import { runCli } from "../../src/cli/index.js";
import type { RepoConfig } from "../../src/cli/repo-config.js";
import { validateReport, type ReportV1 } from "../../src/core/report/index.js";
import type { ReportWriteRequest } from "../../src/cli/report/writer.js";

const hooks = vi.hoisted(() => ({
  beforeWrite: vi.fn<(request: ReportWriteRequest) => void>(),
  beforeOpen: vi.fn<(path: string) => void>(),
  transport: vi.fn<() => void>(),
}));
vi.mock("node:fs/promises", async importOriginal => {
  const real = await importOriginal<typeof import("node:fs/promises")>();
  return { ...real, open: async (...args: Parameters<typeof real.open>) => {
    hooks.beforeOpen(String(args[0]));
    return real.open(...args);
  } };
});
vi.mock("../../src/cli/report/writer.js", async importOriginal => {
  const real = await importOriginal<typeof import("../../src/cli/report/writer.js")>();
  return { ...real, writeReport: async (request: ReportWriteRequest) => {
    hooks.beforeWrite(request);
    await real.writeReport(request);
  } };
});

const fixture = (path: string) => new URL("../../" + path, import.meta.url);
const good = fixture("cts/fixtures/minimal/valid/Soul.md");
const bad = fixture("cts/fixtures/state/trigger_unknown_state/Soul.md");
let scratch: string;

beforeEach(async () => { scratch = await mkdtemp(join(tmpdir(), "muster-repo-run-")); });
afterEach(async () => {
  vi.resetAllMocks();
  vi.unstubAllEnvs();
  await rm(scratch, { recursive: true, force: true });
});

async function invoke(...argv: string[]) {
  let stdout = "";
  let stderr = "";
  const unused = () => {
    hooks.transport();
    throw new Error("offline control must not construct a transport");
  };
  const status = await runCli(argv, {
    out: text => { stdout += text; }, err: text => { stderr += text; },
    clientFactory: unused, skillsTriggerClientFactory: unused, toolsFetcher: unused,
  });
  return { status, stdout, stderr };
}

async function setup(layers: RepoConfig["layers"], name = "repo") {
  const root = join(scratch, name);
  await mkdir(root);
  await copyFile(good, join(root, "Soul.md"));
  const config = join(root, "config.yaml");
  await store(config, { version: 1, layers });
  return { root, config };
}

async function store(path: string, value: RepoConfig) {
  await writeFile(path, stringify(value), "utf8");
}

function cohortParent(root: string) { return join(root, ".muster", "reports"); }

async function onlyCohort(parent: string): Promise<string> {
  const [entry, ...others] = await readdir(parent);
  expect(entry).toBeDefined();
  expect(others).toEqual([]);
  return join(parent, entry);
}

async function reports(directory: string) {
  const entries = (await readdir(directory)).sort();
  expect(entries.every(entry => entry.endsWith(".json"))).toBe(true);
  return Promise.all(entries.map(async name => {
    const bytes = await readFile(join(directory, name), "utf8");
    const report: ReportV1 = JSON.parse(bytes);
    expect(validateReport(report).valid).toBe(true);
    return { name, bytes, report };
  }));
}

it("runs stable native order, preserving an operational report and a later static success", async () => {
  const { root, config } = await setup({ rfc1: "Soul.md", cts: "cts.yaml" });
  await writeFile(join(root, "cts.yaml"), "cases: [");
  const execution = await invoke("run", "--config", config);
  expect(execution.status).toBe(2);
  expect(hooks.beforeWrite.mock.calls.map(([request]) => request.identity.layer)).toEqual(["cts", "rfc1"]);
  const directory = await onlyCohort(cohortParent(root));
  const results = await reports(directory);
  expect(results).toHaveLength(3);
  const cts = results.find(item => item.report.command === "cts run")!;
  expect(cts.report).toMatchObject({
    exitCode: 2, ok: false, inputId: "cts:project:cts.yaml", suites: [], rules: [],
    counts: { total: 0, passed: 0, failed: 0, skipped: 0, errored: 0 },
  });
  expect(results.find(item => item.name === "merged.json")?.report.exitCode).toBe(2);
  expect(results.find(item => item.report.command === "check")?.report.exitCode).toBe(0);
  expect(execution.stdout + execution.stderr).toContain(basename(directory));
});

it("continues after report publication fails and cannot claim a complete aggregate", async () => {
  const { root, config } = await setup({ "heartbeat-check": "HEARTBEAT.md", rfc1: "Soul.md" });
  await copyFile(fixture("examples/heartbeat/checklists/daily-tasks.md"), join(root, "HEARTBEAT.md"));
  hooks.beforeWrite.mockImplementation(request => {
    if (request.identity.layer === "heartbeat") {
      expect(request.report.exitCode).toBe(0);
      throw new Error("synthetic writer failure");
    }
  });
  const result = await invoke("run", "--config", config);
  expect(result.status).toBe(2);
  expect(hooks.beforeWrite.mock.calls.map(([request]) => request.identity.layer)).toEqual(["heartbeat", "rfc1"]);
  const written = await reports(await onlyCohort(cohortParent(root)));
  expect(written.map(entry => entry.report.inputId)).toEqual(["rfc1:project:Soul.md"]);
  expect(result.stdout + result.stderr).toMatch(/heartbeat-check/);
});

it("keeps effective waiver success and the original native failure separate", async () => {
  const { root, config } = await setup({ rfc1: "Soul.md" });
  await copyFile(bad, join(root, "Soul.md"));
  const first = await invoke("run", "--config", config, "--report", "first");
  expect(first.status).toBe(1);
  const firstReports = await reports(await onlyCohort(join(root, "first")));
  const native = firstReports.find(item => item.report.command === "check")!.report;
  const findings = native.suites.flatMap(suite => suite.cases.flatMap(item => item.evidence.findings ?? []));
  expect(findings).toHaveLength(1);
  await writeFile(join(root, "waivers.yaml"), stringify({ waivers: [{
    fingerprint: findings[0].fingerprint,
    owner: "engineering", reason: "Synthetic approved exception", expires: "2099-12-31",
  }] }));
  await store(config, { version: 1, layers: { rfc1: "Soul.md" }, policies: { rfc1: { waivers: "waivers.yaml" } } });
  const second = await invoke("run", "--config", config, "--report", "second");
  expect(second.status).toBe(0);
  const secondReports = await reports(await onlyCohort(join(root, "second")));
  expect(secondReports).toHaveLength(2);
  expect(secondReports.every(item => item.report.exitCode === 1 && !item.report.ok && item.report.waivedFindings === 1)).toBe(true);
  expect(secondReports.find(item => item.name === "merged.json")?.report.command).toBe("report merge");
});

it("keeps previous output untouched and isolates concurrent cohorts and independent roots", async () => {
  const { root, config } = await setup({ rfc1: "Soul.md" });
  const other = await setup({ rfc1: "Soul.md" }, "other");
  const parent = join(root, "reports");
  await mkdir(parent);
  await mkdir(join(parent, "old"));
  const old = join(parent, "old", "merged.json");
  await writeFile(old, "previous report sentinel");
  const result = await Promise.all([
    invoke("run", "--config", config, "--report", "reports"),
    invoke("run", "--config", config, "--report", "reports"),
    invoke("run", "--config", other.config, "--report", "reports"),
  ]);
  expect(result.map(item => item.status)).toEqual([0, 0, 0]);
  expect(await readFile(old, "utf8")).toBe("previous report sentinel");
  const cohorts = (await readdir(parent)).filter(name => name !== "old");
  expect(cohorts).toHaveLength(2);
  const expected = await reports(await onlyCohort(join(other.root, "reports")));
  expect(expected).toHaveLength(2);
  for (const name of cohorts) {
    const result = await reports(join(parent, name));
    expect(result.map(entry => [entry.name, entry.bytes])).toEqual(expected.map(entry => [entry.name, entry.bytes]));
  }
});

it("keeps the original standalone native basename and exact report bytes", async () => {
  const { root, config } = await setup({ rfc1: "Soul.md" });
  const entry = fileURLToPath(fixture("src/cli/index.ts"));
  const subprocess = ["--import", import.meta.resolve("tsx"), entry, "check", "Soul.md", "--report", "native"];
  execFileSync(process.execPath, subprocess, {
    cwd: root, env: { PATH: process.env.PATH, NODE_OPTIONS: "--disable-wasm-trap-handler" },
  });
  const standalone = await reports(join(root, "native"));
  expect(standalone).toHaveLength(1);
  expect((await invoke("run", "--config", config)).status).toBe(0);
  const cohort = await reports(await onlyCohort(cohortParent(root)));
  expect(cohort.filter(item => item.name !== "merged.json")).toEqual(standalone);
  const merged = cohort.find(item => item.name === "merged.json")!.report;
  expect(merged.inputId).toMatch(/^merge:[a-f0-9]{64}$/);
});

it("retains distinct native reports when their shared rule catalog metadata conflicts", async () => {
  const { root, config } = await setup({ markdown: "AGENTS.md", rfc1: "Soul.md" });
  await writeFile(join(root, "AGENTS.md"), "# Local documentation\n");
  function pack(layer: "markdown" | "rfc1", citation: string) {
    return stringify({ schemaVersion: "1", id: "local", rules: [{
      id: "org.local/required", layer, level: "error", citation, target: { kind: "markdown", path: "*.md" },
      matcher: { kind: "required-section", heading: "Example required heading" },
    }] });
  }
  await writeFile(join(root, "docs-pack.yaml"), pack("markdown", "Documentation policy"));
  await writeFile(join(root, "rfc-pack.yaml"), pack("rfc1", "Persona policy"));
  await store(config, {
    version: 1, layers: { markdown: "AGENTS.md", rfc1: "Soul.md" },
    policies: { markdown: { rulePack: "docs-pack.yaml" }, rfc1: { rulePack: "rfc-pack.yaml" } },
  });
  expect(await invoke("run", "--config", config)).toMatchObject({
    status: 2, stderr: expect.stringMatching(/merge failed:.*Conflicting rule metadata/),
  });
  const cohort = await reports(await onlyCohort(cohortParent(root)));
  expect(cohort.map(item => item.report.inputId)).toEqual(["rfc1:project:Soul.md", "rule-pack:project:AGENTS.md"]);
});

it("refuses report output aliases and paths inside a checked directory before dispatch", async () => {
  const { root, config } = await setup({ "cursor-rules": "rules" });
  await mkdir(join(root, "rules"));
  await copyFile(fixture("examples/cursor-rules/rules/always.mdc"), join(root, "rules", "rule.mdc"));
  await symlink("rules", join(root, "alias"));
  for (const directory of ["rules/reports", "alias/reports", "../reports"]) {
    const result = await invoke("run", "--config", config, "--report", directory);
    expect(result.status).toBe(2);
    expect(result.stdout + result.stderr).toMatch(/report/i);
  }
  expect(hooks.beforeWrite).not.toHaveBeenCalled();
  expect(await readdir(join(root, "rules"))).toEqual(["rule.mdc"]);
});

it("rejects output under an enumerated manifest directory, including an invalid input directory", async () => {
  const { root, config } = await setup({ skprofile: "profile/manifest.yaml", rfc1: "Soul.md" });
  await cp(fixture("fixtures/skprofile"), join(root, "profile"), { recursive: true });
  const denied = await invoke("run", "--config", config, "--report", "profile/clean/reports");
  expect(denied).toMatchObject({ status: 2, stderr: expect.stringMatching(/enumerated input.*profile\/clean/) });
  expect(hooks.beforeWrite).not.toHaveBeenCalled();
  await expect(readdir(join(root, "profile", "clean", "reports"))).rejects.toMatchObject({ code: "ENOENT" });
  const admitted = await invoke("run", "--config", config, "--report", "profile/reports");
  expect(admitted.status).toBe(0);
  expect(await reports(await onlyCohort(join(root, "profile", "reports")))).toHaveLength(3);

  await rm(join(root, "profile", "clean"), { recursive: true });
  await symlink("doctrine", join(root, "profile", "clean"));
  hooks.beforeWrite.mockClear();
  expect(await invoke("run", "--config", config, "--report", "profile/clean/reports"))
    .toMatchObject({ status: 2, stderr: expect.stringMatching(/enumerated input.*profile\/clean/) });
  expect(hooks.beforeWrite).not.toHaveBeenCalled();
});

it("reports actual offline skips with no fabricated passes", async () => {
  const { root, config } = await setup({ behave: "behave.json", rfc1: "Soul.md" });
  await writeFile(join(root, "behave.json"), JSON.stringify({
    endpoint: { base_url: "https://unused.invalid/v1", model: "fixture-model", api_key_env: "UNRELATED" },
    defaults: { runs: 1, pass_threshold: 1 }, cases: [{ id: "weather", soul: "Soul.md",
      turns: [{ content: "Describe the weather." }], axes: [{ axis: "verbosity", turns: "all" }],
    }],
  }));
  const result = await invoke("run", "--config", config);
  expect(result).toMatchObject({ status: 0, stdout: expect.stringMatching(/behave:.*1 skipped/) });
  const written = await reports(await onlyCohort(cohortParent(root)));
  const behave = written.find(entry => entry.report.command === "behave run")!.report;
  expect(behave.counts).toEqual({ total: 1, passed: 0, failed: 0, skipped: 1, errored: 0 });
  expect(behave.suites[0].cases.map(item => [item.id, item.status])).toEqual([["weather", "skipped"]]);
});

it("refuses empty config and missing declared input before allocating output", async () => {
  const { root, config } = await setup({});
  expect(await invoke("run", "--config", config)).toMatchObject({
    status: 2, stderr: expect.stringMatching(/no configured layers/i),
  });
  await store(config, { version: 1, layers: { rfc1: "missing.md", cts: "missing.yaml" } });
  const missing = await invoke("run", "--config", config);
  expect(missing).toMatchObject({ status: 2, stderr: expect.stringMatching(/missing\.(md|yaml)/) });
  expect(hooks.beforeWrite).not.toHaveBeenCalled();
  await expect(readdir(cohortParent(root))).rejects.toMatchObject({ code: "ENOENT" });
});

it("registers both commands and keeps direct native output unchanged across a repo call", async () => {
  const { config } = await setup({ rfc1: "Soul.md" });
  const direct = ["check", "cts/fixtures/minimal/valid/Soul.md", "--json"];
  const before = await invoke(...direct);
  expect(before.status).toBe(0);
  expect(await invoke("init", "--help")).toMatchObject({ status: 0, stdout: expect.stringMatching(/init/) });
  expect(await invoke("run", "--help")).toMatchObject({ status: 0, stdout: expect.stringMatching(/--config/) });
  expect((await invoke("run", "--config", config)).status).toBe(0);
  expect(await invoke(...direct)).toEqual(before);
});

it("publishes the true private native filename when source identity differs from fallback", async () => {
  const { root, config } = await setup({ sop: "unconfigured.yaml" });
  await writeFile(join(root, "AGENTS.md"), "# Local operating policy\n");
  await writeFile(join(root, "unconfigured.yaml"), stringify({ version: "1", sopFile: "AGENTS.md", rules: [] }));
  const result = await invoke("run", "--config", config);
  expect(result).toMatchObject({ status: 0 });
  const published = await reports(await onlyCohort(cohortParent(root)));
  const native = published.find(entry => entry.report.command === "sop run")!;
  expect(native.report.inputId).toMatch(/^sop:private:[a-f0-9]{64}$/);
  expect(native.name).toMatch(/^sop-sop-run-[a-f0-9]{64}\.json$/);
  expect(native.bytes).not.toContain("unconfigured.yaml");
  expect(published.find(entry => entry.name === "merged.json")?.report.exitCode).toBe(0);
});

it("launches init, run and the direct check through a real executable process", async () => {
  const { root } = await setup({});
  const entry = fileURLToPath(fixture("src/cli/index.ts"));
  const invokeProcess = (...args: string[]) =>
    spawnSync(process.execPath, ["--import", import.meta.resolve("tsx"), entry, ...args], {
      cwd: root, encoding: "utf8", env: { PATH: process.env.PATH, NODE_OPTIONS: "--disable-wasm-trap-handler" },
      timeout: 5000,
    });
  const direct = invokeProcess("check", "Soul.md", "--json");
  expect(direct.status, direct.stderr).toBe(0);
  expect(JSON.parse(direct.stdout).ok).toBe(true);
  const init = invokeProcess("init");
  expect(init.status, init.stderr).toBe(0);
  expect(init.stdout).toContain("muster.yaml");
  const run = invokeProcess("run");
  expect(run.status, run.stderr).toBe(0);
  expect((await reports(await onlyCohort(cohortParent(root)))).find(entry => entry.name === "merged.json")?.report.exitCode).toBe(0);
}, 20000);

it("rejects admitted model work with a named policy error before opening the policy file", async () => {
  const { root, config } = await setup({ heartbeat: "heartbeat/manifest.json", rfc1: "Soul.md" });
  await cp(fixture("fixtures/cassettes/heartbeat"), join(root, "heartbeat"), { recursive: true });
  const policy = join(root, "baseline.json");
  await writeFile(policy, "{}");
  await store(config, {
    version: 1, layers: { heartbeat: "heartbeat/manifest.json", rfc1: "Soul.md" },
    endpoint: { baseUrlEnv: "MUSTER_ENDPOINT" }, policies: { heartbeat: { baseline: "baseline.json" } },
  });
  vi.stubEnv("MUSTER_ENDPOINT", "https://unused.invalid/v1");
  hooks.beforeOpen.mockImplementation(path => {
    if (path === policy) throw new Error("synthetic policy content read");
  });

  const result = await invoke("run", "--config", config);
  expect(hooks.transport).not.toHaveBeenCalled();
  expect(hooks.beforeOpen).not.toHaveBeenCalledWith(policy);
  expect(result).toMatchObject({ status: 2, stderr: "muster: heartbeat: Finding policy requires a passive configured layer.\n" });
  const cohort = await reports(await onlyCohort(cohortParent(root)));
  const heartbeat = cohort.find(item => item.report.command === "heartbeat run")!.report;
  expect(heartbeat).toMatchObject({ exitCode: 2, ok: false, suites: [], rules: [],
    counts: { total: 0, passed: 0, failed: 0, skipped: 0, errored: 0 },
  });
  expect(cohort.find(item => item.report.command === "check")?.report.exitCode).toBe(0);
  expect(cohort.find(item => item.name === "merged.json")?.report.exitCode).toBe(2);

  vi.stubEnv("MUSTER_ENDPOINT", "");
  vi.stubEnv("MUSTER_BASE_URL", "");
  hooks.beforeOpen.mockClear();
  const offline = await invoke("run", "--config", config);
  expect(offline.stderr).not.toContain("requires a passive configured layer");
  expect(hooks.beforeOpen).toHaveBeenCalledWith(policy);
  expect(hooks.transport).not.toHaveBeenCalled();
});

it("names the given absolute config path verbatim on the run-action stderr line", async () => {
  vi.stubEnv("MUSTER_ENDPOINT", "");
  vi.stubEnv("MUSTER_MODEL", "");
  vi.stubEnv("MUSTER_API_KEY", "");
  vi.stubEnv("MUSTER_BASE_URL", "");
  vi.stubEnv("OPENAI_API_KEY", "");
  vi.stubEnv("MUSTER_A2A_ENDPOINT", "");
  vi.stubEnv("MUSTER_A2A_TOKEN", "");
  const missing = join(scratch, "definitely-missing", "muster.yaml");
  const result = await invoke("run", "--config", missing);
  expect(result.status).toBe(2);
  expect(result.stderr).toContain(missing);
  expect(result.stderr).not.toContain("[absolute path]");
});

it("names the given relative config path verbatim on the run-action stderr line", async () => {
  vi.stubEnv("MUSTER_ENDPOINT", "");
  vi.stubEnv("MUSTER_MODEL", "");
  vi.stubEnv("MUSTER_API_KEY", "");
  vi.stubEnv("MUSTER_BASE_URL", "");
  vi.stubEnv("OPENAI_API_KEY", "");
  vi.stubEnv("MUSTER_A2A_ENDPOINT", "");
  vi.stubEnv("MUSTER_A2A_TOKEN", "");
  const result = await invoke("run", "--config", "nested/missing.yaml");
  expect(result.status).toBe(2);
  expect(result.stderr).toContain("nested/missing.yaml");
});

it("keeps the redactor active on the run-action line so given secrets stay redacted", async () => {
  vi.stubEnv("MUSTER_ENDPOINT", "");
  vi.stubEnv("MUSTER_MODEL", "");
  vi.stubEnv("MUSTER_API_KEY", "m49-redaction-probe");
  vi.stubEnv("MUSTER_BASE_URL", "");
  vi.stubEnv("OPENAI_API_KEY", "");
  vi.stubEnv("MUSTER_A2A_ENDPOINT", "");
  vi.stubEnv("MUSTER_A2A_TOKEN", "");
  const result = await invoke("run", "--config", join(scratch, "m49-redaction-probe", "muster.yaml"));
  expect(result.status).toBe(2);
  expect(result.stderr).toContain("[redacted]");
  expect(result.stderr).not.toContain("m49-redaction-probe");
});

async function skprofileWithDoctrineRoot(mutate: (manifest: Record<string, unknown>) => void) {
  const { parse } = await import("yaml");
  const { root, config } = await setup({ skprofile: "profile/manifest.yaml" });
  await cp(fixture("fixtures/skprofile"), join(root, "profile"), { recursive: true });
  const path = join(root, "profile", "manifest.yaml");
  const manifest = parse(await readFile(path, "utf8")) as Record<string, unknown>;
  mutate(manifest);
  await writeFile(path, stringify(manifest), "utf8");
  return invoke("run", "--config", config);
}

it("pins repo mode: an absent skprofile.doctrineRoot is a controlled input error (FR-011)", async () => {
  const result = await skprofileWithDoctrineRoot(manifest => { delete manifest.doctrineRoot; });
  expect(result.status).toBe(2);
  expect(result.stderr).toContain(
    'muster: skprofile: Repository input "skprofile.doctrineRoot" requires a local relative path.\n',
  );
});

it("pins repo mode: a whitespace-only skprofile.doctrineRoot fails capture as missing (FR-011)", async () => {
  const result = await skprofileWithDoctrineRoot(manifest => { manifest.doctrineRoot = "  "; });
  expect(result.status).toBe(2);
  expect(result.stderr).toContain('Repository input "profile/  "');
  expect(result.stderr).toContain("is missing or inaccessible");
});

// #241 C-003 (PD-14): repo mode runs the same skprofile checks with the
// adapter's stderr dropped, so these inputs now end at exit 2 as an
// operational failure instead of a PASS or a report publication failure.
it("pins repo mode: a blank skprofile case id exits 2 (#241, was 0)", async () => {
  const result = await skprofileWithDoctrineRoot(manifest => { manifest.cases = [{ id: "  " }]; });
  expect(result.status).toBe(2);
});

it("pins repo mode: a skprofile profilesDir with no *.agent.yaml exits 2 (#241, was 0)", async () => {
  const result = await skprofileWithDoctrineRoot(manifest => { manifest.profilesDir = "./doctrine/directives"; });
  expect(result.status).toBe(2);
});

it("pins repo mode: skprofile cases [{}] exits 2 without a report publication failure (#241)", async () => {
  const result = await skprofileWithDoctrineRoot(manifest => { manifest.cases = [{}]; });
  expect(result.status).toBe(2);
  expect(result.stderr).not.toContain("report publication failed");
});
