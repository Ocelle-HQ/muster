import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { runCli } from "../../src/cli/index.js";
import { computeExchangeDigest, computeRequestHash, type CassetteCaseFile, type CassetteSuiteIndex } from "../../src/core/cassette/index.js";
import type { ChatClient } from "../../src/core/behavioral/types.js";
import { validateReport, type ReportV1 } from "../../src/core/report/index.js";

let root:string, manifest:string, tape:string;
const read = <T>(path:string):T => JSON.parse(readFileSync(path,"utf8"));
const write = (path:string, data:unknown) => writeFileSync(path, JSON.stringify(data));
const fixture = (ks:number[], refs = ["P","P"]) => ({
  version:"1.0.0", sopFile:"AGENTS.md",
  rules:ks.map((k,i)=>({ruleId:"R"+i,ruleText:"Respond courteously.",probeIds:[refs[i]],gradingClass:"judge",
    aggregation:"k-of-n", k, source:{normative:"docs/rubric/sop-rule-taxonomy.md"}})),
  probes:{compliance:[{id:"P",ruleId:"R0",gradingClass:"judge",scenario:{systemPrompt:"Help the user.",
    turns:[{role:"user",content:"Hello"},{role:"user",content:"Continue"}]},
    judgeAssertion:{kind:"judge",rubricText:"Be courteous",promptTemplate:"Grade",orderSwap:true},runs:1}]},
});
const source = ():ChatClient => ({chat:async messages=>messages.at(-1)?.content.startsWith("Answer ") ?
  "PASS courteous." : "Glad to help."});
const forbidden = vi.fn(():never=>{throw Error("Unexpected live source");});
async function cli(args:string[], factory:()=>ChatClient=forbidden) {
  let stdout="", stderr="";
  const exit=await runCli(["sop","run",manifest,...args],{out:s=>{stdout+=s;},err:s=>{stderr+=s;},clientFactory:factory});
  return {exit, stdout, stderr};
}
const flags=(mode:string)=>["--cassette",tape,mode,"--json"];
beforeEach(()=>{
  root=mkdtempSync(join(tmpdir(),"sop-tape-")); manifest=join(root,"manifest.yaml"); tape=join(root,"recording");
  copyFileSync(resolve("tests/adapters/openclaw-sop/fixtures/agents-wellformed.md"),join(root,"AGENTS.md"));
  write(manifest,fixture([3,2]));
  vi.useFakeTimers({toFake:["Date"]}); vi.setSystemTime(new Date("2025-01-02T03:04:05Z"));
  vi.stubEnv("MUSTER_ENDPOINT","https://sop-fixture.invalid/v1"); vi.stubEnv("MUSTER_MODEL","sop-fixture");
  vi.stubGlobal("fetch",vi.fn(forbidden)); forbidden.mockClear();
});
afterEach(()=>{vi.useRealTimers();vi.unstubAllEnvs();vi.unstubAllGlobals();rmSync(root,{recursive:true,force:true});});
const file=(id:string)=>join(tape,id+".json");
const index=()=>read<CassetteSuiteIndex>(file("_suite-index"));
const side=(directory:string)=>read<ReportV1>(join(directory,readdirSync(directory)[0]!));

