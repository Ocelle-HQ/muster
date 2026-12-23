import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { projectHeartbeatCheck, projectTools } from "../../src/cli/report/static.js";
import { redactEndpoints } from "../../src/cli/report/privacy.js";
import { mergeReports, renderSARIF, type Finding, type ReportV1, type Rule } from "../../src/core/report/index.js";
import { hasSARIFIdentity } from "../../src/core/report/projections/sarif.js";

function fixture(name: string): ReportV1 {
  return JSON.parse(readFileSync(new URL("../../fixtures/report/" + name + ".json", import.meta.url), "utf8"));
}
function run(report: ReportV1) {
  return JSON.parse(renderSARIF(report)).runs[0];
}
function memory() {
  const report = fixture("memory");
  const suite = report.suites[0]!;
  const binding = suite.binding!;
  delete binding.method;
  binding.executions = [{caseIndex:0,method:"replay"},{caseIndex:0,method:"static"}];
  const ids = ["staleness", "contradiction", "recall", "privacy", "unclassified"];
  report.rules = ids.map(name => ({id:"memory/"+name,layer:"memory",name,shortDescription:name,defaultLevel:"error"}));
  suite.cases[0]!.evidence.findings = report.rules.map((rule, index) => ({
    ruleId:rule.id,level:"error",message:rule.name,fingerprint:String(index).repeat(64),
  }));
  Object.assign(suite.cases[0]!.evidence.findings[0]!, {baselineState:"unchanged",
    suppression:{owner:"docs",reason:"reviewed",expires:"2030-01-02"}});
  return report;
}

