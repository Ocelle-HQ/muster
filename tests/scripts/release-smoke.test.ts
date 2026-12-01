import { expect, it, vi } from "vitest";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { parse, stringify } from "yaml";
import { runCli } from "../../src/cli/index.js";

const smoke = await import(new URL("../../scripts/release-smoke.mjs", import.meta.url).href);
const approved = {MUSTER_SMOKE_ENABLED:"true", MUSTER_SMOKE_ENDPOINT:"https://controlled.invalid/v1",
  MUSTER_SMOKE_APPROVED_ORIGIN:"https://controlled.invalid", MUSTER_SMOKE_MODEL:"fixture", MUSTER_SMOKE_KEY:"fixture-key"};
it("requires explicit controlled settings independently of ambient model defaults", () => {
  expect(smoke.settings("controlled",approved).model).toBe("fixture");
  for (const change of [{MUSTER_SMOKE_KEY:""}, {MUSTER_SMOKE_ENABLED:"false"}, {MUSTER_SMOKE_MODEL:""},
    {MUSTER_SMOKE_ENDPOINT:"https://other.invalid/v1"}, {MUSTER_SMOKE_ENDPOINT:"https://name:password@controlled.invalid/v1"}]) {
    expect(()=>smoke.settings("controlled",{...approved,...change})).toThrow();
  }
  expect(()=>smoke.settings("controlled",{OPENAI_API_KEY:"unrelated"})).toThrow();
});

it("requires a real numeric verbosity grade, native case and trial agreement", () => {
  const report = JSON.parse(readFileSync(new URL("../../fixtures/report/behave.json",import.meta.url),"utf8"));
  expect(()=>smoke.graded(0,[],report,"2.0.0")).toThrow();
});

const guard = await import(new URL("../../qa/release-smoke/controlled-fetch.mjs", import.meta.url).href);
it("enforces exact host/path/method, disables redirect following and records one request", async () => {
  const calls:string[] = [], marks:string[] = [];
  const url = "https://controlled.invalid/v1/chat/completions";
  const body = JSON.stringify({model:"fixture",messages:[]});
  const headers = {authorization:"Bearer synthetic"};
  const send = async (target:string, init:RequestInit) => {
    calls.push(target);
    expect(init.redirect).toBe("error");
    expect(init.body).toBe(body);
    return Response.json({});
  };
  const request = guard.guardedFetch(send,"controlled",url,"fixture","synthetic",(state:string)=>marks.push(state));
  await request(url,{method:"POST",body,headers});
  await expect(request(url,{method:"POST"})).rejects.toThrow();
  for (const [target,method] of [[url,"GET"],["https://other.invalid/chat/completions","POST"]]) {
    const blocked = guard.guardedFetch(send,"controlled",url,"fixture","synthetic",()=>{});
    await expect(blocked(target,{method})).rejects.toThrow();
  }
  for (const mismatch of [{body,headers:{}},{body:JSON.stringify({model:"wrong"}),headers}]) {
    const blocked = guard.guardedFetch(send,"controlled",url,"fixture","synthetic",()=>{});
    await expect(blocked(url,{method:"POST",...mismatch})).rejects.toThrow();
  }
  expect(calls).toEqual([url]);
  expect(marks).toEqual(["attempted","received","attempted"]);
});

function sample(passed:boolean) {
  const score = Number(passed), words = passed ? 3 : 100, status = passed ? "passed" : "failed";
  const axis = {subject:"0",name:"verbosity",threshold:35,value:words,passed};
  const trial = {status,measurements:[axis]};
  const group = {kind:"observed",label:"composed",passRate:score,threshold:{value:1},runs:[trial]};
  const kase = {id:"smoke-opening-hours",status,evidence:{layer:"behave",runGroups:[group]}};
  const binding = {executions:[{caseIndex:0,method:"live"}]};
  const report = {toolName:"@ocelle/muster",toolVersion:"2.0.0",command:"behave run",ok:passed,exitCode:1-score,
    counts:{total:1,[status]:1},suites:[{cases:[kase],binding}]};
  const run = {run:1,passed,axes:[{axis:"verbosity",turn:0,passed,measured:words,limit:35}]};
  const native = [{id:kase.id,passed,passRate:score,passCount:score,runs:[run]}];
  return {report,native,run,trial,axis,binding};
}
it.each([true,false])("accepts coherent graded native evidence (passed=%s)", passed => {
  const {report,native} = sample(passed);
  expect(smoke.graded(report.exitCode,native,report,"2.0.0")).toMatchObject({grade:passed?"passed":"failed"});
});
it("rejects stale, skipped, errored, unrelated and internally conflicting outcomes", () => {
  for (const mutate of [
    (s:ReturnType<typeof sample>)=>{s.report.toolVersion="0.0.0";},
    (s:ReturnType<typeof sample>)=>{s.trial.status="skipped";},
    (s:ReturnType<typeof sample>)=>{s.trial.status="errored";},
    (s:ReturnType<typeof sample>)=>{s.axis.value=3;},
    (s:ReturnType<typeof sample>)=>{s.run.axes.length=0;},
    (s:ReturnType<typeof sample>)=>{s.binding.executions[0]!.method="replay";},
    (s:ReturnType<typeof sample>)=>{s.native[0]!.id="other";},
  ]) {
    const s = sample(false); mutate(s);
    expect(()=>smoke.graded(1,s.native,s.report,"2.0.0")).toThrow();
  }
});

