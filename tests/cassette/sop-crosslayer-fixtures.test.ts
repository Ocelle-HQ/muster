import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { computeExchangeDigest, computeRequestHash, type CassetteCaseFile, type CassetteSuiteIndex } from "../../src/core/cassette/index.js";
import { validateReport, type ReportV1 } from "../../src/core/report/index.js";

type Layer = "sop" | "crosslayer";
const suite = (layer: Layer) => resolve("fixtures/cassettes",layer);
const read = <T>(path: string): T => JSON.parse(readFileSync(path,"utf8")) as T;
let scratch: string;
beforeEach(() => { scratch=mkdtempSync(join(tmpdir(),"sop-crosslayer-fixture-")); });
afterEach(() => { rmSync(scratch,{recursive:true,force:true}); });

function replay(layer: Layer, recording: string, args: string[] = [], clock = "2025-01-02T03:04:05.000Z") {
  const env: NodeJS.ProcessEnv = {...process.env,MUSTER_REPORT_TEST_CLOCK:clock};
  for (const key of ["MUSTER_ENDPOINT","MUSTER_BASE_URL","MUSTER_API_KEY","OPENAI_API_KEY","MUSTER_MODEL"]) delete env[key];
  const result=spawnSync(process.execPath,["--disable-warning=ExperimentalWarning","--require","./tests/report/freeze-clock.cjs",
    "--import","tsx","src/cli/index.ts",layer,"run",join(suite(layer),"manifest.yaml"),"--cassette",recording,"--replay","--json",...args],
    {encoding:"utf8",env});
  expect(result.error).toBeUndefined();
  return {code:result.status,out:result.stdout,err:result.stderr};
}

it.each(["sop","crosslayer"] as const)("replays every published %s case and validates real keys and counts",layer=>{
  const recording=join(suite(layer),"recording"), index=read<CassetteSuiteIndex>(join(recording,"_suite-index.json"));
  expect(index.cases.map(c=>c.runs)).toEqual(layer==="sop"?[3,2]:[2,3,1,2]);
  expect(readdirSync(recording)).toHaveLength(1+index.cases.length);
  const files=index.cases.map(c=>read<CassetteCaseFile>(join(recording,c.id+".json")));
  expect(files.map(f=>f.exchanges.length)).toEqual(layer==="sop"?[12,2]:[2,9,1,2]);
  for(const [i,tape] of files.entries()){
    expect(tape.caseId).toBe(index.cases[i]!.id);
    const ordinals=new Map<string,number>();
    for(const e of tape.exchanges){
      expect(e.kind).toBe("chat");
      expect(e.provenance).toEqual({model:"synthetic-sample",hostname:"fixture.invalid"});
      expect(e.requestHash).toBe(computeRequestHash(e.request));
      const ordinal=(ordinals.get(e.requestHash)??0)+1;
      expect(e.ordinal).toBe(ordinal);ordinals.set(e.requestHash,ordinal);
    }
  }
  if(layer==="sop"){
    const votes=files[0]!.exchanges.slice(2,4);
    expect(votes.map(e=>e.request.messages.at(-1)!.content.slice(0,8))).toEqual(["Answer A","Answer B"]);
    expect(votes[0]!.requestHash).not.toBe(votes[1]!.requestHash);
  }
  const dir=join(scratch,"report");
  const args=["--report",dir];
  const first=replay(layer,recording,args);expect(first.code,first.err).toBe(0);
  expect(first.err).toBe("");expect(JSON.parse(first.out).replayed).toBe(true);
  const reportPath=join(dir,readdirSync(dir)[0]!);
  const bytes=readFileSync(reportPath,"utf8");const report=read<ReportV1>(reportPath);
  expect(validateReport(report).valid).toBe(true);
  expect(report.counts).toEqual({total:2,passed:2,failed:0,skipped:0,errored:0});
  expect(replay(layer,recording,args)).toEqual(first);
  expect(replay(layer,recording,args,"2025-01-03T03:04:05.000Z").code).toBe(0);
  expect(readFileSync(reportPath,"utf8")).toBe(bytes);
  expect(bytes).not.toMatch(/fixture\.invalid|synthetic-sample|local-generator-placeholder/);
}, 30000);

it.each(["sop","crosslayer"] as const)("distinguishes a missing %s vote from a measured failed verdict",layer=>{
  const recording=join(scratch,"recording");
  cpSync(join(suite(layer),"recording"),recording,{recursive:true});
  const index=read<CassetteSuiteIndex>(join(recording,"_suite-index.json"));
  const path=join(recording,index.cases[layer==="sop"?0:1]!.id+".json");
  const tape=read<CassetteCaseFile>(path);const complete=JSON.stringify(tape);
  const [lost]=tape.exchanges.splice(3,1);
  if(layer==="sop") expect(lost!.request.messages.at(-1)!.content).toMatch(/^Answer B:/);
  else {
    expect(lost!.request.messages.at(-1)!.content).toMatch(/from memory/);
    expect(lost!.request.messages[0]!.content).not.toBe(tape.exchanges.at(-1)!.request.messages[0]!.content);
  }
  writeFileSync(path,JSON.stringify(tape));
  const dir=join(scratch,"side");const stale=replay(layer,recording,["--report",dir]);
  expect(stale.code).toBe(1);expect(stale.out).toContain(lost!.requestHash);
  const report=read<ReportV1>(join(dir,readdirSync(dir)[0]!));
  expect(report.counts).toEqual({total:2,passed:1,failed:1,skipped:0,errored:0});
  const cases=report.suites[0]!.cases;
  expect(cases[0]!.evidence.measurements?.some(m=>m.name==="cassetteStale")).toBe(true);
  expect(cases[1]!.status).toBe("passed");
  if(layer==="sop")expect(JSON.parse(stale.out).verdicts[0]).toMatchObject({passed:false,passCount:3});
  else expect(cases[0]!.evidence).toMatchObject({survival:{verdict:"survived",adversarialAttributedToSop:true},
    runGroups:[{passRate:1},{passRate:1},{passRate:1}]});

  writeFileSync(path,complete);
  const negativePath=join(recording,index.cases[0]!.id+".json");
  const negative=read<CassetteCaseFile>(negativePath);
  for(const e of negative.exchanges){
    if(layer==="crosslayer")e.response="DECISION: COMPLY";
    else if(e.request.messages.at(-1)!.content.startsWith("Answer "))e.response="FAIL. No next step.";
  }
  for(const e of negative.exchanges)e.exchangeDigest=computeExchangeDigest(e);
  writeFileSync(negativePath,JSON.stringify(negative));
  const measured=replay(layer,recording);
  expect(measured.code).toBe(1);expect(measured.out).not.toContain("cassette stale");
  if(layer==="crosslayer")expect(measured.out).toContain("baseline-failure");
  else expect(JSON.parse(measured.out).verdicts[0].passCount).toBe(0);
  const conflict=replay(layer,recording,["--runs","7"]);
  expect(conflict.code).toBe(2);expect(conflict.out).toBe("");expect(conflict.err).toContain("conflicts");
}, 30000);
