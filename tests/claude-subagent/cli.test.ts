import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { runCli } from "../../src/cli/index.js";
import * as binding from "../../src/core/report/binding.js";
import { validateReport, type ReportV1 } from "../../src/core/report/index.js";

let scratch: string;
const hash = (bytes: string | Buffer) => createHash("sha256").update(bytes).digest("hex");
const definition = "---\nname: reader\ndescription: Check spelling.\n---\n\nRead a paragraph.\n";

beforeEach(async () => { scratch = await mkdtemp(join(tmpdir(), "subagent-cli-")); });
afterEach(async () => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  await rm(scratch, { recursive: true, force: true });
});

async function invoke(directory: string, ...args: string[]) {
  let stdout = "";
  let stderr = "";
  const unavailable = () => { throw new Error("unexpected model client construction"); };
  const status = await runCli(["claude-subagent", "check", directory, ...args], {
    out: text => { stdout += text; }, err: text => { stderr += text; },
    clientFactory: unavailable, skillsTriggerClientFactory: unavailable,
  });
  return { status, stdout, stderr };
}

async function sideFile(directory: string) {
  const [filename] = await readdir(directory);
  const bytes = await readFile(join(directory, filename!), "utf8");
  const report: ReportV1 = JSON.parse(bytes);
  expect(validateReport(report)).toEqual({ valid: true, issues: [] });
  return { bytes, report, filename };
}

it("checks the tracked agent directory in CI and reports every documented roles warning", async () => {
  const result = await invoke(".claude/agents", "--json");
  expect(result).toMatchObject({ status: 0, stderr: "" });
  const parsed = JSON.parse(result.stdout);
  expect(parsed.ok).toBe(true);
  expect(parsed.findings).toHaveLength(17);
  for (const finding of parsed.findings) expect(finding).toMatchObject({
    rule: "unknown-field", field: "roles", severity: "warning",
  });
});

it("emits repeatable external directory reports from consumed bytes, preserving duplicate participants", async () => {
  const directory = join(scratch, "agents");
  await mkdir(join(directory, "nested"), { recursive: true });
  const first = definition.replace("name: reader", "ownerhint: plant\nname: reader");
  await writeFile(join(directory, "agent.md"), first);
  await writeFile(join(directory, "nested", "agent.md"), definition);
  await writeFile(join(directory, "ignored.txt"), "not selected");
  const native = await invoke(directory, "--json");
  expect(native.status).toBe(1);
  const parsed = JSON.parse(native.stdout);
  expect(parsed.findings).toContainEqual(expect.objectContaining({
    rule: "duplicate-name", relatedPaths: ["agent.md", "nested/agent.md"],
  }));
  expect((await invoke(directory)).stdout).toContain("nested/agent.md");
  for (const name of ["one", "two"]) {
    expect(await invoke(directory, "--json", "--report", join(scratch, name))).toEqual(native);
  }
  const firstReport = await sideFile(join(scratch, "one"));
  expect(await sideFile(join(scratch, "two"))).toEqual(firstReport);
  const suite = firstReport.report.suites[0]!;
  expect(firstReport.bytes).not.toContain(scratch);
  expect(suite.binding).toMatchObject({ method: "static", executions: [{ caseIndex: 0, method: "static" }] });
  expect(suite.binding!.artifacts).toEqual([
    {role: "checked-file", id: "agent.md", sha256: hash(first)},
    {role: "checked-file", id: "nested/agent.md", sha256: hash(definition)},
  ]);
  const rubric = hash(await readFile("docs/rubric/claude-subagent.md"));
  expect(suite.binding!.ruleRevisions).toEqual(["duplicate-name", "unknown-field"].map(rule => ({
    ruleId: "claude-subagent/" + rule, rubricSha256: rubric,
  })));
  await writeFile(join(directory, "agent.md"), definition);
  await invoke(directory, "--report", join(scratch, "changed"));
  const changed = (await sideFile(join(scratch, "changed"))).report;
  expect(changed.inputId).not.toBe(firstReport.report.inputId);
  expect(changed.suites[0]?.binding?.artifacts).toHaveLength(2);
});