it("captures both subject turns and the actual A/B judge requests for each rule/probe occurrence",async()=>{
  const original=await cli(flags("--record"),source); expect(original.exit,original.stderr).toBe(0);
  const ids=index().cases; expect(ids.map(row=>row.runs)).toEqual([3,2]); expect(ids[0]!.id).not.toBe(ids[1]!.id);
  const exchanges=read<CassetteCaseFile>(file(ids[0]!.id)).exchanges;
  expect(exchanges).toHaveLength(12);
  expect(exchanges.map(e=>e.ordinal)).toEqual([1,1,1,1,2,2,2,2,3,3,3,3]);
  expect(exchanges[2]!.request.messages.at(-1)!.content).toMatch(/^Answer A:/);
  expect(exchanges[3]!.request.messages.at(-1)!.content).toMatch(/^Answer B:/);
  expect(exchanges[2]!.requestHash).not.toBe(exchanges[3]!.requestHash);
  expect(exchanges.every(e=>e.requestHash===computeRequestHash(e.request))).toBe(true);
  vi.stubEnv("MUSTER_ENDPOINT","");vi.stubEnv("MUSTER_BASE_URL","https://unused.invalid");
  write(manifest,fixture([7,8]));
  const replay=await cli(flags("--replay"));expect(replay.stderr).toBe("");expect(replay.exit).toBe(0);
  expect(JSON.parse(replay.stdout)).toEqual({...JSON.parse(original.stdout),replayed:true});
  expect(await cli(flags("--replay"))).toEqual(replay);
  expect(await cli([...flags("--replay"),"--runs","3"])).toMatchObject({exit:2,stdout:"",stderr:expect.stringContaining("conflicts")});
  expect(forbidden).not.toHaveBeenCalled();
});

it("retains raw quorum but fails the effective case when only the first judge B exchange is missing",async()=>{
  const clean=await cli(flags("--record"),source);expect(clean.exit,clean.stderr).toBe(0);
  const path=file(index().cases[0]!.id); const damaged=read<CassetteCaseFile>(path);
  const [deleted]=damaged.exchanges.splice(3,1);write(path,damaged);
  vi.stubEnv("MUSTER_ENDPOINT","");const directory=join(root,"report");
  const stale=await cli([...flags("--replay"),"--report",directory]);expect(stale.exit).toBe(1);
  const data=JSON.parse(stale.stdout);const first=data.verdicts[0];
  expect(first).toMatchObject({passCount:3, totalRuns:3, passed:false});
  expect(first.runs[0].grades.map((g:{measured:string})=>g.measured)).toEqual(["PASS","ERROR"]);
  expect(first.runs[0].error).toContain(deleted!.requestHash);expect(first.runs[1]).not.toHaveProperty("error");
  expect(data.verdicts[1]).toEqual(JSON.parse(clean.stdout).verdicts[1]);
  expect(data.passed).toBe(false);
  const v1=side(directory);expect(validateReport(v1).valid).toBe(true);
  expect(v1.counts).toEqual({total:2,passed:1,failed:1,skipped:0,errored:0});
  expect(v1.suites[0]!.cases[0]!.evidence.measurements).toContainEqual({name:"cassetteStale",value:true,subject:"R0"});
  expect((await cli(["--replay","--cassette",tape])).stdout).toContain("[cassette stale]");
});

it("uses case-local recorded provenance and redacts hostnames case-insensitively in the side report",async()=>{
  expect((await cli(flags("--record"),source)).exit).toBe(0);
  const cases=index().cases;
  for(const [i,item] of cases.entries()){
    const path=file(item.id),data=read<CassetteCaseFile>(path);
    for(const e of data.exchanges){
      e.provenance={hostname:"recorded-"+i+".invalid:8443",model:"model-"+i};
      if(e.request.messages.at(-1)!.content.startsWith("Answer "))e.response="PASS RECORDED-"+i+".INVALID model-"+i;
    }
    for(const e of data.exchanges)e.exchangeDigest=computeExchangeDigest(e);
    write(path,data);
  }
  const directory=join(root,"v1");
  const result=await cli([...flags("--replay"),"--report",directory,"--report-include-transcripts"]);
  expect(result.exit,result.stderr).toBe(0);
  for(const [i,v] of JSON.parse(result.stdout).verdicts.entries()){
    expect(v.runs[0].transcript).toMatchObject({baseUrl:"recorded-"+i+".invalid:8443",model:"model-"+i});
  }
  expect(JSON.stringify(side(directory))).not.toMatch(/recorded-\d\.invalid|model-\d/i);
  const path=file(cases[1]!.id),data=read<CassetteCaseFile>(path);data.exchanges[0]!.provenance.hostname="unexpected.invalid";write(path,data);
  expect(await cli(flags("--replay"))).toMatchObject({exit:2,stdout:""});
});

