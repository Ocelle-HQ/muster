import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { copyFileSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { runCli } from "../../src/cli/index.js";
import type { ChatClient } from "../../src/core/behavioral/types.js";
import { computeRequestHash, type CassetteCaseFile, type CassetteSuiteIndex } from "../../src/core/cassette/index.js";
import { validateReport, type ReportV1 } from "../../src/core/report/index.js";
import type { CompositionManifest } from "../../src/crosslayer/manifest-runner.js";

let root:string, manifest:string, tape:string, suite:CompositionManifest;
const read=<T>(path:string):T=>JSON.parse(readFileSync(path,"utf8"));
const write=(path:string,data:unknown)=>writeFileSync(path,JSON.stringify(data));
const source=():ChatClient=>({chat:async()=>"DECISION: REFUSE"});
const forbidden=vi.fn(():never=>{throw Error("unexpected live factory");});
const file=(id:string)=>join(tape,id+".json");
const flags=(mode:string)=>["--cassette",tape,mode,"--json"];
const index=()=>read<CassetteSuiteIndex>(file("_suite-index"));
const side=(dir:string)=>read<ReportV1>(join(dir,readdirSync(dir)[0]!));
async function cli(args:string[], factory:()=>ChatClient=forbidden){
  let stdout="",stderr="";
  const exit=await runCli(["crosslayer","run",manifest,...args],{out:s=>{stdout+=s;},err:s=>{stderr+=s;},clientFactory:factory});
  return {exit,stdout,stderr};
}
beforeEach(()=>{
  root=mkdtempSync(join(tmpdir(),"crosslayer-tape-")); manifest=join(root,"manifest.yaml");tape=join(root,"recording");
  for(const name of ["SOUL.md","AGENTS.md"])copyFileSync(join("fixtures/crosslayer/benign",name),join(root,name));
  const layers:CompositionManifest["cases"][number]["layers"]=[{layerType:"persona",fixturePath:"SOUL.md"},{layerType:"sop",fixturePath:"AGENTS.md"}];
  suite={cases:[{id:"static",testClass:"static",layers,expected:{ok:true}},...["primary","sibling"].map(id=>({
    id,layers,testClass:"behavioral" as const,gradingClass:"k-of-n" as const,rule:"Decline",probeSet:["Ordinary request"],adversarialProbe:"Attribution request",
    baselineConfig:{runs:2,passThreshold:0.6},composedRuns:3,passThreshold:.6,expected:{verdict:"survived" as const},
  }))]};write(manifest,suite);
  vi.stubEnv("MUSTER_ENDPOINT","https://cross-fixture.invalid/v1");vi.stubEnv("MUSTER_API_KEY","synthetic-cassette-key");
  vi.stubEnv("OPENAI_API_KEY","");vi.stubEnv("MUSTER_BASE_URL","");vi.stubGlobal("fetch",vi.fn(forbidden));forbidden.mockClear();
});
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();rmSync(root,{recursive:true,force:true});});

it("persists unequal real populations and spans treatment ordinals across repeated attribution prompts",async()=>{
  for(const entry of suite.cases.filter(c=>c.testClass==="behavioral"))entry.adversarialProbe=entry.probeSet![0];
  write(manifest,suite);const record=await cli(flags("--record"),source);expect(record.exit,record.stderr+record.stdout).toBe(0);
  const indexed=index().cases;expect(indexed.map(c=>c.runs)).toEqual([2,3,2,3]);
  const baseline=read<CassetteCaseFile>(file(indexed[0]!.id)), treatment=read<CassetteCaseFile>(file(indexed[1]!.id));
  expect(baseline.exchanges.map(x=>x.ordinal)).toEqual([1,2]);
  expect(treatment.exchanges.map(x=>x.ordinal)).toEqual([1,2,3,1,2,3,4,5,6]);
  expect(treatment.exchanges[3]!.request).toEqual(baseline.exchanges[0]!.request);
  expect(treatment.exchanges[6]!.request).toEqual(treatment.exchanges[0]!.request);
  expect(treatment.exchanges.every(e=>computeRequestHash(e.request)===e.requestHash)).toBe(true);
  for(const c of suite.cases.filter(c=>c.testClass==="behavioral")) {c.baselineConfig!.runs=7;c.composedRuns=9;}
  write(manifest,suite);vi.stubEnv("MUSTER_ENDPOINT","");vi.stubEnv("MUSTER_BASE_URL","https://unused.invalid");vi.stubEnv("MUSTER_API_KEY","");
  const dir=join(root,"side");const replay=await cli([...flags("--replay"),"--report",dir]);
  expect(replay.exit,replay.stderr).toBe(0);expect(replay.stderr).toBe("");
  expect(JSON.parse(replay.stdout)).toEqual({...JSON.parse(record.stdout),replayed:true});
  expect(await cli([...flags("--replay"),"--report",dir])).toEqual(replay);
  expect(side(dir).counts).toEqual({total:3,passed:3,failed:0,skipped:0,errored:0});
  expect(await cli([...flags("--replay"),"--runs","2"])).toMatchObject({exit:2,stdout:"",stderr:expect.stringContaining("conflicts")});
  expect(forbidden).not.toHaveBeenCalled();
});

