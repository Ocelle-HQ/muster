import { spawnSync } from "node:child_process";
import { cp, mkdtemp, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { validateReport, type ReportV1 } from "../../src/core/report/index.js";

const source = fileURLToPath(new URL("../../examples/repo-run", import.meta.url));
const cli = fileURLToPath(new URL("../../src/cli/index.ts", import.meta.url));
const generated = ["muster.yaml", "muster-cts.yaml", "muster-skills.yaml", "muster-tools.json"];

function invoke(root: string, command: string) {
  const result = spawnSync(process.execPath, ["--import", import.meta.resolve("tsx"), cli, command], {
    cwd: root, env: { PATH: process.env.PATH }, encoding: "utf8", timeout: 15_000,
  });
  if (result.error) throw result.error;
  return result;
}

async function cohort(root: string, after = new Set<string>()) {
  const parent = join(root, ".muster", "reports");
  const names = await readdir(parent);
  const added = names.filter(name => !after.has(name));
  expect(added).toHaveLength(1);
  const directory = join(parent, added[0]!);
  const files = await readdir(directory);
  expect(files).toHaveLength(4);
  expect(files).toContain("merged.json");
  const reports = new Map<string, ReportV1>();
  for (const file of files) {
    const report: ReportV1 = JSON.parse(await readFile(join(directory, file), "utf8"));
    expect(validateReport(report).valid, file).toBe(true);
    reports.set(report.command, report);
  }
  expect([...reports.keys()].sort()).toEqual(["cts run", "report merge", "skills run", "tools run"]);
  return { names: new Set(names), reports };
}

it("runs the documented offline example, then keeps evaluating after a failed Skills layer", async () => {
  const sandbox = await mkdtemp(join(tmpdir(), "muster-quickstart-"));
  try {
    const roots = ["first", "second"].map(name => join(sandbox, name));
    const snapshots = [];
    const passes = [];
    for (const root of roots) {
      await cp(source, root, { recursive: true });
      const first = invoke(root, "init");
      expect(first.status, first.stderr).toBe(0);
      const timestamps = () => Promise.all(generated.map(async name => (await stat(join(root, name), { bigint: true })).mtimeNs));
      const initialTimes = await timestamps();
      const second = invoke(root, "init");
      expect(second.status, second.stderr).toBe(0);
      expect(await timestamps()).toEqual(initialTimes);
      snapshots.push(await Promise.all(generated.map(name => readFile(join(root, name), "utf8"))));

      const passed = invoke(root, "run");
      expect(passed.status, passed.stderr).toBe(0);
      const complete = await cohort(root);
      expect(complete.reports.get("report merge")!.counts).toEqual({ total: 3, passed: 3, failed: 0, skipped: 0, errored: 0 });
      passes.push(complete);
    }
    expect(snapshots[0]).toEqual(snapshots[1]);
    expect(passes[0]!.reports.get("report merge")!.inputId).toBe(passes[1]!.reports.get("report merge")!.inputId);

    const root = roots[0]!;
    const skill = join(root, "skills/review/SKILL.md");
    const text = await readFile(skill, "utf8");
    expect(text).toContain("description:");
    await writeFile(skill, text.replace(/^description:.*\n/mu, ""));
    const failed = invoke(root, "run");
    expect(failed.status, failed.stderr).toBe(1);
    const result = await cohort(root, passes[0]!.names);
    expect(result.reports.get("cts run")!.exitCode).toBe(0);
    expect(result.reports.get("skills run")!.exitCode).toBe(1);
    expect(result.reports.get("tools run")!.counts.passed).toBe(1);
    const merged = result.reports.get("report merge")!;
    expect(merged.exitCode).toBe(1);
    expect(merged.counts).toEqual({ total: 3, passed: 2, failed: 1, skipped: 0, errored: 0 });
  } finally {
    await rm(sandbox, { recursive: true, force: true });
  }
}, 30_000);
