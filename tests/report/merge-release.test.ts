import { cp, mkdir, mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { runCli } from "../../src/cli/index.js";
import { canonicalJson } from "../../src/core/canonical-json.js";
import { validateReport, type ReportV1 } from "../../src/core/report/index.js";

const fixtures = new URL("../../fixtures/report/", import.meta.url);
const read = (path: string) => readFile(new URL(path, fixtures), "utf8");

async function merge(dir: string) {
  let stdout = "";
  let stderr = "";
  const status = await runCli(["report", "merge", dir], {
    out: chunk => { stdout += chunk; }, err: chunk => { stderr += chunk; },
  });
  return { status, stdout, stderr };
}

it("regenerates the published stack from all fourteen sources in either creation order", async () => {
  const root = await mkdtemp(join(tmpdir(), "muster-stack-order-"));
  try {
    const names = (await readdir(fixtures)).filter(name => name.endsWith(".json")).sort();
    expect(names).toHaveLength(14);
    const expectedBytes = await read("merged/stack.json");
    const expected = JSON.parse(expectedBytes) as ReportV1;
    expect(validateReport(expected).valid).toBe(true);
    expect(canonicalJson(expected)).toBe(expectedBytes);
    expect(expected.counts).toEqual({ total: 27, passed: 18, failed: 7, skipped: 2, errored: 0 });
    const { version } = JSON.parse(await readFile(new URL("../../package.json", import.meta.url), "utf8")) as { version: string };
    const releaseBytes = expected.toolVersion === version ? expectedBytes : canonicalJson({ ...expected, toolVersion: version });
    for (const [index, order] of [names, [...names].reverse()].entries()) {
      const dir = join(root, String(index));
      await mkdir(dir);
      for (const name of order) await cp(new URL(name, fixtures), join(dir, name));
      const actual = await merge(dir);
      expect(actual).toEqual({ status: 1, stdout: releaseBytes, stderr: "" });
      expect((JSON.parse(actual.stdout) as ReportV1).toolVersion).toBe(version);
    }
  } finally { await rm(root, { recursive: true, force: true }); }
});

it("preserves a measured k-of-n case alongside a genuine errored case in a mixed stack", async () => {
  const root = await mkdtemp(join(tmpdir(), "muster-stack-statuses-"));
  try {
    for (const path of ["merged/control/k-of-n.json", "merged/control/errored-case.json", "skills.json", "check.json"]) {
      await cp(new URL(path, fixtures), join(root, path.split("/").at(-1)!));
    }
    const result = await merge(root);
    expect(result.status).toBe(1);
    expect(result.stderr).toBe("");
    const report = JSON.parse(result.stdout) as ReportV1;
    expect(validateReport(report).valid).toBe(true);
    expect(report.counts).toEqual({ total: 6, passed: 2, failed: 1, skipped: 2, errored: 1 });
    const cases = report.suites.flatMap(suite => suite.cases);
    const measured = cases.find(item => item.evidence.layer === "behave")?.evidence;
    if (measured?.layer !== "behave") throw new Error("missing k-of-n case");
    const observed = measured.runGroups?.[0];
    expect(observed?.runs.map(trial => trial.status)).toEqual(["passed", "failed", "errored"]);
    expect(new Set(cases.map(item => item.id)).size).toBe(6);
  } finally { await rm(root, { recursive: true, force: true }); }
});

it.each([
  ["bad-counts.json", "/counts/total"],
  ["dangling-rule.json", "/suites/0/cases/0/evidence/runGroups/0/runs/0/findings/0/ruleId"],
])("rejects the packaged %s control at the intended validation boundary", async (name, path) => {
  const dir = await mkdtemp(join(tmpdir(), "muster-stack-invalid-"));
  try {
    const bytes = await read("merged/control/" + name);
    const input: unknown = JSON.parse(bytes);
    expect(canonicalJson(input)).toBe(bytes);
    const verdict = validateReport(input);
    expect(verdict.valid).toBe(false);
    expect(verdict.issues.map(issue => [issue.stage, issue.path])).toEqual([["semantics", path]]);
    await cp(new URL("merged/control/" + name, fixtures), join(dir, name));
    const result = await merge(dir);
    expect(result.status).toBe(2);
    expect(result.stdout).toBe("");
    expect(result.stderr).toContain(name);
    expect(result.stderr).toContain(path);
  } finally { await rm(dir, {recursive:true, force:true}); }
});
