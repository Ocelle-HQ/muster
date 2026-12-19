import { createHash } from "node:crypto";
import { copyFile, link, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { reportFixtureInputs } from "../../scripts/generate-report-fixtures.mjs";
import { runCli } from "../../src/cli/index.js";
import { mergeReports, renderSARIF, validateReport, type ReportV1 } from "../../src/core/report/index.js";

const fixtures = "fixtures/report";
const valid = ["check", "cts/fixtures/minimal/valid/Soul.md"];
const schemaBytes = await readFile(new URL("./fixtures/sarif-schema-2.1.0.json",import.meta.url));
const schema = JSON.parse(schemaBytes.toString("utf8"));
const uriText = (value:string) => !/[\s\\]/u.test(value) && !/%(?![a-f0-9]{2})/iu.test(value);
const Ajv: typeof import("ajv-draft-04").default = createRequire(import.meta.url)("ajv-draft-04");
const validate = new Ajv({strict:false, formats:{
  uri:(v:string)=>uriText(v) && URL.canParse(v),
  "uri-reference":(v:string)=>uriText(v) && URL.canParse(v,"https://example.invalid/"),
  "date-time":(v:string)=>/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/iu.test(v) && !Number.isNaN(Date.parse(v)),
}}).compile(schema);
let root:string;
beforeEach(async()=>{
  root = await mkdtemp(join(tmpdir(),"muster-sarif-"));
  for (const key of ["MUSTER_BASE_URL","MUSTER_ENDPOINT","MUSTER_API_KEY","OPENAI_API_KEY","MUSTER_A2A_ENDPOINT","MUSTER_A2A_TOKEN"]) vi.stubEnv(key,undefined);
  vi.stubGlobal("fetch",()=>{throw new Error("offline SARIF test");});
});
afterEach(async()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();await rm(root,{recursive:true,force:true});});

async function invoke(args:readonly string[]) {
  let stdout = "", stderr = "";
  const status = await runCli([...args],{out:text=>{stdout+=text;},err:text=>{stderr+=text;},
    clientFactory:()=>{throw new Error("Unexpected client");},skillsTriggerClientFactory:()=>{throw new Error("Unexpected client");}});
  return {stdout,stderr,status};
}

it("validates every regenerated golden against the offline OASIS draft-04 schema",async()=>{
  expect(createHash("sha256").update(schemaBytes).digest("hex")).toBe("c3b4bb2d6093897483348925aaa73af03b3e3f4bd4ca38cef26dcb4212a2682e");
  const entries = await readdir(fixtures,{recursive:true});
  const inputs = entries.filter(n=>n.endsWith(".json") && !["control/privacy-transcript.json","control/sop-time.json",
    "merged/control/bad-counts.json","merged/control/dangling-rule.json"].includes(n.replaceAll("\\","/")));
  expect(entries.filter(n=>n.endsWith(".sarif")).sort()).toEqual(inputs.map(n=>n.slice(0,-5)+".sarif").sort());
  for(const name of inputs) {
    const report:ReportV1 = JSON.parse(await readFile(join(fixtures,name),"utf8"));
    const bytes = await readFile(join(fixtures,name.slice(0,-5)+".sarif"),"utf8");
    expect(renderSARIF(report)).toBe(bytes);
    expect(validate(JSON.parse(bytes)),JSON.stringify(validate.errors)).toBe(true);
  }
  const bad = JSON.parse(await readFile(join(fixtures,"check.sarif"),"utf8"));
  bad.runs[0].results[0].locations = [{physicalLocation:{region:{startLine:0}}}];
  expect(validate(bad)).toBe(false);
});

// Behavioral-only fixtures are exercised as saved envelopes; these commands need no transport.
const staticInputs = reportFixtureInputs.filter(([name])=>!["behave","memory-utilization"].includes(name));
it.each(staticInputs)("preserves native streams/status for the offline %s input",async(_name,args)=>{
  const native = await invoke(args);
  const output = join(root,"report");
  expect(await invoke([...args,"--report",output,"--report-format","sarif,json"])).toEqual(native);
  const files = await readdir(output);
  const report:ReportV1 = JSON.parse(await readFile(join(output,files.find(n=>n.endsWith(".json"))!),"utf8"));
  const bytes = await readFile(join(output,files.find(n=>n.endsWith(".sarif"))!),"utf8");
  expect(bytes).toBe(renderSARIF(report));
  expect(validate(JSON.parse(bytes)),JSON.stringify(validate.errors)).toBe(true);
});

it("projects Cursor findings at their actual files and logical fields without fabricating a line",async()=>{
  const output = join(root,"cursor-report");
  const args = ["cursor-rules","check","examples/cursor-rules/rules","--json"];
  const native = await invoke(args);
  expect(native.status).toBe(1);
  expect(await invoke([...args,"--report",output,"--report-format","sarif"])).toEqual(native);
  const bytes = await readFile(join(output,(await readdir(output))[0]!),"utf8");
  const run = JSON.parse(bytes).runs[0];
  expect(run.results).toHaveLength(3);
  const glob = run.results.find((finding:{ruleId:string})=>finding.ruleId === "cursor-rules/globs");
  expect(glob.locations).toEqual([{physicalLocation:{artifactLocation:{uri:"examples/cursor-rules/rules/nested/bad-globs.mdc"}},
    logicalLocations:[{fullyQualifiedName:"globs"}]}]);
  expect(run.invocations[0].toolExecutionNotifications).toBeUndefined();
  expect(validate(JSON.parse(bytes)),JSON.stringify(validate.errors)).toBe(true);
});

