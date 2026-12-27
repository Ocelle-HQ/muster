import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { expect, it, vi } from "vitest";
import { canonicalJson } from "../../src/core/canonical-json.js";
import { countOutcomes, mergeReports, validateReport, type ReportV1 } from "../../src/core/report/index.js";
import * as validation from "../../src/core/report/validate.js";

const fixtureRoot = new URL("../../fixtures/report/", import.meta.url);
function load(path: string): ReportV1 {
  return JSON.parse(readFileSync(new URL(path, fixtureRoot), "utf8")) as ReportV1;
}
const shared = () => load("merged/control/k-of-n.json");
const source = (filename: string, report: unknown = shared()) => ({ filename, report });
const token = (filename: string) => createHash("sha256").update(filename).digest("hex");

it("merges fourteen original report groups into one ordinary v1 envelope", () => {
  const sources = readdirSync(fixtureRoot).filter(name => name.endsWith(".json")).map(name => source(name, load(name)));
  expect(sources).toHaveLength(14);
  const result = mergeReports(sources, "test");
  expect(validateReport(result)).toEqual({ valid: true, issues: [] });
  expect(result.counts).toEqual({total: 27, passed: 18, failed: 7, skipped: 2, errored: 0});
  expect(result.exitCode).toBe(1);
  expect(result.rules).toHaveLength(17);
  expect(result.rules.map(rule => rule.id)).toContain("tools/mcp-pin-description-changed");
});

it("produces the same bytes for reversed sources and counts the three trials as one", () => {
  const original = shared();
  const frozenBytes = canonicalJson(original);
  const files = [source("ä.json", original), source("Z.json", original)];
  const result = mergeReports(files, "test");
  expect(canonicalJson(mergeReports([...files].reverse(), "test"))).toBe(canonicalJson(result));
  const first = result.suites[0]!;
  expect(JSON.parse(first.id)).toEqual([token("Z.json"),0,"demo"]);
  expect(JSON.parse(first.cases[0]!.id)).toEqual([token("Z.json"),"behave",0,0,"c1"]);
  expect(result.suites.map(suite => suite.counts.total)).toEqual([1,1]);
  expect(result.suites.flatMap(suite => suite.cases)).toHaveLength(2);
  expect(first.cases[0]!.evidence).toEqual(original.suites[0]!.cases[0]!.evidence);
  expect(canonicalJson(original)).toBe(frozenBytes);
  expect(result.rules).toHaveLength(1);
});

it("keeps repeated source-native identities distinct and preserves every outcome", () => {
  const report = shared();
  const suite = report.suites[0]!;
  const statuses = ["passed", "failed", "skipped", "errored"] as const;
  suite.cases = statuses.map(status => ({...suite.cases[0]!, status, counts:countOutcomes([status])}));
  suite.counts = countOutcomes(statuses);
  report.counts = suite.counts;
  const out = mergeReports([source("one.json",report), source("two.json",report)], "test");
  expect(out.counts).toEqual({total:8,passed:2,failed:2,skipped:2,errored:2});
  expect(new Set(out.suites.flatMap(s => s.cases.map(c => c.id))).size).toBe(8);
  expect(out.exitCode).toBe(1);
});

it.each([[0,false,1], [1,false,1], [2,false,2], [0,true,0]] as const)(
  "carries a native empty verdict exit %i / ok %s through singleton and mixed results", (exitCode,ok,expected) => {
    const empty = {...shared(),suites:[],counts:countOutcomes([]),exitCode,ok};
    for (const files of [[source("zero.json",empty)], [source("ok.json"),source("zero.json",empty)]]) {
      expect(mergeReports(files,"v")).toMatchObject({exitCode:expected,ok:expected===0});
    }
  }
);

it("rejects invalid source counts, dangling references, incompatible versions and ambiguous rules", () => {
  const broken = shared();
  broken.counts.failed = 1;
  expect(() => mergeReports([source("wrong.json",broken)],"v")).toThrow(/wrong.json.*counts/);
  expect(() => mergeReports([source("bad.json",{...shared(),rules:[]})],"v")).toThrow(/bad.json.*ruleId/);
  expect(() => mergeReports([source("v1.json"),source("v2.json",{...shared(),schemaVersion:"2"})],"v")).toThrow(/v2.json.*2.*1/);
  const conflict = shared();
  conflict.rules[0]!.name = "different rule";
  expect(() => mergeReports([source("a.json"),source("b.json",conflict)],"v")).toThrow(/a.json.*b.json/);
  expect(() => mergeReports([source("a.json"),source("a.json")],"v")).toThrow(/duplicate/i);
  expect(() => mergeReports([],"v")).toThrow(/no report/i);
});

it("validates the assembled envelope independently of valid inputs", () => {
  const real = validation.validateReport;
  const spy = vi.spyOn(validation,"validateReport").mockImplementation(candidate => {
    if ((candidate as ReportV1)?.command === "report merge") {
      const corrupt = structuredClone(candidate) as ReportV1;
      corrupt.counts.skipped++;
      return real(corrupt);
    }
    return real(candidate);
  });
  try {
    expect(() => mergeReports([source("good.json")],"v")).toThrow(/merged report.*counts/i);
  } finally { spy.mockRestore(); }
});