it("reports malformed definitions as checked data and masks protected field names", async () => {
  const directory = join(scratch, "agents");
  await mkdir(directory);
  const marker = "synthetic-private-marker";
  vi.stubEnv("MUSTER_API_KEY", marker);
  await writeFile(join(directory, "bad.md"), "plain text\n");
  await writeFile(join(directory, "field.md"), definition.replace("name: reader", marker + ": value\nname: reader"));
  const result = await invoke(directory, "--json", "--report", join(scratch, "report"));
  expect(result.status).toBe(1);
  const { bytes, report } = await sideFile(join(scratch, "report"));
  expect(bytes).not.toContain(marker);
  expect(report.suites[0]?.binding?.artifacts).toHaveLength(2);
  expect(report.counts.failed).toBe(1);
});

it("distinguishes a completed empty scan from fatal or interrupted input without fabricating a grade", async () => {
  const directory = join(scratch, "agents");
  await mkdir(directory);
  expect((await invoke(directory, "--report", join(scratch, "empty"))).status).toBe(0);
  const empty = (await sideFile(join(scratch, "empty"))).report;
  const rawRead = binding.readReportInput;
  vi.spyOn(binding, "readReportInput").mockImplementation((path, role) => {
    if (String(path).endsWith("z.md")) throw new Error("synthetic read failure");
    return rawRead(path, role);
  });
  await writeFile(join(directory, "a.md"), definition);
  await writeFile(join(directory, "z.md"), definition);
  const native = await invoke(directory, "--json");
  expect(native.status).toBe(2);
  expect(await invoke(directory, "--json", "--report", join(scratch, "partial"))).toEqual(native);
  const partial = (await sideFile(join(scratch, "partial"))).report;
  expect(partial.suites[0]?.cases).toEqual([]);
  expect(partial.suites[0]?.binding?.method).toBeUndefined();
  expect(partial.suites[0]?.binding?.artifacts).toEqual([expect.objectContaining({role:"checked-file", sha256:hash(definition)})]);
  await rm(directory, { recursive: true });
  expect((await invoke(directory, "--report", join(scratch, "fatal"))).status).toBe(2);
  const fatal = (await sideFile(join(scratch, "fatal"))).report;
  expect(fatal.inputId).not.toBe(empty.inputId);
  expect(fatal.suites[0]?.binding?.artifacts).toEqual([]);
});

it("rejects Markdown reports in the input tree before checking or creating entries", async () => {
  const directory = join(scratch, "agents");
  await mkdir(directory);
  await writeFile(join(directory, "agent.md"), definition);
  const alias = join(scratch, "alias");
  await symlink(directory, alias, "dir");
  const reads = vi.spyOn(binding, "readReportInput");
  for (const destination of [directory, relative(process.cwd(), join(directory, "new")), join(alias, "new")]) {
    const args = ["--json", "--report", destination, "--report-format", "json,md,junit"];
    const first = await invoke(directory, ...args);
    expect(first).toMatchObject({ status: 2, stdout: "" });
    expect(first.stderr).toMatch(/Markdown.*outside/i);
    expect(await invoke(directory, ...args)).toEqual(first);
    expect(await readdir(directory)).toEqual(["agent.md"]);
  }
  expect(reads).not.toHaveBeenCalled();
  const inside = join(directory, "reports");
  const args = ["--json", "--report", inside, "--report-format", "json,junit"];
  const native = await invoke(directory, "--json");
  expect(await invoke(directory, ...args)).toEqual(native);
  expect(await invoke(directory, ...args)).toEqual(native);
  expect(await readdir(inside)).toHaveLength(2);
  expect((await invoke(directory, "--report", join(scratch, "agents-sibling"), "--report-format", "md")).status).toBe(0);
});
