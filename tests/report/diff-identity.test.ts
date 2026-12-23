import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { mergeReports } from "../../src/core/report/merge.js";
import { alignReportEvidence, compareStaticFindings } from "../../src/core/report/diff.js";
import { countOutcomes, type Finding, type ReportV1 } from "../../src/core/report/types.js";

function report(fingerprints: string[], inputId = "project:one") {
  const result = JSON.parse(readFileSync(new URL("../../fixtures/report/check.json", import.meta.url), "utf8")) as ReportV1;
  result.inputId = inputId;
  const suite = result.suites[0]!;
  suite.binding!.inputId = inputId;
  const item = suite.cases[0]!;
  suite.cases = [item];
  item.id = "same";
  item.status = "failed";
  result.counts = suite.counts = item.counts = countOutcomes(["failed"]);
  const rule = result.rules[0]!.id;
  item.evidence.findings = fingerprints.map((fingerprint): Finding => ({
    ruleId:rule, level:"error", fingerprint, message:"hidden diagnostic",
    location:{uri:"example.md",region:{startLine:5}},
  }));
  return result;
}

it("classifies equal-size static sets with rule and location independently of direction", () => {
  const base = report(["A","B"]);
  const head = report(["C","B"]);
  const rows = compareStaticFindings([base], [head]);
  expect(rows.map(r => [r.fingerprint, r.state])).toEqual([["A","fixed"],["B","unchanged"],["C","new"]]);
  expect(rows[0]!.base).toMatchObject({ruleId:base.rules[0]!.id,location:{uri:"example.md",region:{startLine:5}}});
  expect(JSON.stringify(rows)).not.toContain("hidden diagnostic");
  expect(compareStaticFindings([head], [base]).map(r => r.state)).toEqual(["new","unchanged","fixed"]);
});

it("uses the current case position only to locate its execution observations", () => {
  const left=report(["A"]);const suite=left.suites[0]!;
  suite.cases.push({...structuredClone(suite.cases[0]!),id:"other"});
  suite.binding!.executions=[{caseIndex:0,method:"replay"},{caseIndex:1,method:"live"}];
  const right=structuredClone(left);right.suites[0]!.cases.reverse();
  right.suites[0]!.binding!.executions=[{caseIndex:0,method:"live"},{caseIndex:1,method:"replay"}];
  const [aligned]=alignReportEvidence([left],[right]);
  expect(aligned!.cases.map(c=>[c.caseId,c.base[0]?.executions[0]?.method,c.head[0]?.executions[0]?.method]))
    .toEqual([["other","live","live"],["same","replay","replay"]]);
});

it("peels consistent repeated merge wrappers, preserving source identity across names and array offsets", () => {
  const a=report(["A"]), b=report(["B"],"project:two");
  const merged=mergeReports([{filename:"z",report:a},{filename:"a",report:b}],"test");
  const twice=mergeReports([{filename:"outer",report:merged}],"other");
  twice.suites.reverse();
  expect(compareStaticFindings([b,a],[twice]).map(r=>[r.fingerprint,r.state])).toEqual([["A","unchanged"],["B","unchanged"]]);
  const invalid=structuredClone(twice);invalid.suites[0]!.cases[0]!.id="unwrapped";
  expect(compareStaticFindings([a,b],[invalid]).every(r=>r.state!=="fixed"&&r.state!=="new")).toBe(true);
});