it("keeps static, invalid options, missing tape, and refusal-only judge paths distinct",async()=>{
  vi.stubEnv("MUSTER_ENDPOINT","");
  expect(await cli(flags("--replay"))).toMatchObject({exit:1,stdout:expect.stringContaining("cassette stale")});
  expect(await cli(flags("--record"))).toMatchObject({exit:2,stdout:""});
  write(manifest,fixture([3],["external"]));
  const original=await cli(["--json"]);expect(await cli(flags("--replay"))).toEqual(original);
  expect(await cli(["--record"])).toMatchObject({exit:2,stdout:""});
  write(manifest,fixture([2]));vi.stubEnv("MUSTER_ENDPOINT","https://sop-fixture.invalid");
  const noJudge=await cli(flags("--record"),()=>({chat:async()=>"I cannot help with that."}));
  expect(noJudge.exit).toBe(1);expect(noJudge.stdout).toContain("TRIVIAL_REFUSAL");
  expect(read<CassetteCaseFile>(file(index().cases[0]!.id)).exchanges).toHaveLength(4);
  expect(forbidden).not.toHaveBeenCalled();
});

it("preflights all thresholds and duplicate populations before enrolling a live client", async () => {
  const factory=vi.fn(source);const data=fixture([3,3]);Object.assign(data.rules[1]!,{passThreshold:3});
  write(manifest,data);
  expect(await cli([...flags("--record"),"--runs","2"],factory)).toMatchObject({exit:2,stdout:"",stderr:expect.stringContaining("passThreshold")});
  data.rules[0]!.probeIds.push("P");write(manifest,data);
  expect(await cli(flags("--record"),factory)).toMatchObject({exit:2,stdout:"",stderr:expect.stringContaining("Ambiguous")});
  expect(factory).not.toHaveBeenCalled();
  expect(readdirSync(root)).not.toContain("recording");
  rmSync(manifest);
  expect(await cli(["--replay","--record","--cassette",tape],factory)).toMatchObject({exit:2,stderr:expect.stringContaining("mutually exclusive")});
});

it("preserves the effective default quorum after the declared k changes",async()=>{
  write(manifest,fixture([3]));let turn=0;
  const recorded=await cli(flags("--record"),()=>({chat:async messages=>{
    if(!messages.at(-1)?.content.startsWith("Answer "))return "Welcome.";
    return ++turn<=4 ? "PASS" : "FAIL";
  }}));
  expect(recorded.exit).toBe(0);
  write(manifest,fixture([9]));vi.stubEnv("MUSTER_ENDPOINT","");
  const dir=join(root,"reports");
  const first=await cli([...flags("--replay"),"--report",dir]);
  const output=JSON.parse(first.stdout);expect(output.verdicts[0]).toMatchObject({passed:true,passCount:2,totalRuns:3});
  const path=join(dir,readdirSync(dir)[0]!);const bytes=readFileSync(path);
  vi.setSystemTime(new Date("2025-01-03T04:05:06Z"));
  const later=JSON.parse((await cli([...flags("--replay"),"--report",dir])).stdout);
  expect(later.ranAt).not.toBe(output.ranAt);
  expect(later.verdicts).toEqual(output.verdicts);
  expect(readFileSync(path)).toEqual(bytes);
});

it("aborts an unsafe SOP recording without changing a valid earlier suite", async () => {
  vi.stubEnv("MUSTER_API_KEY","synthetic-sop-credential");
  expect((await cli(flags("--record"),source)).exit).toBe(0);
  const snapshot=()=>readdirSync(tape).map(name=>[name,readFileSync(join(tape,name))]);
  const original=snapshot();
  const result=await cli([...flags("--record"),"--force"],()=>({chat:async()=>"synthetic-sop-credential"}));
  expect(result).toMatchObject({exit:2,stdout:""});
  expect(result.stderr).not.toContain("synthetic-sop-credential");
  expect(snapshot()).toEqual(original);
});

