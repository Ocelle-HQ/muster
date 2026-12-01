import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { Ajv } from "ajv";
import { describe, expect, it } from "vitest";
import { countOutcomes, loadReportSchema, validateReport, type ReportV1 } from "../../src/core/report/index.js";

const digest = "a".repeat(64);
const fixtureRoot = new URL("../../fixtures/report/", import.meta.url);

function readReport(name: string): ReportV1 {
  return JSON.parse(readFileSync(new URL(name + ".json", fixtureRoot), "utf8")) as ReportV1;
}

function example(): ReportV1 {
  const report = readReport("merged/control/k-of-n");
  const suite = report.suites[0]!;
  const live = suite.cases[0]!;
  suite.cases.push(
    {...structuredClone(live), status:"skipped", reason:"No compatible endpoint selected", counts:countOutcomes(["skipped"])},
    structuredClone(live),
  );
  suite.counts = countOutcomes(["passed", "skipped", "passed"]);
  report.counts = {...suite.counts};
  report.toolName = "@ocelle/muster";
  report.waivedFindings = 0;
  suite.waivedFindings = 0;
  suite.binding = {
    inputId:"fixture:case", toolName:"@ocelle/muster", toolVersion:"0.0.0",
    artifacts:[
      {role:"fixture", id:"fixtures/suite.md", sha256:digest},
      {role:"fixture", id:"fixtures/suite.md", sha256:"b".repeat(64)},
      {role:"manifest", id:"project:suite.yaml", sha256:digest},
    ],
    executions:[
      {caseIndex:0, method:"live", models:[
        {role:"judge", requestedModel:"offline-judge"},
        {role:"subject", requestedModel:"offline-model", sampling:{temperature:0, topP:1, seed:0}},
      ]},
      {caseIndex:2, method:"replay", cassetteSha256:digest},
    ],
    ruleRevisions:[{ruleId:report.rules[0]!.id, specVersion:"1.0", rubricSha256:digest}],
  };
  return report;
}

const matchesStructure = new Ajv().compile(loadReportSchema());

function expectRejected(report: unknown, stage: "structure" | "semantics", path: string) {
  expect(matchesStructure(report)).toBe(stage === "semantics");
  const result = validateReport(report);
  expect(result.valid).toBe(false);
  expect(result.issues).toEqual(expect.arrayContaining([expect.objectContaining({stage, path})]));
  expect(result.issues.every(issue => issue.stage === stage)).toBe(true);
}