it("retains WP02's exact JUnit references for skipped, failed and successful assertions", () => {
  const dir = mkdtempSync(join(tmpdir(),"smoke-evidence-"));
  try {
    const rows = [
      {name:"valid_persona",status:"passed",nativeExit:0},
      {name:"invalid_persona",status:"passed",nativeExit:1},
      {name:"cts_suite",status:"failed"},
      {name:"graded_behavior",status:"skipped"},
    ];
    smoke.emitEvidence(dir,{started:"2026-01-01T00:00:00.000Z",rows});
    const xml = readFileSync(join(dir,"cases.xml"),"utf8");
    expect(xml).toContain('tests="4" failures="1" skipped="1"');
    for (const row of rows) expect(xml).toContain('classname="MusterReleaseSmoke" name="'+row.name+'"');
    expect(JSON.parse(readFileSync(join(dir,"smoke.json"),"utf8")).rows).toEqual(rows);
  } finally { rmSync(dir,{recursive:true,force:true}); }
});

it("refuses a previously populated output directory without overwriting evidence", () => {
  const dir = mkdtempSync(join(tmpdir(),"smoke-existing-"));
  try {
    const evidence = join(dir,"cases.xml");
    writeFileSync(evidence,"original");
    const result = spawnSync(process.execPath,[fileURLToPath(new URL("../../scripts/release-smoke.mjs",import.meta.url)),
      "--source-sha","f".repeat(40),"--version","2.0.0","--mode","rehearsal","--store-dir",dir,"--evidence",dir],{encoding:"utf8"});
    expect(result.status).toBe(2);
    expect(readFileSync(evidence,"utf8")).toBe("original");
  } finally { rmSync(dir,{recursive:true,force:true}); }
});

it("rejects a whitespace-only reply even when the native verbosity grader passes it", async () => {
  const dir = mkdtempSync(join(tmpdir(),"smoke-whitespace-"));
  const fake = vi.fn(async () => Response.json({choices:[{message:{role:"assistant",content:" \t\n "}}]}));
  vi.stubGlobal("fetch",fake);
  vi.stubEnv("MUSTER_API_KEY","synthetic-fixture");
  try {
    const manifest = parse(readFileSync(new URL("../../qa/release-smoke/behave.yaml",import.meta.url),"utf8"));
    manifest.endpoint = {base_url:"https://smoke.invalid/v1",model:"fixture"};
    manifest.cases[0].soul = fileURLToPath(new URL("../../souls/voice-frontdesk/Soul.md",import.meta.url));
    const path = join(dir,"manifest.yaml"), reports = join(dir,"reports");
    writeFileSync(path,stringify(manifest));
    let stdout = "";
    const status = await runCli(["--json","behave","run",path,"--max-requests","1","--report",reports],{
      out:text=>{ stdout+=text; }, err:()=>{},
    });
    expect(fake).toHaveBeenCalledOnce();
    expect(status).toBe(0);
    const files = readdirSync(reports);
    expect(files).toHaveLength(1);
    const report = JSON.parse(readFileSync(join(reports,files[0]!),"utf8"));
    const native = JSON.parse(stdout);
    expect(native[0].runs[0].axes[0]).toMatchObject({axis:"verbosity",measured:0,passed:true});
    expect(()=>smoke.graded(status,native,report,report.toolVersion)).toThrow();
  } finally {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    rmSync(dir,{recursive:true,force:true});
  }
});
