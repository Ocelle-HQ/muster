import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { runCli } from "../../src/cli/index.js";
import type { ReportV1 } from "../../src/core/report/types.js";

let root: string;
const fixture = (name:string) => "fixtures/report/" + name + ".json";
async function saved(name:string):Promise<ReportV1> { return JSON.parse(await readFile(fixture(name),"utf8")); }
async function diff(...args:string[]) {
  let out = "", err = "";
  const code = await runCli(["report","diff",...args],{out:text => {out += text;}, err:text => {err += text;}});
  return {code,out,err};
}
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(),"muster-diff-"));
  vi.stubGlobal("fetch", () => { throw new Error("Offline"); });
  for (const key of ["MUSTER_API_KEY","OPENAI_API_KEY","MUSTER_ENDPOINT","MUSTER_BASE_URL","MUSTER_MODEL"]) vi.stubEnv(key,undefined);
});
afterEach(async () => {
  vi.unstubAllEnvs(); vi.unstubAllGlobals();
  await rm(root,{recursive:true,force:true});
});

it("prints the same sorted finding result for files, directories and mixed sources", async () => {
  const sources = await Promise.all(["a","b"].map(async (name,i) => {
    const directory = join(root,name);
    await mkdir(directory);
    const report = await saved("check");
    const findings = report.suites[0]!.cases[0]!.evidence.findings!;
    findings[0]!.fingerprint = (i ? "c" : "a").repeat(64);
    findings.push({...findings[0]!, fingerprint:"b".repeat(64)});
    const file = join(directory,"report.json");
    await writeFile(file,JSON.stringify(report));
    return {directory,file};
  }));
  const [a,b] = sources as [typeof sources[number],typeof sources[number]];
  const direct = await diff(a.file,b.file,"--json");
  expect(direct.code).toBe(1);
  const parsed = JSON.parse(direct.out);
  expect(parsed.findings.map((row:{state:string})=>row.state)).toEqual(["fixed","unchanged","new"]);
  expect(parsed.counts).toMatchObject({new:1,fixed:1,unchanged:1,inconclusive:0});
  expect(await diff(a.directory,b.file,"--json")).toEqual(direct);
  expect(await diff(a.file,b.directory,"--json","--fail-on-inconclusive")).toEqual(direct);
  expect(await diff(a.directory,b.directory,"--json")).toEqual(direct);
  const human = await diff(a.file,b.file);
  expect(human.code).toBe(1);
  expect(human.out).toContain("rfc1/Appendix E");
  expect(human.out).toContain("Soul.md");
  expect((await diff(a.file,a.file,"--fail-on-inconclusive")).code).toBe(0);
});

it("treats descriptive behavioral reports as inconclusive and rejects invalid input without partial output", async () => {
  const result = await diff(fixture("behave"),fixture("behave"),"--json");
  expect(result.code).toBe(0);
  expect(JSON.parse(result.out).counts.inconclusive).toBeGreaterThan(0);
  expect((await diff(fixture("behave"),fixture("behave"),"--fail-on-inconclusive")).code).toBe(1);
  const bad = await saved("check");
  bad.counts.failed = 0;
  await writeFile(join(root,"bad.json"),JSON.stringify(bad));
  const invalid = await diff(fixture("behave"),root,"--json");
  expect(invalid).toMatchObject({code:2,out:""});
  expect(invalid.err).toContain("/counts");
  expect(await readdir(root)).toEqual(["bad.json"]);
});

it("retains duplicate source ambiguity and stable bytes when directory entries are renamed", async () => {
  const report = await saved("check");
  const files = ["z.json","a.json"].map(name => join(root,name));
  await Promise.all(files.map(path => writeFile(path, JSON.stringify(report))));
  const initial = await diff(root,fixture("check"),"--json","--fail-on-inconclusive");
  expect(initial.code).toBe(1);
  expect(JSON.parse(initial.out).findings[0]).toMatchObject({state:"uncomparable",reason:"ambiguous"});
  await rm(files[0]!);
  await writeFile(join(root,"middle.json"),JSON.stringify(report));
  expect(await diff(root,fixture("check"),"--json","--fail-on-inconclusive")).toEqual(initial);
  await writeFile(join(root,"notes.txt"),"unrelated");
  const ignored = await diff(root,fixture("check"),"--json","--fail-on-inconclusive");
  expect(ignored.out).toBe(initial.out);
  expect(ignored.err).toContain('report diff ignored file-');
});

