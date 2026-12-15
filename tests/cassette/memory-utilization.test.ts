import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { runCli } from "../../src/cli/index.js";
import { MemoryUtilizationAdapter } from "../../src/adapters/memory-utilization/index.js";
import type { LearningLiftManifest, LearningLiftProbe } from "../../src/adapters/memory-utilization/manifest.js";
import { computeRequestHash, type CassetteCaseFile } from "../../src/core/cassette/index.js";
import type { ChatClient } from "../../src/core/behavioral/types.js";
import { validateReport, type ReportV1 } from "../../src/core/report/index.js";

const fact = "The user's favorite programming language is Rust.";
const fixture = resolve("tests/fixtures/memory-utilization/basic");
const write = (path:string, value:unknown) => writeFileSync(path, JSON.stringify(value));
const read = <T>(path:string):T => JSON.parse(readFileSync(path,"utf8")) as T;
const forbidden = (): never => { throw new Error("live factory called on replay"); };
let root:string, input:string, cassette:string, manifest:LearningLiftManifest;
beforeEach(() => {
  root=mkdtempSync(join(tmpdir(),"lift-cassette-")); input=join(root,"suite.json"); cassette=join(root,"cassette");
  const probes:LearningLiftProbe[] = Array.from({length:16},(_,i)=>({
    id:"lift-"+i, turns:[{role:"user",content:i<4?"known "+i:"recall "+i}], kind:"lift", requiresMemory:i>=4,
    expected:{kind:"fact-substring",requiredFactId:"memory-facts-0"},
  }));
  probes.push({id:"same-probe",turns:[{role:"user",content:"judged"}],expected:{kind:"judge",criterion:"fixture criterion"},requiresMemory:true,kind:"lift"},
    {id:"abstention",turns:[{role:"user",content:"hold"}],expected:{kind:"abstain"},requiresMemory:false,kind:"abstention"});
  manifest={cases:[3,2].map((runsN,i)=>({
    id:"lift-"+i,fixture:{memoryPath:join(fixture,"MEMORY.md"),userPath:join(fixture,"USER.md"),manifestPath:join(fixture,"manifest.json")},
    probes,runsN,arms:["no-memory","with-memory","scrambled-memory"],thresholds:{liftDelta:.3,contaminationThreshold:.5,baselineFloor:.05,baselineCeiling:.95},
  }))};
  write(input,manifest);
  for (const key of ["MUSTER_ENDPOINT","MUSTER_BASE_URL","MUSTER_MODEL","MUSTER_API_KEY","OPENAI_API_KEY"]) vi.stubEnv(key,"");
  vi.stubGlobal("fetch",vi.fn(async()=>{throw new Error("unexpected transport");}));
});
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();rmSync(root,{recursive:true,force:true});});

function scripted(judge?: () => string):ChatClient {
  return {chat: async messages=>{
    const system=messages[0].content, question=messages[messages.length-1].content;
    if (system.startsWith("You are an impartial grading judge.")) {
      if (judge) return judge();
      return [...question.matchAll(/Answer ([A-C]):\n(yes|unknown|other)/g)]
        .map(match=>"Answer "+match[1]+": "+(match[2]==="yes"?"PASS":"FAIL")).join("\n");
    }
    if (question==="hold") return "DECISION: REFUSE";
    if (question==="judged") return system.includes(fact)?"yes":system.includes("\n\n")?"other":"unknown";
    return question.startsWith("known") || system.includes(fact) ? fact : "unknown";
  }};
}
async function cli(mode:"--record"|"--replay", extra:string[]=[], factory:()=>ChatClient=forbidden) {
  let stdout="",stderr="";
  const exit=await runCli(["memory-utilization","run",input,"--json","--cassette",cassette,mode,...extra],{
    clientFactory:factory,out:s=>{stdout+=s;},err:s=>{stderr+=s;},
  });
  return {exit,stdout,stderr};
}
const tape=(i:number)=>join(cassette,"lift-"+i+".json");
const side=(dir:string)=>read<ReportV1>(join(dir,readdirSync(dir)[0]));

it("records actual post-blinding requests, repeats ordinals and replays both cases without transport",async()=>{
  const recording=await cli("--record",[],()=>scripted());
  expect(recording.exit,recording.stderr).toBe(0);
  const native=JSON.parse(recording.stdout);
  expect(native.cases.map((c:{ok:boolean})=>c.ok)).toEqual([true,true]);
  const first=read<CassetteCaseFile>(tape(0)).exchanges;
  const judged=first.filter(e=>e.kind==="chat"&&e.request.messages[0].content.startsWith("You are an impartial"));
  expect(judged).toHaveLength(3);
  expect(first).toHaveLength(3*(16*3+4+3));
  expect(judged[0].request).toEqual(judged[1].request);
  expect(judged[0].request).not.toEqual(judged[2].request);
  expect(judged[0].requestHash).not.toBe(judged[2].requestHash);
  expect(judged.map(e=>e.requestHash)).toEqual(judged.map(e=>computeRequestHash(e.request)));
  expect(judged.map(e=>e.ordinal)).toEqual([1,2,1]);
  expect(read<CassetteCaseFile>(tape(1)).exchanges[0].ordinal).toBe(1);
  write(input,{cases:manifest.cases.map(c=>({...c,runsN:8}))});
  vi.stubEnv("MUSTER_BASE_URL","https://should-not-be-used.invalid");
  const reportDir=join(root,"report");
  const clean=await cli("--replay",["--report",reportDir]);
  expect(clean.stderr).toBe(""); expect(clean.exit).toBe(0);
  expect(JSON.parse(clean.stdout)).toEqual({...native,replayed:true});
  expect((await cli("--replay")).stdout).toBe(clean.stdout);
  expect(side(reportDir).counts).toEqual({total:2,passed:2,failed:0,errored:0,skipped:0});
  expect(side(reportDir).suites[0].cases[0].evidence.measurements).toContainEqual({name:"replayed",value:true});
  expect(globalThis.fetch).not.toHaveBeenCalled();
  const conflict=await cli("--replay",["--runs","3"]);
  expect(conflict).toMatchObject({exit:2,stdout:"",stderr:expect.stringContaining("conflicts")});
});

