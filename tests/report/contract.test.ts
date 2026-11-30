import { Ajv } from "ajv";
import { describe, expect, it } from "vitest";
import {
  assembleReport, countOutcomes, validateReport, loadReportSchema, type ReportCase, type ReportV1,
} from "../../src/core/report/index.js";

const one: ReportCase = {
  id: "c1", status: "passed", counts: { total: 1, passed: 1, failed: 0, skipped: 0, errored: 0 },
  evidence: {
    layer: "behave", runGroups: [{
      label: "composed", kind: "observed", runs: [
        { status: "passed", findings: [{ ruleId: "R1", level: "note", message: "Observed", fingerprint: "fp" }] },
        { status: "failed" }, { status: "errored" },
      ], passRate: 1 / 3,
    }],
  },
};

function fixture(): ReportV1 {
  return assembleReport({
    toolVersion: "1.0.0", command: "behave run", inputId: "suite.yaml", ok: true,
    summary: "complete", exitCode: 0,
    rules: [{ id: "R1", name: "rule", shortDescription: "demo", layer: "behave", defaultLevel: "note" }],
    suites: [{ id: "demo", cases: [structuredClone(one)] }],
  });
}

describe("report-v1 portable contract", () => {
  it("counts a case with three child observations once", () => {
    const report = fixture();
    expect(report.counts).toEqual(one.counts);
    expect(acceptsStructure(report)).toBe(true);
    expect(validateReport(report)).toEqual({ valid: true, issues: [] });
  });
});

const acceptsStructure = new Ajv().compile(loadReportSchema());

function errorPaths(value: unknown, stage: "structure" | "semantics") {
  expect(acceptsStructure(value)).toBe(stage === "semantics");
  const result = validateReport(value);
  expect(result.valid).toBe(false);
  expect(result.issues.every(issue => issue.stage === stage)).toBe(true);
  return result.issues.map(issue => issue.path);
}

describe("two-stage validation", () => {
  it("rejects malformed structure before semantics", () => {
    expect(errorPaths({ schemaVersion: "1", rules: null }, "structure")).toContain("/rules");
    const report = fixture();
    Object.assign(report.suites[0], { schemaVersion: "1" });
    expect(errorPaths(report, "structure")).toContain("/suites/0");
  });

  it("rejects child totals independently at every population boundary", () => {
    for (const [path, select] of [
      ["/counts", (r: ReportV1) => r.counts],
      ["/suites/0/counts", (r: ReportV1) => r.suites[0].counts],
      ["/suites/0/cases/0/counts", (r: ReportV1) => r.suites[0].cases[0].counts],
    ] as const) {
      const report = fixture();
      select(report).total = 3;
      expect(errorPaths(report, "semantics")).toEqual([path + "/total"]);
    }
  });

  it("rejects a shifted bucket despite unchanged total and sum", () => {
    const report = fixture();
    const errored = { ...structuredClone(one), id: "c2", status: "errored" as const, counts: countOutcomes(["errored"]) };
    report.suites[0].cases.push(errored);
    report.suites[0].counts = countOutcomes(["passed", "errored"]);
    report.counts = { ...report.suites[0].counts };
    expect(validateReport(report).valid).toBe(true);
    for (const boundary of [report, report.suites[0], errored]) {
      const expectedPath = boundary === report ? "" : boundary === errored ? "/suites/0/cases/1" : "/suites/0";
      boundary.counts.errored--;
      boundary.counts.failed++;
      expect(errorPaths(report, "semantics")).toEqual([
        expectedPath + "/counts/failed", expectedPath + "/counts/errored",
      ]);
      boundary.counts.errored++;
      boundary.counts.failed--;
    }
  });

  it("rejects an unresolved nested reference and duplicate catalog IDs independently", () => {
    const report = fixture();
    report.rules[0].id = "missing";
    expect(errorPaths(report, "semantics")).toEqual([
      "/suites/0/cases/0/evidence/runGroups/0/runs/0/findings/0/ruleId",
    ]);
    report.rules[0].id = "R1";
    report.rules.push({ ...report.rules[0] });
    expect(errorPaths(report, "semantics")).toEqual(["/rules/1/id"]);
  });

  it("checks references in suite, direct, and ungrouped trial findings", () => {
    const report = fixture();
    const orphan = { ruleId: "missing", level: "warning" as const, fingerprint: "fp2", message: "m" };
    report.suites[0].findings = [orphan];
    report.suites[0].cases[0].evidence = {
      layer: "sop", findings: [orphan], trials: [{ status: "failed", findings: [orphan] }],
    };
    expect(errorPaths(report, "semantics")).toEqual([
      "/suites/0/findings/0/ruleId", "/suites/0/cases/0/evidence/findings/0/ruleId",
      "/suites/0/cases/0/evidence/trials/0/findings/0/ruleId",
    ]);
  });

  it("represents aggregate skills and distinguishes absent from observed adversarial trials", () => {
    const report = fixture();
    const item = report.suites[0].cases[0];
    item.evidence = { layer: "skills", runGroups: [{
      label: "composed", kind: "aggregate",
      measurements: [{ name: "runsTriggered", value: 2 }, { name: "runsTotal", value: 3 }],
    }] };
    expect(validateReport(report).valid).toBe(true);
    item.evidence = { layer: "crosslayer", runGroups: [
      { label: "baseline", kind: "observed", runs: [{ status: "passed" }], passRate: 1 },
      { label: "composed", kind: "observed", runs: [{ status: "errored" }], passRate: 0 },
      { label: "adversarial", kind: "unavailable" },
    ] };
    expect(validateReport(report).valid).toBe(true);
    const groups = item.evidence.runGroups!;
    groups[2] = { label: "adversarial", kind: "observed", runs: [{ status: "failed" }], passRate: 0 };
    expect(validateReport(report).valid).toBe(true);
    groups.pop();
    expect(errorPaths(report, "semantics")).toEqual(["/suites/0/cases/0/evidence/runGroups"]);
    groups.push({ kind: "unavailable", label: "adversarial" });
    Object.assign(groups[2], { runs: [], passRate: 0 });
    expect(errorPaths(report, "structure")).toContain("/suites/0/cases/0/evidence/runGroups/2");
  });
});

describe("location and severity degradation", () => {
  it("accepts partial coordinates and distinguishes logical paths from file URIs at each level", () => {
    const report = fixture();
    report.location = { uri: "fixtures/suite.yaml" };
    const suite = report.suites[0];
    suite.location = { logicalPath: "cases" };
    const c = suite.cases[0];
    c.location = { logicalPath: "cases[0]" };
    if (c.evidence.layer !== "behave") throw new Error("expected behavioral fixture");
    const trial = c.evidence.runGroups![0].runs[0];
    trial.location = { uriBaseId: "PROJECT", uri: "rules.md", region: { startLine: 3 } };
    const finding = trial.findings![0];
    finding.location = { logicalPath: "metadata.count" };
    expect(finding).not.toHaveProperty("nativeSeverity");
    expect(validateReport(report).valid).toBe(true);
    finding.nativeSeverity = "info";
    expect(validateReport(report).valid).toBe(true);
    trial.location.region = { startColumn: 0 };
    expect(errorPaths(report, "structure")).toContain(
      "/suites/0/cases/0/evidence/runGroups/0/runs/0/location/region/startColumn",
    );
  });
});