describe("additive report v1 binding contract", () => {
  it("accepts case-index bindings for repeated IDs and a skipped case between observations", () => {
    const report = example();
    expect(report.suites[0]!.cases.map(item => item.id)).toEqual(["c1", "c1", "c1"]);
    expect(matchesStructure(report)).toBe(true);
    expect(validateReport(report)).toEqual({valid:true, issues:[]});
  });

  it.each(["claude-subagent", "cursor-rules"] as const)("accepts common static evidence for %s", layer => {
    const report = example();
    const suite = report.suites[0]!;
    suite.cases[0]!.evidence = {layer, measurements:[{name:"checked", value:true}]};
    report.rules[0]!.layer = layer;
    expect(validateReport(report)).toEqual({valid:true, issues:[]});
  });

  it("validates the immutable prior-main bytes and historical fixture population", () => {
    const prior = readFileSync(new URL("./fixtures/report-v1-prior-main.json", import.meta.url));
    expect(createHash("sha256").update(prior).digest("hex")).toBe("1159e220d09275b659141ac5a999bd39fd4da57f3dd1ca1e9fcb7b078e0ec315");
    expect(validateReport(JSON.parse(prior.toString("utf8")))).toEqual({valid:true, issues:[]});
    const names = [
      "a2a", "behave", "check", "crosslayer", "cts", "heartbeat", "memory", "memory-utilization", "skills",
      "skprofile", "sop", "tools", "merged/stack", "merged/control/k-of-n", "merged/control/errored-case",
    ];
    for (const name of names) expect(validateReport(readReport(name)), name).toEqual({valid:true, issues:[]});
    for (const name of ["bad-counts", "dangling-rule"]) {
      const report = readReport("merged/control/" + name);
      expect(matchesStructure(report), name).toBe(true);
      const result = validateReport(report);
      expect(result.valid, name).toBe(false);
      expect(result.issues.length, name).toBeGreaterThan(0);
      expect(result.issues.every(issue => issue.stage === "semantics"), name).toBe(true);
    }
  });

  it("rejects indices outside their containing suite and duplicate or unordered pairs", () => {
    const binding = (report: ReportV1) => report.suites[0]!.binding!;
    for (const [index, path] of [[-1,"caseIndex"], [0.25,"caseIndex"], [3,"caseIndex"]] as const) {
      const report = example();
      binding(report).executions![0]!.caseIndex = index;
      expectRejected(report, index < 0 || !Number.isInteger(index) ? "structure" : "semantics",
        "/suites/0/binding/executions/0/" + path);
    }
    const duplicate = example();
    const rows = binding(duplicate).executions!;
    rows.splice(1,0,structuredClone(rows[0]!));
    expectRejected(duplicate,"semantics","/suites/0/binding/executions/1");
    const unordered = example();
    binding(unordered).executions!.reverse();
    expectRejected(unordered,"semantics","/suites/0/binding/executions/1");
  });

  it("orders numeric indices before code-unit method names", () => {
    const report = example();
    const suite = report.suites[0]!;
    while (suite.cases.length < 11) suite.cases.push(structuredClone(suite.cases[0]!));
    suite.counts = countOutcomes(suite.cases.map(item => item.status));
    report.counts = {...suite.counts};
    const rows = [{caseIndex:2, method:"live"}, {caseIndex:2, method:"replay"}, {caseIndex:10, method:"static"}] as const;
    suite.binding!.executions = [...rows];
    expect(validateReport(report).valid).toBe(true);
    suite.binding!.executions = [rows[1], rows[0], rows[2]];
    expectRejected(report,"semantics","/suites/0/binding/executions/1");
  });

  it("checks artifacts and catalog rule revisions independently", () => {
    const report = example();
    const binding = report.suites[0]!.binding!;
    binding.artifacts.unshift({...binding.artifacts[0]!});
    expectRejected(report,"semantics","/suites/0/binding/artifacts/1");
    binding.artifacts.shift();
    binding.artifacts.reverse();
    expectRejected(report,"semantics","/suites/0/binding/artifacts/1");
    binding.artifacts.reverse();
    binding.ruleRevisions![0]!.ruleId = "unknown";
    expectRejected(report,"semantics","/suites/0/binding/ruleRevisions/0/ruleId");
    binding.ruleRevisions![0]!.ruleId = report.rules[0]!.id;
    binding.ruleRevisions!.push({...binding.ruleRevisions![0]!});
    expectRejected(report,"semantics","/suites/0/binding/ruleRevisions/1/ruleId");
  });

  it("rejects malformed or nonportable artifact identities and content digests", () => {
    const report = example();
    const artifact = report.suites[0]!.binding!.artifacts[0]!;
    for (const id of ["/some/file", "D:\\some\\file", "file:///some/file", "https://example.invalid/some/file"]) {
      artifact.id = id;
      expectRejected(report,"semantics","/suites/0/binding/artifacts/0/id");
    }
    artifact.id = "fixtures/suite.md";
    artifact.sha256 = "A".repeat(64);
    expectRejected(report,"structure","/suites/0/binding/artifacts/0/sha256");
  });

  it("requires a real revision value and rejects unrecognized keys", () => {
    const report = example();
    const revision = report.suites[0]!.binding!.ruleRevisions![0]!;
    delete revision.rubricSha256;
    delete revision.specVersion;
    expectRejected(report,"structure","/suites/0/binding/ruleRevisions/0");
    Object.assign(revision,{schemaSha256:digest, unexpected:true});
    expectRejected(report,"structure","/suites/0/binding/ruleRevisions/0");
  });

  it("checks method-specific tape facts and homogeneous row claims", () => {
    const report = example();
    const binding = report.suites[0]!.binding!;
    binding.executions![0]!.cassetteSha256 = digest;
    expectRejected(report,"structure","/suites/0/binding/executions/0");
    delete binding.executions![0]!.cassetteSha256;
    binding.method = "live";
    expectRejected(report,"semantics","/suites/0/binding/executions/1/method");
  });

  it("forbids model and sampling observations on static executions", () => {
    const report = example();
    const [row, replay] = report.suites[0]!.binding!.executions!;
    const models = row!.models!;
    row!.method = "static";
    expectRejected(report, "structure", "/suites/0/binding/executions/0");
    row!.models = [];
    expectRejected(report, "structure", "/suites/0/binding/executions/0");
    delete row!.models;
    replay!.models = models;
    expect(matchesStructure(report)).toBe(true);
    expect(validateReport(report).valid).toBe(true);
  });

  it("checks model roles, ordering, useful fields and finite/safe numeric sampling", () => {
    const report = example();
    const models = report.suites[0]!.binding!.executions![0]!.models!;
    models.push({role:"subject", requestedModel:"offline-model", sampling:{temperature:1}});
    expect(validateReport(report).valid).toBe(true);
    models.push({...models[2]!});
    expectRejected(report,"semantics","/suites/0/binding/executions/0/models/3");
    models.pop();
    models.reverse();
    expectRejected(report,"semantics","/suites/0/binding/executions/0/models/1");
    models.reverse();
    models[1]!.sampling!.seed = Number.MAX_SAFE_INTEGER + 1;
    expectRejected(report,"structure","/suites/0/binding/executions/0/models/1/sampling/seed");
    models[1]!.sampling!.seed = 0;
    models[1]!.sampling!.temperature = Number.POSITIVE_INFINITY;
    expectRejected(report,"structure","/suites/0/binding/executions/0/models/1/sampling/temperature");
    models[1]!.sampling!.temperature = 0;
    Object.assign(models[1]!, {role:"observer"});
    expectRejected(report,"structure","/suites/0/binding/executions/0/models/1/role");
    Object.assign(models[1]!, {role:"subject"});
    models[1] = {role:"subject"};
    expectRejected(report,"structure","/suites/0/binding/executions/0/models/1");
  });

  it("accepts waivers and reserved finding states without changing case counts", () => {
    const report = example();
    const suite = report.suites[0]!;
    suite.findings = [{ruleId:report.rules[0]!.id, fingerprint:"stable", level:"warning", message:"Observed",
      baselineState:"unchanged", suppression:{owner:"team", reason:"Approved exception", expires:"2028-02-29"}}];
    suite.waivedFindings = 1;
    report.waivedFindings = 1;
    expect(validateReport(report).valid).toBe(true);
    suite.findings[0]!.suppression!.expires = "2027-02-29";
    expectRejected(report,"semantics","/suites/0/findings/0/suppression/expires");
    suite.findings[0]!.suppression!.expires = "2028-02-29";
    report.waivedFindings = 3;
    expectRejected(report,"semantics","/waivedFindings");
    delete suite.waivedFindings;
    expectRejected(report,"semantics","/waivedFindings");
    delete report.waivedFindings;
    expect(validateReport(report).valid).toBe(true);
  });

  it("allows case reason only for skipped and errored cases", () => {
    const report = example();
    const suite = report.suites[0]!;
    suite.cases[0]!.reason = "reason";
    expectRejected(report,"structure","/suites/0/cases/0");
    suite.cases[0]!.status = "errored";
    suite.cases[0]!.counts = countOutcomes(["errored"]);
    suite.counts = countOutcomes(["errored","skipped","passed"]);
    report.counts = {...suite.counts};
    expect(validateReport(report).valid).toBe(true);
  });
});

it("rejects a pack revision and case that borrow a native RFC catalog rule", () => {
  const ordinary = readReport("check");
  expect(validateReport(ordinary)).toEqual({ valid: true, issues: [] });
  const report = structuredClone(ordinary);
  const suite = report.suites[0]!;
  const item = suite.cases[0]!;
  const ruleId = item.evidence.findings![0]!.ruleId;
  expect(report.rules.find(rule => rule.id === ruleId)?.layer).toBe("rfc1");

  item.evidence = { ...item.evidence, layer: "rule-pack" };
  suite.binding!.artifacts.push({ role: "rule-pack", id: "rules/local.yaml", sha256: digest });
  suite.binding!.ruleRevisions = [{ ruleId, rulePackSha256: digest }];

  expectRejected(report, "semantics", "/suites/0/cases/0/evidence/findings/0/ruleId");
  expectRejected(report, "semantics", "/suites/0/binding/ruleRevisions/0/ruleId");
});