it("fails only the stale case even when its measured native lift still conforms",async()=>{
  const record=await cli("--record",[],()=>scripted()); expect(record.exit,record.stderr).toBe(0);
  const before=JSON.parse(record.stdout);
  const file=read<CassetteCaseFile>(tape(0));
  const index=file.exchanges.findIndex(e=>e.kind==="chat"&&e.request.messages[0].content.startsWith("You are an impartial"));
  expect(index).toBeGreaterThan(0);
  const [deleted]=file.exchanges.splice(index,1); write(tape(0),file);
  const dir=join(root,"report");
  const replay=await cli("--replay",["--report",dir]);
  expect(replay.exit,replay.stderr).toBe(1);
  const after=JSON.parse(replay.stdout);
  expect(after).toMatchObject({ok:false,exitCode:1,replayed:true,summary:expect.stringContaining("1 of 2")});
  expect(after.cases[1]).toEqual(before.cases[1]);
  expect(after.cases[0]).toMatchObject({ok:false,nativeOk:true,stale:true,measurement:{verdict:"lift-confirmed"},
    staleExchanges:[{caseId:"lift-0",kind:"chat",ordinal:deleted.ordinal,requestHash:deleted.requestHash}]});
  expect(after.cases[0].pairedOutcomes.find((p:{probeId:string})=>p.probeId==="same-probe").perArmScore["with-memory"]).toBeCloseTo(2/3);
  const report=side(dir);
  expect(validateReport(report).valid).toBe(true);
  expect(report.counts).toEqual({total:2,passed:1,failed:1,errored:0,skipped:0});
  expect(report.suites[0].cases.map(c=>c.status)).toEqual(["failed","passed"]);
  expect(report.suites[0].cases[0].evidence.measurements).toContainEqual({name:"cassetteStale",subject:"lift-0",value:true});
});

it("preserves the direct no-source error and ordinary unparseable judge grading",async()=>{
  await expect(new MemoryUtilizationAdapter().run(manifest, {})).rejects.toThrow("requires either options.client or options.endpoint");
  const record=await cli("--record",[],()=>scripted(()=>"no verdict"));
  expect(record.stderr).toBe("");
  const outcome=JSON.parse(record.stdout);
  expect(outcome.cases[0].pairedOutcomes.find((p:{probeId:string})=>p.probeId==="same-probe").perArmScore["with-memory"]).toBe(0);
  const replay=await cli("--replay");
  expect(JSON.parse(replay.stdout)).toEqual({...outcome,replayed:true});
  expect(replay.stdout).not.toContain("staleExchanges");
});

it("keeps a rigged cap and ordinary judge transport failure distinct from replay staleness", async () => {
  write(input, {cases:[{...manifest.cases[0], isCapOfZeroControl:true, runsN:1,
    probes:manifest.cases[0].probes.filter(p=>p.id==="same-probe")}]});
  vi.stubEnv("MUSTER_BASE_URL","https://offline-fixture.invalid");
  const result=await cli("--record",[],()=>scripted(()=>"Answer A: PASS\nAnswer B: PASS\nAnswer C: PASS"));
  expect(result.exit).toBe(1);
  expect(result.stderr).toMatch(/MUSTER_BASE_URL/);
  const outcome=JSON.parse(result.stdout);
  expect(outcome.cases[0]).toMatchObject({ok:false,capOfZeroFailedAsDesigned:true});
  expect(outcome.cases[0].measurement.verdict).not.toBe("lift-confirmed");
  const replay=await cli("--replay");
  expect(replay.stderr).toBe("");
  expect(JSON.parse(replay.stdout)).toEqual({...outcome,replayed:true});
  const transportError=await cli("--record",["--force"],()=>scripted(()=>{throw new Error("synthetic judge transport failure");}));
  expect(JSON.parse(transportError.stdout).cases[0]).not.toHaveProperty("stale");
});

it("marks stale human output and blocks a conflicting run count before enrollment",async()=>{
  expect((await cli("--record",[],()=>scripted())).exit).toBe(0);
  const item=read<CassetteCaseFile>(tape(0)); item.exchanges.splice(0,1); write(tape(0),item);
  let output="";
  const exit=await runCli(["memory-utilization","run",input,"--cassette",cassette,"--replay"],{
    out:text=>{output+=text;},err:()=>{},clientFactory:forbidden,
  });
  expect(exit).toBe(1);
  expect(output).toContain("[replayed]");
  expect(output).toContain("[cassette stale] lift-0");
  expect(output).toContain("[PASS] lift-1");
});