it("preserves duplicate and missing owners, legacy scheme uncertainty and rule-authority changes", () => {
  const a=report(["A"]), b=report(["B"]);
  const duplicate=structuredClone(b);duplicate.suites[0]!.cases.push(structuredClone(duplicate.suites[0]!.cases[0]!));
  expect(alignReportEvidence([a],[duplicate])[0]!.cases[0]!.status).toBe("ambiguous");
  expect(compareStaticFindings([a],[duplicate]).every(r=>r.state==="uncomparable")).toBe(true);
  for(const status of ["errored","skipped"] as const){
    const changed=structuredClone(b);changed.suites[0]!.cases[0]!.status=status;
    expect(compareStaticFindings([a],[changed]).map(r=>r.state)).toEqual(["uncomparable","uncomparable"]);
  }
  expect(compareStaticFindings([a],[])[0]!.state).toBe("uncomparable");
  const legacy=structuredClone(b);delete legacy.suites[0]!.binding;
  expect(compareStaticFindings([a],[legacy]).every(r=>r.state==="uncomparable")).toBe(true);
  const oldMerged=mergeReports([{filename:"old",report:legacy}],"test");
  expect(alignReportEvidence([oldMerged],[oldMerged])[0]!.status).toBe("ambiguous");
  b.suites[0]!.binding!.ruleRevisions=[{ruleId:b.rules[0]!.id,specVersion:"changed"}];
  expect(compareStaticFindings([a],[b]).every(r=>r.state==="uncomparable")).toBe(true);
});

it("deduplicates identical occurrences and leaves contradictory observations ambiguous in either order", () => {
  const base = report(["A", "A"]);
  const head = report(["A"]);
  expect(compareStaticFindings([base], [head])).toHaveLength(1);
  expect(compareStaticFindings([base], [head])[0]!.state).toBe("unchanged");
  const findings = base.suites[0]!.cases[0]!.evidence.findings!;
  findings[1]!.location = { uri: "https://private.invalid/value" };
  const expected = compareStaticFindings([base], [head]);
  expect(expected[0]).toMatchObject({ state: "uncomparable", reason: "conflicting-fingerprint" });
  expect(expected[0]).not.toHaveProperty("base");
  findings.reverse();
  expect(compareStaticFindings([base], [head])).toEqual(expected);
  head.suites[0]!.cases[0]!.evidence.findings![0]!.location = findings[0]!.location!;
  expect(JSON.stringify(compareStaticFindings([base], [head]))).not.toContain("private.invalid");
});

it("requires a supported originating version even when both declarations agree", () => {
  const unknown = report(["A"]);
  unknown.toolVersion = unknown.suites[0]!.binding!.toolVersion = "unrecognized";
  expect(compareStaticFindings([unknown], [unknown])[0]!.reason).toBe("unknown-or-incompatible-fingerprint-generation");
  const release = report(["B"]);
  release.toolVersion = release.suites[0]!.binding!.toolVersion = "2.0.0";
  expect(compareStaticFindings([release], [release], "2.0.0")[0]!.state).toBe("unchanged");
});

it("blocks static changes when a shared rule definition differs without revision metadata", () => {
  const base = report(["A"]);
  const head = report(["B"]);
  delete base.suites[0]!.binding!.ruleRevisions;
  delete head.suites[0]!.binding!.ruleRevisions;
  head.rules[0]!.shortDescription = "Revised grading criterion";
  expect(compareStaticFindings([base], [head]).map(row => row.reason)).toEqual([
    "different-or-unknown-rule-authority", "different-or-unknown-rule-authority",
  ]);
});

it("marks contradictory standalone origins ambiguous in the passive join and static results", () => {
  const base = report(["A"]);
  const head = report(["B"]);
  head.inputId = "project:unrelated";
  expect(alignReportEvidence([base], [head]).every(row => row.status !== "matched")).toBe(true);
  expect(compareStaticFindings([base], [head]).every(row => row.state === "uncomparable")).toBe(true);
});

it("never treats a fatal empty suite as a measured disappearance or introduction", () => {
  const base = JSON.parse(readFileSync(new URL("../../fixtures/report/skprofile.json", import.meta.url), "utf8")) as ReportV1;
  const head = structuredClone(base);
  head.exitCode = 2;
  head.ok = false;
  const suite = head.suites[0]!;
  suite.cases = [];
  suite.counts = head.counts = countOutcomes([]);
  delete suite.binding!.method;
  delete suite.binding!.executions;
  suite.findings = [];
  for (const [left, right] of [[base, head], [head, base]] as const) {
    const rows = compareStaticFindings([left], [right]);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every(row => row.state === "uncomparable")).toBe(true);
  }
});
