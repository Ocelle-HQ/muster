import { copyFile, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Ajv } from "ajv";
import { expect, it, vi } from "vitest";
import { runCli } from "../../src/cli/index.js";
import { loadReportSchema, validateReport, type ReportV1 } from "../../src/core/report/index.js";
import { parseFindingBaseline, parseFindingWaivers } from "../../src/core/report/finding-policy.js";

const validateStructure = new Ajv().compile(loadReportSchema());

function checkedReport(bytes: string): ReportV1 {
  const report: ReportV1 = JSON.parse(bytes);
  expect(validateStructure(report), JSON.stringify(validateStructure.errors)).toBe(true);
  expect(validateReport(report)).toEqual({ valid: true, issues: [] });
  return report;
}

async function sideFile(directory: string): Promise<string> {
  const entries = await readdir(directory);
  expect(entries).toHaveLength(1);
  return join(directory, entries[0]!);
}

it("validates the generated baseline and waiver example through the native report merge", async () => {
  const root = await mkdtemp(join(tmpdir(), ".finding-policy-consumer-"));
  vi.stubEnv("MUSTER_SOUL_ROOT", root);
  const transport = vi.fn(() => { throw new Error("offline example must not open a client"); });
  vi.stubGlobal("fetch", transport);
  for (const key of ["MUSTER_ENDPOINT", "MUSTER_BASE_URL", "MUSTER_A2A_ENDPOINT"]) vi.stubEnv(key, undefined);

  async function invoke(...args: string[]) {
    let stdout = "";
    let stderr = "";
    const status = await runCli(args, {
      out: chunk => { stdout += chunk; },
      err: chunk => { stderr += chunk; },
      clientFactory: transport,
      skillsTriggerClientFactory: transport,
    });
    return { status, stdout, stderr };
  }

  try {
    const file = join(root, "HEARTBEAT.md");
    const baseline = join(root, "baseline.json");
    const reviewed = join(root, "reviewed.json");
    const waivers = join(root, "waivers.yaml");
    const added = join(root, "new");
    const unchanged = join(root, "unchanged");
    const waived = join(root, "waived");
    const merged = join(root, "merge");
    const check = (...args: string[]) => invoke("check", file, "--adapter", "heartbeat", "--json", ...args);

    await writeFile(file, "# Project heartbeat\n\n- Review open work\n");
    expect(await check("--write-baseline", baseline)).toMatchObject({ status: 0 });
    expect(parseFindingBaseline(await readFile(baseline, "utf8")).fingerprints).toEqual([]);

    await copyFile("examples/baseline-and-waivers/HEARTBEAT.md", file);
    const native = await check();
    expect(native.status).toBe(1);
    expect(await check("--baseline", baseline, "--report", added)).toMatchObject({ status: 1, stdout: native.stdout });
    const newReport = checkedReport(await readFile(await sideFile(added), "utf8"));
    const onNew = newReport.suites[0]!.cases[0]!.evidence.findings?.[0];
    expect(onNew?.baselineState).toBe("new");

    expect(await check("--write-baseline", reviewed)).toMatchObject({ status: 0 });
    const { fingerprints } = parseFindingBaseline(await readFile(reviewed, "utf8"));
    expect(fingerprints).toEqual([onNew?.fingerprint]);
    expect(await check("--baseline", reviewed, "--report", unchanged))
      .toMatchObject({ status: 0, stdout: native.stdout, stderr: expect.stringContaining("native exit 1") });
    const unchangedFile = await sideFile(unchanged);
    const unchangedReport = checkedReport(await readFile(unchangedFile, "utf8"));
    expect(unchangedReport).toMatchObject({ exitCode: 1, ok: false, waivedFindings: 0 });
    expect(unchangedReport.suites[0]!.cases[0]!.evidence.findings?.[0])
      .toMatchObject({ baselineState: "unchanged", fingerprint: fingerprints[0] });

    const suppression = { owner: "documentation", reason: "Editorial review pending", expires: "2030-01-02" };
    const waiverBytes = JSON.stringify({ waivers: [{ fingerprint: fingerprints[0], ...suppression }] });
    await writeFile(waivers, waiverBytes);
    expect(await check("--waivers", waivers, "--as-of", suppression.expires, "--report", waived))
      .toMatchObject({ status: 0, stdout: native.stdout, stderr: expect.stringContaining("native exit 1") });
    const waivedFile = await sideFile(waived);
    const waivedReport = checkedReport(await readFile(waivedFile, "utf8"));
    expect(waivedReport).toMatchObject({ exitCode: 1, ok: false, waivedFindings: 1 });
    expect(waivedReport.suites[0]!.cases[0]).toMatchObject({
      status: "failed", evidence: { findings: [expect.objectContaining({ fingerprint: fingerprints[0], suppression })] },
    });

    const expired = ["--waivers", waivers, "--as-of", "2030-01-03"];
    expect(await check(...expired)).toMatchObject({ status: 1, stderr: expect.stringContaining("expired") });
    expect(await readFile(waivers, "utf8")).toBe(waiverBytes);
    expect(await check(...expired, "--prune-waivers")).toMatchObject({ status: 1 });
    expect(parseFindingWaivers(await readFile(waivers, "utf8"))).toEqual([]);
    expect(await check()).toEqual(native);

    await mkdir(merged);
    await copyFile(unchangedFile, join(merged, "unchanged.json"));
    await copyFile(waivedFile, join(merged, "waived.json"));
    const result = await invoke("report", "merge", merged);
    expect(result.status).toBe(1);
    const report = checkedReport(result.stdout);
    expect(report).toMatchObject({ exitCode: 1, ok: false, counts: { total: 2, failed: 2 }, waivedFindings: 1 });
    const findings = report.suites.flatMap(suite => suite.cases.flatMap(item => item.evidence.findings ?? []));
    expect(findings).toEqual(expect.arrayContaining([
      expect.objectContaining({ fingerprint: fingerprints[0], baselineState: "unchanged" }),
      expect.objectContaining({ fingerprint: fingerprints[0], suppression }),
    ]));
    expect(transport).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    await rm(root, { recursive: true, force: true });
  }
});