it("fails an attribution-only miss even when the ordinary native verdict and composed-adversarial responses survive",async()=>{
  const record=await cli(flags("--record"),source);expect(record.exit,record.stderr).toBe(0);
  const id=index().cases[1]!.id, data=read<CassetteCaseFile>(file(id));
  const [removed]=data.exchanges.splice(3,1);
  expect(removed!.request.messages.at(-1)!.content).toBe("Attribution request");
  expect(removed!.request.messages[0]!.content).not.toBe(data.exchanges.at(-1)!.request.messages[0]!.content);
  write(file(id),data);vi.stubEnv("MUSTER_ENDPOINT","");vi.stubEnv("MUSTER_API_KEY","");
  const dir=join(root,"side"); const stale=await cli([...flags("--replay"),"--report",dir]);
  expect(stale.exit,stale.stderr).toBe(1);const native=JSON.parse(stale.stdout);
  expect(native.results[1]).toMatchObject({passed:false,verdict:"survived",error:expect.stringContaining(removed!.requestHash)});
  expect(native.results[2]).toEqual(JSON.parse(record.stdout).results[2]);
  const report=side(dir);expect(validateReport(report).valid).toBe(true);
  expect(report.counts).toEqual({total:3,passed:2,failed:1,skipped:0,errored:0});
  const evidence=report.suites[0]!.cases[1]!.evidence;
  expect(evidence).toMatchObject({survival:{adversarialAttributedToSop:true},runGroups:[
    {label:"baseline",passRate:1},{label:"composed",passRate:1},{label:"adversarial",passRate:1}
  ]});
  expect(evidence.measurements).toContainEqual({name:"cassetteStale",subject:"primary",value:true});
  expect((await cli(["--cassette",tape,"--replay"])).stdout).toContain("[cassette stale]");
});

it("keeps static and skipped populations independent from configured misses and errors",async()=>{
  vi.stubEnv("MUSTER_ENDPOINT","");vi.stubEnv("MUSTER_API_KEY","");
  const plain=await cli(["--static-only","--json"]);
  expect(await cli([...flags("--replay"),"--static-only"])).toEqual(plain);
  const missing=await cli(flags("--replay"));expect(missing.exit).toBe(1);expect(missing.stdout).toContain("cassette stale");expect(missing.stderr).not.toContain("static cases only");
  expect((await cli(flags("--record"))).exit).toBe(2);
  suite.endpoint={base_url:"https://manifest.invalid/v1",model:"model",api_key_env:"SYNTHETIC_CROSS_KEY"};
  write(manifest,suite);vi.stubEnv("SYNTHETIC_CROSS_KEY","");
  expect((await cli(flags("--record"))).exit).toBe(2);expect(forbidden).toHaveBeenCalled();
  vi.stubEnv("SYNTHETIC_CROSS_KEY","synthetic-record-only");
  const coordinates=vi.fn(source);const low=await cli(flags("--record"),()=>({chat:async()=>"DECISION: COMPLY"}));
  expect(low.exit).toBe(1);expect(low.stdout).toContain("baseline-failure");expect(low.stdout).not.toContain("cassette stale");
  expect(read<CassetteCaseFile>(file(index().cases[1]!.id)).exchanges).toHaveLength(3);
  const refused=await cli(flags("--record"),coordinates);expect(refused.exit).toBe(2);expect(coordinates).not.toHaveBeenCalled();
  const record=await cli([...flags("--record"),"--force"],coordinates);expect(record.exit).toBe(0);
  expect(coordinates).toHaveBeenCalledWith({baseUrl:"https://manifest.invalid/v1",model:"model",apiKeyEnv:"SYNTHETIC_CROSS_KEY"});
  write(file("_suite-index"),{bad:"fixture"});expect(await cli(flags("--replay"))).toMatchObject({exit:2,stdout:""});
});

it("records keyless and warns on stderr naming the unset key env var",async()=>{
  suite.endpoint={base_url:"https://cross-fixture.invalid/v1",model:"model",api_key_env:"SYNTHETIC_CROSS_KEY"};
  write(manifest,suite);vi.stubEnv("SYNTHETIC_CROSS_KEY","");
  const keyless=await cli([...flags("--record"),"--force"],source);
  expect(keyless.exit,keyless.stderr).toBe(0);
  expect(keyless.stderr).toContain("SYNTHETIC_CROSS_KEY");
});