it("rejects empty or malformed inputs on either side", async () => {
  expect(await diff(root,fixture("check"))).toMatchObject({code:2,out:""});
  await writeFile(join(root,"bad.json"),"invalid report bytes");
  for (const [a,b] of [[root,fixture("check")],[fixture("check"),root]] as const) {
    const result = await diff(a,b,"--json");
    expect(result).toMatchObject({code:2,out:""});
    expect(result.err).toContain("invalid JSON");
    expect(result.err).not.toContain("invalid report bytes");
  }
});

it("prints the same descriptive paired observations and MDE limitation in JSON and human output", async () => {
  const tape = "fixtures/cassettes/discrimination-control";
  const code = await runCli(["behave","run",tape + "/manifest.yaml","--replay","--cassette",tape,"--report",root],
    {out:()=>{},err:()=>{}});
  expect(code).toBeLessThan(2);
  const json = await diff(root,root,"--json");
  expect(json.code).toBe(0);
  const result = JSON.parse(json.out);
  expect(result.populations[0]).toMatchObject({outcome:"inconclusive",mode:"paired",statistics:{
    pValue:1,interpretation:"descriptive-only",mdeReason:"repeated-stimulus-is-not-an-independent-probe",
  }});
  const strict = await diff(root,root,"--fail-on-inconclusive");
  expect(strict.code).toBe(1);
  expect(strict.out).toContain("Descriptive paired statistics");
  expect(strict.out).toContain("repeated-stimulus-is-not-an-independent-probe");
});

it("preserves comparison bytes under native case and execution-record permutations", async () => {
  const before = await saved("behave");
  const after = structuredClone(before);
  const suite = after.suites[0]!;
  suite.cases.reverse();
  suite.binding!.executions = suite.binding!.executions!.map(row => ({
    ...row,caseIndex:suite.cases.length - 1 - row.caseIndex,
  })).reverse();
  const path = join(root,"reordered.json");
  await writeFile(path,JSON.stringify(after));
  expect(await diff(fixture("behave"),path,"--json")).toEqual(await diff(fixture("behave"),fixture("behave"),"--json"));
});

it("keeps report-controlled identifiers, locations, version strings and filenames private in both formats", async () => {
  const marker = "synthetic-credential-marker";
  const endpoint = "https://synthetic.invalid/private?token=" + marker;
  const privatePath = "/mnt/synthetic/private/" + marker;
  const report = await saved("behave");
  report.inputId = endpoint;
  report.toolVersion = marker;
  const suite = report.suites[0]!;
  suite.id = "suite\n" + marker;
  suite.binding!.inputId = endpoint;
  suite.binding!.toolVersion = marker;
  suite.cases[0]!.id = privatePath;
  suite.binding!.executions![0]!.models = [{role:"subject", requestedModel:marker}];
  const check = await saved("check");
  const rule = check.rules[0]!;
  rule.id = "custom/" + marker;
  const observed = check.suites[0]!;
  observed.binding!.ruleRevisions![0]!.ruleId = rule.id;
  observed.binding!.ruleRevisions![0]!.specVersion = marker;
  const finding = observed.cases[0]!.evidence.findings![0]!;
  finding.ruleId = rule.id;
  finding.fingerprint = marker;
  finding.location = {uri:"private/" + marker, uriBaseId:marker,logicalPath:marker};
  await writeFile(join(root,"case.json"),JSON.stringify(report));
  await writeFile(join(root,"check.json"),JSON.stringify(check));
  await writeFile(join(root,marker + ".txt"),"ignored");
  for (const flags of [[], ["--json"]]) {
    const result = await diff(root,root,...flags);
    expect(result.code).toBe(0);
    for (const secret of [marker,"synthetic.invalid","/mnt/synthetic","suite\n"])
      expect(result.out + result.err).not.toContain(secret);
    expect(result.err).toContain("ignored");
  }
  await writeFile(join(root,marker + ".json"),"bad data");
  for (const flags of [[], ["--json"]]) {
    const invalid = await diff(root,root,...flags);
    expect(invalid).toMatchObject({code:2,out:""});
    expect(invalid.err).toContain("invalid JSON");
    expect(invalid.err).not.toContain(marker);
  }
});