describe("SARIF findings projection", () => {
  it("preserves passive findings in mixed Memory, including through repeated merge", () => {
    const report = memory();
    const merged = mergeReports([{filename:"memory.json",report},{filename:"check.json",report:fixture("check")}],"1");
    const again = mergeReports([{filename:"merged.json",report:merged}],"1");
    for (const envelope of [report,merged,again]) {
      const out = run(envelope);
      const results = out.results.filter((r: {ruleId:string}) => r.ruleId.startsWith("memory/"));
      expect(results.map((r: {ruleId:string}) => r.ruleId)).toEqual(["memory/staleness","memory/contradiction"]);
      expect(results[0]).toMatchObject({baselineState:"unchanged",partialFingerprints:{"musterFinding/v1":"0".repeat(64)},
        suppressions:[{kind:"external",justification:"reviewed",properties:{owner:"docs",expires:"2030-01-02"}}]});
      expect(results[0].suppressions[0]).not.toHaveProperty("status");
      expect(results[0]).not.toHaveProperty("locations");
      expect(out.invocations[0].toolExecutionNotifications.length).toBeGreaterThan(0);
      expect(out.results.every((r:{ruleId:string})=>out.tool.driver.rules.some((d:{id:string})=>r.ruleId===d.id))).toBe(true);
    }
    report.rules[0]!.layer = "tools";
    expect(run(report).results).toHaveLength(1);
  });

  it("retains catalog-backed Tools lint beside selection trials across merges", () => {
    const report = fixture("tools");
    const projected = projectTools([{id:"mixed",passed:false,
      lintReport:{toolsFilePath:"tools/TOOLS.md",ok:false,findings:[
        {kind:"missing-required-section",sectionName:"overview",citedRubric:"Tools lint"}]},
      selectionVerdicts:[{id:"selection-private",axis:"correct-selection",passed:false,passCount:0,
        runs:[{run:1,passed:false,selectedTool:"selection-private",durationMs:0}]}],
    }], uri=>({uri,uriBaseId:"projectRoot"}));
    report.rules = projected.rules;
    const suite = report.suites[0]!;
    suite.cases = projected.suites[0]!.cases;
    suite.binding!.method = "live";
    suite.binding!.executions = [{caseIndex:0,method:"live"}];
    delete suite.binding!.ruleRevisions;
    const lint = suite.cases[0]!.evidence.findings![0]!;
    lint.baselineState = "unchanged";
    report.rules.push({...report.rules[0]!,id:"tools/unclassified"});
    suite.cases[0]!.evidence.findings!.push({...lint,ruleId:"tools/unclassified",message:"selection-private"});
    const merged = mergeReports([{filename:"tools.json",report}],"1");
    for (const envelope of [report,merged]) {
      const out = run(envelope);
      expect(out.results).toHaveLength(1);
      expect(out.results[0]).toMatchObject({ruleId:"tools/missing-required-section",baselineState:"unchanged",
        partialFingerprints:{"musterFinding/v1":lint.fingerprint},
        locations:[{physicalLocation:{artifactLocation:{uri:"tools/TOOLS.md"}}}]});
      expect(out.invocations[0].toolExecutionNotifications[0].level).toBe("warning");
      expect(renderSARIF(envelope)).not.toContain("selection-private");
    }
  });

  it("represents actual lines, path segments, distinct duplicates, logical members and all levels", () => {
    function project(path:string, lines:number[]) {
      const report = fixture("heartbeat");
      const projection = projectHeartbeatCheck({path,ok:true,isEmpty:false,itemCount:lines.length,
        findings:lines.map(line=>({rule:"heartbeat/check",message:"Finding",severity:"advisory",
          citation:"rubric",location:{line}}))},{uri:path,uriBaseId:"projectRoot"});
      report.rules = projection.rules;
      report.suites = projection.suites.map(s=>({...s,counts:report.counts}));
      return report;
    }
    const original = project("dir/a %?#é.md",[2,3]);
    const moved = project("dir/a %?#é.md",[4,5]);
    const renamed = project("dir/new.md",[2,3]);
    const results = run(original).results;
    expect(results[0].locations[0].physicalLocation).toEqual({artifactLocation:{uri:"dir/a%20%25%3F%23%C3%A9.md"},region:{startLine:2}});
    expect(results[0].partialFingerprints).toEqual(run(moved).results[0].partialFingerprints);
    expect(results[0].partialFingerprints).not.toEqual(results[1].partialFingerprints);
    expect(results[0].partialFingerprints).not.toEqual(run(renamed).results[0].partialFingerprints);
    const finding = original.suites[0]!.cases[0]!.evidence.findings![0]!;
    for (const level of ["note","warning","error"] as const) {
      finding.level = level;
      finding.nativeSeverity = "advisory";
      finding.location = {logicalPath:"config.foo",uri:"dir/a.md"};
      expect(run(original).results[0]).toMatchObject({level,properties:{nativeSeverity:"advisory",caseId:"checklist"}});
      expect(run(original).results[0].locations[0]).toEqual({physicalLocation:{artifactLocation:{uri:"dir/a.md"}},
        logicalLocations:[{fullyQualifiedName:"config.foo"}]});
    }
    finding.location = {logicalPath:"config.foo",region:{startLine:7,startColumn:2}};
    expect(run(original).results[0].locations).toEqual([{logicalLocations:[{fullyQualifiedName:"config.foo"}]}]);
    for (const baselineState of ["new","unchanged","updated","absent"] as const) {
      finding.baselineState = baselineState;
      expect(run(original).results[0].baselineState).toBe(baselineState);
    }
  });

  it("distinguishes passive runs from excluded, unbound, mixed-index and operational outcomes", () => {
    expect(run(fixture("heartbeat")).results).toEqual([]);
    for (const name of ["behave","crosslayer","memory-utilization"]) {
      const out = run(fixture(name));
      expect(out.results).toEqual([]);
      expect(out.invocations[0].toolExecutionNotifications[0].level).toBe("warning");
    }
    const report = fixture("tools");
    const suite = report.suites[0]!;
    report.rules[0]!.id = "tools/unknown";
    suite.cases[0]!.evidence.findings = [{...suite.cases[0]!.evidence.findings![0]!,ruleId:"tools/unknown"}];
    suite.cases.push(structuredClone(suite.cases[0]!));
    delete suite.binding!.method;
    suite.binding!.executions = [{caseIndex:0,method:"static"},{caseIndex:1,method:"live"}];
    expect(run(report).results).toHaveLength(suite.cases[0]!.evidence.findings!.length);
    delete suite.binding;
    expect(run(report).results).toEqual([]);
    const cts = fixture("cts");
    const c = cts.suites[0]!.cases.find(item=>item.evidence.findings?.length)!;
    cts.rules.push({...cts.rules[0]!,id:"cts/expectation-mismatch"});
    c.evidence.findings!.push({...c.evidence.findings![0]!,ruleId:"cts/expectation-mismatch"});
    const output = run(cts);
    expect(output.results.length).toBeGreaterThan(0);
    expect(output.results.map((r:{ruleId:string})=>r.ruleId)).not.toContain("cts/expectation-mismatch");
    expect(output.invocations[0].toolExecutionNotifications).toBeDefined();
    for (const exit of [0,1,2] as const) {
      cts.exitCode = exit;
      expect(run(cts).invocations[0].executionSuccessful).toBe(exit !== 2);
    }
  });

  it("keeps suite lint alongside SOP trials and never borrows a merged manifest", () => {
    const report = fixture("sop");
    const suite = report.suites[0]!;
    const lint:Rule = {id:"sop/lint",name:"lint",shortDescription:"lint",layer:"sop",defaultLevel:"warning"};
    const finding:Finding = {ruleId:lint.id,level:"warning",fingerprint:"a".repeat(64),message:"lint"};
    report.rules = [lint];
    suite.findings = [finding];
    suite.cases = [{id:"graded",counts:report.counts,status:"passed",evidence:{layer:"sop",trials:[]}}];
    expect(run(report).results[0].locations[0].physicalLocation.artifactLocation.uri).toBe(report.location!.uri);
    expect(run(report).results[0].properties?.caseId).toBeUndefined();
    report.command = "report merge";
    expect(run(report).results[0].locations).toBeUndefined();
    expect(run(report).invocations[0].toolExecutionNotifications).toBeDefined();
  });

  it("authenticates exact canonical bytes and excludes private source metadata", () => {
    const report = fixture("check");
    const endpoint = {baseUrl:"https://projection.invalid/v1",credential:"synthetic-marker"};
    report.summary = endpoint.baseUrl;
    report.suites[0]!.cases[0]!.evidence.findings![0]!.message =
      redactEndpoints([endpoint])("review "+endpoint.credential+" on "+endpoint.baseUrl);
    const before = structuredClone(report);
    const bytes = renderSARIF(report);
    expect(bytes).toBe(renderSARIF(report));
    expect(report).toEqual(before);
    expect(bytes).not.toContain("projection.invalid");
    expect(bytes).not.toContain("synthetic-marker");
    expect(bytes).toContain("[redacted]");
    const matches = (value:string,identity=report)=>hasSARIFIdentity(Buffer.from(value),identity);
    expect(matches(bytes)).toBe(true);
    for(const changed of [bytes+" ",bytes.replace("[redacted]","edited"),"{}\n"]) expect(matches(changed)).toBe(false);
    expect(matches(bytes,{...report,command:"other"})).toBe(false);
    expect(matches(bytes,{...report,inputId:"other"})).toBe(false);
    expect(hasSARIFIdentity(Uint8Array.from([255]),report)).toBe(false);
  });
});