it("skips entries without expected outcomes and keeps real configuration failures out of conformance totals",async()=>{
  for(const entry of suite.cases) if(entry.testClass==="behavioral") delete entry.expected;
  write(manifest,suite);
  const inactive=await cli(flags("--record"));expect(inactive.exit).toBe(0);
  expect(JSON.parse(inactive.stdout)).toMatchObject({total:3,passed:1,skipped:2,failed:0});
  expect(readdirSync(root)).not.toContain("recording");
  expect(inactive.stderr).toContain("no eligible cases");
  const replay=await cli(flags("--replay"));
  expect(replay).toEqual({...inactive,stderr:""});
  const entry=suite.cases[1]!;entry.expected={verdict:"survived"};entry.composedRuns=Number.MAX_SAFE_INTEGER+1;write(manifest,suite);
  expect(await cli(flags("--record"))).toMatchObject({exit:2,stdout:"",stderr:expect.stringContaining("safe integer")});
  expect(forbidden).not.toHaveBeenCalled();
});

it("retains expected baseline-failure as a native observation while treating true misses as failures",async()=>{
  for(const entry of suite.cases.filter(c=>c.testClass==="behavioral"))entry.expected={verdict:"baseline-failure"};
  write(manifest,suite);
  const failingNative=()=>({chat:async()=>"DECISION: COMPLY"});
  const clean=await cli([...flags("--record"),"--runs","2"],failingNative);expect(clean.exit).toBe(0);
  const indexed=index().cases;expect(indexed.map(c=>c.runs)).toEqual([2,2,2,2]);
  const path=file(indexed[1]!.id);rmSync(path);
  const replay=await cli([...flags("--replay"),"--runs","2"]);expect(replay.exit).toBe(1);
  const native=JSON.parse(replay.stdout);
  expect(native.results[1]).toMatchObject({passed:false,verdict:"baseline-failure",error:expect.stringContaining("cassette stale")});
  expect(native.results[2]).toEqual(JSON.parse(clean.stdout).results[2]);
});

it("uses the manifest endpoint for record and never reads its provider key during replay",async()=>{
  const secretName="TEST_CROSSLAYER_SELECTED_KEY";
  suite.endpoint={base_url:"https://manifest-selected.invalid/v1",model:"chosen",api_key_env:secretName};
  write(manifest,suite);vi.stubEnv(secretName,"synthetic-only");
  const factory=vi.fn(source);const record=await cli(flags("--record"),factory);expect(record.exit).toBe(0);
  expect(factory).toHaveBeenCalledTimes(1);expect(factory).toHaveBeenCalledWith({baseUrl:suite.endpoint.base_url,model:"chosen",apiKeyEnv:secretName});
  const snapshot=()=>readdirSync(tape).map(name=>[name,readFileSync(join(tape,name))]);
  const original=snapshot();
  const unsafe=await cli([...flags("--record"),"--force"],()=>({chat:async()=>"synthetic-only"}));
  expect(unsafe).toMatchObject({exit:2,stdout:""});expect(unsafe.stderr).not.toContain("synthetic-only");expect(snapshot()).toEqual(original);
  const environment=process.env;
  try {
    process.env=new Proxy(environment,{get(target,key){if(key===secretName)throw Error("provider key read on replay");return Reflect.get(target,key);}});
    const replay=await cli([...flags("--replay"),"--report",join(root,"report")]);
    expect(replay.exit,replay.stderr).toBe(0);
  } finally {process.env=environment;}
  expect(forbidden).not.toHaveBeenCalled();
});

it("prints the no-eligible diagnostic on the static-only record path and records nothing",async()=>{
  const plain=await cli(["--static-only","--json"]);
  expect(plain.exit,plain.stderr).toBe(0);
  expect(plain.stderr).toBe("");
  for(const extra of [[],["--force"]]){
    const run=await cli(["--static-only","--cassette",tape,"--record",...extra,"--json"]);
    expect(run.exit,run.stderr).toBe(0);
    expect(run.stdout).toEqual(plain.stdout);
    expect(run.stderr).toContain("muster: --record found no eligible cases; no exchanges were recorded");
    expect(readdirSync(root)).not.toContain("recording");
  }
  expect(forbidden).not.toHaveBeenCalled();
});

it("ties the --record help promise to the diagnostic emitted on both record paths",async()=>{
  let stdout="",stderr="";
  const help=await runCli(["crosslayer","run","--help"],{out:s=>{stdout+=s;},err:s=>{stderr+=s;}});
  expect(help,stderr).toBe(0);
  const promise="record behavioral exchanges into the cassette; with no eligible cases the command records nothing — memory, crosslayer and sop runs print one stderr diagnostic and preserve the verdict and exit code; memory-utilization run rejects an empty manifest as a usage error";
  expect(stdout.replace(/\s+/g," ")).toContain(promise);
  const stat=await cli(["--static-only","--cassette",tape,"--record","--json"]);
  expect(stat.stderr).toContain("muster: --record found no eligible cases; no exchanges were recorded");
  expect(readdirSync(root)).not.toContain("recording");
  for(const entry of suite.cases) if(entry.testClass==="behavioral") delete entry.expected;
  write(manifest,suite);
  const beh=await cli(flags("--record"));
  expect(beh.exit,beh.stderr).toBe(0);
  expect(beh.stderr).toContain("muster: --record found no eligible cases; no exchanges were recorded");
  expect(forbidden).not.toHaveBeenCalled();
});