it("retains a verified static rule-pack finding when optional execution rows are absent", async () => {
  const output = join(root, "pack");
  const input = "examples/rule-pack/AGENTS.md";
  const invocation = await invoke(["check", input, "--adapter", "markdown", "--rule-pack",
    "examples/rule-pack/rules.yaml", "--report", output, "--report-format", "json,sarif"]);
  expect(invocation.status).toBe(1);
  const files = await readdir(output);
  const read = async (suffix: string) => JSON.parse(await readFile(join(output, files.find(n => n.endsWith(suffix))!), "utf8"));
  const report: ReportV1 = await read(".json");
  const expected = (await read(".sarif")).runs[0].results;
  const finding = report.suites[0]!.cases[0]!.evidence.findings![0]!;
  expect(expected).toHaveLength(1);
  expect(expected[0]).toMatchObject({ruleId: "org.example/escalation",
    partialFingerprints: {"musterFinding/v1": finding.fingerprint}});
  expect(expected[0].locations[0].physicalLocation).toEqual({artifactLocation: {uri: input}});
  const suite = report.suites[0]!;
  const binding = suite.binding!;
  delete binding.method;
  delete binding.executions;
  expect(validateReport(report).valid).toBe(true);
  expect(JSON.parse(renderSARIF(report)).runs[0].results).toEqual(expected);
  const merge = () => mergeReports([{filename: "pack.json", report}], "1");
  const merged = JSON.parse(renderSARIF(merge())).runs[0];
  expect(merged.results).toHaveLength(1);
  expect(merged.results[0].partialFingerprints).toEqual(expected[0].partialFingerprints);
  delete suite.binding;
  expect(validateReport(report).valid).toBe(false);
  expect(merge).toThrow(/originating revision binding/);
});

it("preserves policy exits, recognizes SARIF aliases and protects the whole requested sibling set",async()=>{
  const args = ["check","examples/baseline-and-waivers/HEARTBEAT.md","--adapter","heartbeat"];
  const baseline = join(root,"baseline.json");
  expect((await invoke([...args,"--write-baseline",baseline])).status).toBe(0);
  const output = join(root,"report");
  const project = [...args,"--baseline",baseline,"--report",output,"--report-format","sarif"];
  expect((await invoke(project)).status).toBe(0);
  const target = join(output,(await readdir(output))[0]!);
  const report = JSON.parse(await readFile(target,"utf8"));
  expect(report.runs[0].results[0].baselineState).toBe("unchanged");
  expect((await invoke(project)).status).toBe(0);
  await rm(target);
  await link(baseline,target);
  const alias = await invoke(project);
  expect(alias.status).toBe(2);
  expect(await readFile(target)).toEqual(await readFile(baseline));
  await rm(target);
  await writeFile(target,"foreign data");
  expect((await invoke([...args,"--report",output,"--report-format","json,md,junit,sarif"])).status).toBe(1);
  expect(await readdir(output)).toEqual([target.slice(output.length+1)]);
  expect(await readFile(target,"utf8")).toBe("foreign data");
});

it("merges mixed input to stdout or create-only .sarif files, preserving native exit and exclusions",async()=>{
  const inputs = join(root,"inputs");
  await mkdir(inputs);
  for(const name of ["check","behave"]) await copyFile(join(fixtures,name+".json"),join(inputs,name+".json"));
  const args = ["report","merge",inputs,"--report-format","sarif"];
  const merged = await invoke(args);
  expect(merged.status).toBe(1);
  const run = JSON.parse(merged.stdout).runs[0];
  expect(run.results.length).toBeGreaterThan(0);
  expect(run.invocations[0].toolExecutionNotifications[0].level).toBe("warning");
  const side = join(root,"side");
  expect((await invoke([...args,"--report",side])).stdout).toBe("");
  expect(await readFile(join(side,(await readdir(side))[0]!),"utf8")).toBe(merged.stdout);
  expect((await invoke([...args,"--output","combined.sarif"])).status).toBe(1);
  expect((await invoke([...args,"--output","combined.sarif"])).status).toBe(2);
  expect((await invoke(args)).stdout).toBe(merged.stdout);
  for(const extra of [["--output","../../foreign.sarif"],["--output","bad.json"],["--output","a.sarif","--report",side]]) {
    expect((await invoke([...args,...extra])).status).toBe(2);
  }
});

it("retains native fatal exit and rejects duplicate format options",async()=>{
  vi.stubEnv("MUSTER_SOUL_ROOT", root);
  const output = join(root,"fatal");
  const fatal = await invoke(["check",join(root,"missing.md"),"--report",output,"--report-format","sarif"]);
  expect(fatal.status).toBe(2);
  const bytes = await readFile(join(output,(await readdir(output))[0]!),"utf8");
  expect(JSON.parse(bytes).runs[0].invocations[0].executionSuccessful).toBe(false);
  expect((await invoke([...valid,"--report",root,"--report-format","sarif,sarif"])).status).toBe(2);
});