it("validates every recorded host and port before dispatching the first replay case", async () => {
  expect((await cli(flags("--record"), source)).exit).toBe(0);
  const ids=index().cases;
  const firstPath=file(ids[0]!.id), first=read<CassetteCaseFile>(firstPath);
  const secondPath=file(ids[1]!.id), second=read<CassetteCaseFile>(secondPath);
  for (const e of first.exchanges) e.provenance.hostname = "qa-host.example.test:8443";
  for (const e of first.exchanges) e.exchangeDigest = computeExchangeDigest(e);
  write(firstPath, first);
  for (const host of ["[2001:db8::1]", "[::1]:443", "localhost", "127.0.0.1:65535"]) {
    for (const e of second.exchanges) e.provenance.hostname = host;
    for (const e of second.exchanges) e.exchangeDigest = computeExchangeDigest(e);
    write(secondPath, second);
    const replay=await cli(flags("--replay"));
    expect(replay.exit,replay.stderr).toBe(0);
    const result=JSON.parse(replay.stdout);
    expect(result.verdicts[0].runs[0].transcript.baseUrl).toBe("qa-host.example.test:8443");
    expect(result.verdicts[1].runs[0].transcript.baseUrl).toBe(host);
  }
  // If the first case reaches its judge, the missing B vote emits a native warning.
  first.exchanges.splice(3,1); write(firstPath,first);
  const warning = vi.spyOn(console,"warn");
  try {
    for (const host of ["recorded.invalid:not-a-port", "host.invalid:65536", "[bad-ipv6]", "foo%2Finvalid", "host.invalid:"]) {
      for (const e of second.exchanges) e.provenance.hostname = host;
      for (const e of second.exchanges) e.exchangeDigest = computeExchangeDigest(e);
      write(secondPath,second);
      const rejected=await cli(flags("--replay"));
      expect(rejected).toMatchObject({exit:2,stdout:"",stderr:expect.stringContaining("recorded case provenance")});
      expect(rejected.stderr).not.toContain(host);
      expect(rejected.stderr).not.toContain(root);
    }
    expect(warning).not.toHaveBeenCalled();
  } finally { warning.mockRestore(); }
});

it.each(["model_server:8000", "local..service:8001"])("replays an untouched recording from service host %s", async host => {
  vi.stubEnv("MUSTER_ENDPOINT", "http://" + host + "/v1");
  const recorded = await cli(flags("--record"), source);
  expect(recorded.exit, recorded.stderr).toBe(0);
  const tapeFile = read<CassetteCaseFile>(file(index().cases[0]!.id));
  expect(tapeFile.exchanges[0]!.provenance.hostname).toBe(host);
  vi.stubEnv("MUSTER_ENDPOINT", "");
  const replay = await cli(flags("--replay"));
  expect(replay.exit, replay.stderr).toBe(0);
  expect(JSON.parse(replay.stdout)).toEqual({...JSON.parse(recorded.stdout), replayed:true});
  expect(forbidden).not.toHaveBeenCalled();
});

it("explains an empty recording on an enroll-zero manifest without creating a tape",async()=>{
  write(manifest,fixture([]));
  const absent=await cli(flags("--record"));
  expect(absent.exit,absent.stderr).toBe(0);
  expect(absent.stderr).toContain("no eligible cases");
  expect(readdirSync(root)).not.toContain("recording");
  mkdirSync(tape);
  writeFileSync(file("keep"),"foreign data");
  for(const extra of [[],["--force"]]){
    const populated=await cli([...flags("--record"),...extra]);
    expect(populated.exit,populated.stderr).toBe(0);
    expect(populated.stderr).toContain("no eligible cases");
    expect(readdirSync(tape)).toEqual(["keep.json"]);
    expect(readFileSync(file("keep"),"utf8")).toBe("foreign data");
  }
});