it("keeps timings only for a fully timed stack and namespaces observation subjects", () => {
  const timed = {...shared(),nondeterministic:{observations:[{subject:"c1",durationMs:0}]}};
  const empty = {...shared(),nondeterministic:{observations:[]}};
  expect(mergeReports([source("a.json",timed),source("b.json",empty)],"v").nondeterministic)
    .toEqual({observations:[{subject:canonicalJson([token("a.json"),"c1"]),durationMs:0}]});
  expect(mergeReports([source("a.json",empty)],"v").nondeterministic).toEqual({observations:[]});
  expect(mergeReports([source("a.json",timed),source("b.json")],"v")).not.toHaveProperty("nondeterministic");
  expect(mergeReports([source("a.json")],"v")).not.toHaveProperty("nondeterministic");
});

it("retains suite, case and direct-trial findings and their fingerprints across three layers", () => {
  const report = shared();
  const finding = {ruleId: "R1", level: "note" as const, message: "Observed", fingerprint: "fp"};
  const suite = report.suites[0]!;
  suite.findings = [finding];
  const item = suite.cases[0]!;
  item.status = "errored";
  item.counts = countOutcomes(["errored"]);
  suite.counts = report.counts = item.counts;
  item.evidence = {layer: "sop", findings: [finding], trials: [{status: "errored", findings: [finding]}]};
  const result = mergeReports([source("sop.json",report), source("behave.json"), source("skills.json",load("skills.json"))],"test");
  expect(result.counts).toEqual({total:5,passed:2,failed:0,skipped:2,errored:1});
  const sop = result.suites.find(s => s.cases[0]?.evidence.layer === "sop")!;
  expect(sop.findings).toEqual([finding]);
  expect(sop.cases[0]!.evidence).toEqual(item.evidence);
  expect(result.exitCode).toBe(1);
  expect(validateReport(result).valid).toBe(true);
});

it("keeps arbitrary report values out of version and conflict diagnostics", () => {
  const secret = "synthetic-private-marker";
  const first = shared();
  const second = shared();
  for (const report of [first, second]) report.rules.push({ ...report.rules[0]!, id: secret });
  second.rules.at(-1)!.name = "different";
  const conflict = () => mergeReports([source("a.json",first),source("b.json",second)],"v");
  const version = () => mergeReports([source("a.json",{...first,schemaVersion:secret})],"v");
  expect(conflict).toThrow(/rule.*a.json.*b.json/i);
  expect(conflict).not.toThrow(secret);
  expect(version).toThrow(/a.json.*schemaVersion/);
  expect(version).not.toThrow(secret);
});

it("retains original execution positions and per-suite authority through a mixed, repeated merge", () => {
  const historical = shared();
  function bound(version: string, waivedFindings: number): ReportV1 {
    const report = shared();
    const suite = report.suites[0]!;
    const original = suite.cases[0]!;
    const skipped = { ...original, status: "skipped" as const, counts: countOutcomes(["skipped"]) };
    suite.cases = [
      { ...original, location: { uri: "live.yaml" } },
      skipped,
      { ...original, location: { uri: "replay.yaml" } },
    ];
    suite.counts = report.counts = countOutcomes(["passed", "skipped", "passed"]);
    suite.waivedFindings = report.waivedFindings = waivedFindings;
    suite.binding = {
      toolName: "source-producer", toolVersion: version, inputId: report.inputId, artifacts: [],
      executions: [{caseIndex: 0, method: "live"}, {caseIndex: 2, method: "replay"}],
      ruleRevisions: [{ruleId: "R1", specVersion: version}],
    };
    return report;
  }
  const first = bound("source-a", 1);
  const second = bound("source-b", 2);
  const known = mergeReports([source("a", first), source("b", second)], "merger");
  expect(known.waivedFindings).toBe(3);
  expect(mergeReports([source("zero", bound("source-zero", 0))], "merger").waivedFindings).toBe(0);
  expect(mergeReports([source("old", historical)], "merger")).not.toHaveProperty("waivedFindings");
  const inputs = [source("historical", historical), source("known", known)];
  const mixed = mergeReports(inputs, "outer");
  expect(mixed.toolName).toBe(JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8")).name);
  expect(mixed.toolVersion).toBe("outer");
  expect(mixed).not.toHaveProperty("waivedFindings");
  expect(mixed.suites[0]).not.toHaveProperty("binding");
  expect(mixed).toEqual(mergeReports(inputs.reverse(), "outer"));
  for (const [index, original] of [first, second].entries()) {
    const suite = mixed.suites[index + 1]!;
    expect(suite.binding).toEqual(original.suites[0]!.binding);
    expect(suite.binding?.executions?.map(row => [row.method, suite.cases[row.caseIndex]?.location?.uri]))
      .toEqual([["live", "live.yaml"], ["replay", "replay.yaml"]]);
    expect(suite.cases.map(item => item.status)).toEqual(["passed", "skipped", "passed"]);
    expect(new Set(suite.cases.map(item => item.id)).size).toBe(3);
    expect(suite.waivedFindings).toBe(index + 1);
  }
  expect(mixed.rules).toEqual(historical.rules);
  expect(validateReport(mixed).valid).toBe(true);
});
