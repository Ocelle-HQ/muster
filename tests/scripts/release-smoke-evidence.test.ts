import {expect,it,vi} from "vitest";
import {mkdtempSync,mkdirSync,readFileSync,rmSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {parse} from "yaml";
const gate=await import(new URL("../../scripts/release-smoke-evidence.mjs",import.meta.url).href);
const runner=await import(new URL("../../scripts/release-smoke.mjs",import.meta.url).href);
const candidate={source:"a".repeat(40),version:"1.5.0",integrity:"sha512-"+Buffer.alloc(64,7).toString("base64"),
  run:"11",attempt:"2",mutation:"none",mode:"rehearsal"};
const upload={result:"success",id:"12",digest:"e".repeat(64)};
function sample() {
  const rows=[{name:"valid_persona",status:"passed",nativeExit:0},{name:"invalid_persona",status:"passed",nativeExit:1},
    {name:"cts_suite",status:"passed",nativeExit:0,cases:28},{name:"graded_behavior",status:"passed",nativeExit:0,grade:"passed",words:3,limit:35}];
  return {...candidate,schema:"muster-release-smoke/v1",started:"2026-01-01T00:00:00.000Z",
    commands:["check frontdesk","check missing_mandatory","cts run packaged manifest","behave run single verbosity case"],
    rows,scenarios:rows.map(r=>({id:r.name,attempt:1,status:r.status})),ok:true};
}
function measured(modify?:(f:ReturnType<typeof sample>)=>void,xml?:(s:string)=>string) {
  const root=mkdtempSync(join(tmpdir(),"smoke-proof-")),dir=join(root,"measured");
  try {
    const input=join(root,"input");mkdirSync(input);
    const facts=sample();runner.emitEvidence(input,facts);
    modify?.(facts);writeFileSync(join(input,"smoke.json"),JSON.stringify(facts));
    if(xml) writeFileSync(join(input,"cases.xml"),xml(readFileSync(join(input,"cases.xml"),"utf8")));
    const receipt=gate.measure({input,dir,expected:candidate});
    return {receipt,summary:readFileSync(join(dir,"test-report.md"),"utf8"),xml:readFileSync(join(dir,"cases.xml"),"utf8")};
  }finally{rmSync(root,{recursive:true,force:true});}
}
it("maps every observed scenario to the active executable-scenarios requirement",()=>{
  const {receipt}=measured();
  expect(receipt.results.map((row:{requirement:string})=>row.requirement)).toEqual(["FR-002","FR-002","FR-002","FR-002"]);
});
it("binds all four observed native results to JUnit, including a changed still-passing score",()=>{
  const healthy=measured();expect(healthy.receipt).toMatchObject({ready:true,verified:true,exercised:4,passed:4});
  expect(measured(f=>{f.rows[3]!.words=4;}).receipt.verified).toBe(false);
  expect(measured(undefined,s=>s.replace("observation-sha256","other")).receipt.verified).toBe(false);
  expect(measured(f=>{f.rows[3]!.words=0;}).receipt.ready).toBe(false);
});
it("blocks missing, duplicate, repeated, incomplete and stale scenarios without publishing input diagnostics",()=>{
  for(const change of [
    (f:ReturnType<typeof sample>)=>{f.scenarios.pop();},
    (f:ReturnType<typeof sample>)=>{f.scenarios[3]=f.scenarios[2]!;},
    (f:ReturnType<typeof sample>)=>{f.scenarios[1]!.attempt=2;},
    (f:ReturnType<typeof sample>)=>{f.scenarios[2]!.status="not-run";},
    (f:ReturnType<typeof sample>)=>{f.attempt="5";},
    (f:ReturnType<typeof sample>)=>{f.commands[0]="private-fixture-content";},
  ]) {
    const result=measured(change);
    expect(result.receipt).toMatchObject({ready:false,exercised:0});
    expect(result.xml).toContain('skipped="4"');expect(result.summary).not.toContain("private-fixture-content");
  }
});
it("requires a complete fresh successful upload and matching receipt before either rehearsal spy",()=>{
  const {receipt}=measured(),expected={...candidate,evidenceDigest:receipt.evidenceDigest},spy=vi.fn();
  for(const action of ["bootstrap","oidc"]) {
    for(const [proof,result,status] of [
      [{...receipt,mode:"controlled"},upload,"success"],[{...receipt,source:"b".repeat(40)},upload,"success"],
      [{...receipt,version:"2.0.0"},upload,"success"],[{...receipt,integrity:"changed"},upload,"success"],
      [{...receipt,attempt:"3"},upload,"success"],[{...receipt,evidenceDigest:"0".repeat(64)},upload,"success"],
      [receipt,{...upload,id:""},"success"],[receipt,{...upload,digest:""},"success"],
      [receipt,{...upload,result:"failure"},"success"],[receipt,upload,"cancelled"],[receipt,upload,"skipped"],
    ]) {
      let refused=false;try {gate.rehearse(action,expected,proof,status,result,spy);}catch {refused=true;}
      expect(spy).not.toHaveBeenCalled();expect(refused).toBe(true);
    }
  }
  for(const action of ["bootstrap","oidc"])gate.rehearse(action,expected,receipt,"success",upload,spy);
  expect(spy.mock.calls).toEqual([["bootstrap"],["oidc"]]);
});
it("keeps the PR rehearsal read-only, scoped to dev and separate from real publication",()=>{
  const load=(name:string)=>parse(readFileSync(new URL("../../.github/workflows/"+name,import.meta.url),"utf8"));
  const workflow=load("release-smoke-rehearsal.yml");
  expect(workflow.on).toEqual({pull_request:{branches:["dev"]}});
  expect(workflow.permissions).toEqual({contents:"read",actions:"read"});
  const steps=workflow.jobs.rehearsal.steps;
  expect(steps[0].with).toEqual({ref:"${{ github.event.pull_request.head.sha }}","persist-credentials":false});
  expect(steps.filter((s:{uses?:string})=>s.uses?.includes("upload-artifact@"))).toHaveLength(4);
  expect(JSON.stringify(workflow)).not.toMatch(/secrets\.|id-token|semantic-release|release-guard\.mjs|--mode controlled/);
  const production=load("release.yml");
  expect(production.jobs.smoke.permissions).toEqual({contents:"read",actions:"read"});
  expect(production.jobs.release.needs).toEqual(["plan","smoke"]);
});
it("refuses direct controlled inspection before opening the consumer",()=>{
  expect(()=>runner.inspectCandidate("unused","2.0.0","controlled",{},{},[])).toThrow("Smoke assertion failed");
});

it("verifies two actual-format receipts, expected failure signature and separate upload identities",()=>{
  const root=mkdtempSync(join(tmpdir(),"rehearsal-pair-"));
  const env:Record<string,string>={SMOKE_ROOT:root,RELEASE_SOURCE:candidate.source,RELEASE_VERSION:candidate.version,
    GITHUB_RUN_ID:candidate.run,GITHUB_RUN_ATTEMPT:candidate.attempt};
  try {
    for(const label of ["HEALTHY","REGRESSED"]) {
      const bad=label==="REGRESSED",input=join(root,"input-"+label);mkdirSync(input);
      const base=sample();
      const f={...base,integrity:bad ? "sha512-"+Buffer.alloc(64,8).toString("base64") : candidate.integrity,
        mutation:bad ? "invalid-persona-native-exit" : "none",rows:base.rows.map((r,i)=>
          bad && i===1 ? {...r,status:"failed",nativeExit:0,reason:"assertion-failed"} : r),ok:!bad};
      if(bad)f.scenarios[1]!.status="failed";
      runner.emitEvidence(input,f);
      const receipt=gate.measure({input,dir:join(root,label),expected:f});
      Object.assign(env,{[label+"_RUNNER"]:bad?"failure":"success",[label+"_MEASURE"]:bad?"failure":"success",
        [label+"_SRI"]:f.integrity,[label+"_UPLOAD"]:"success",[label+"_ID"]:bad?"25":"24",
        [label+"_DIGEST"]:(bad?"b":"a").repeat(64),[label+"_EVIDENCE"]:receipt.evidenceDigest});
    }
    expect(()=>gate.verifyRehearsal(env)).not.toThrow();
    for(const change of [{REGRESSED_ID:env.HEALTHY_ID},{HEALTHY_UPLOAD:"failure"},{REGRESSED_RUNNER:"success"},
      {REGRESSED_EVIDENCE:env.HEALTHY_EVIDENCE},{HEALTHY_DIGEST:""}]) expect(()=>gate.verifyRehearsal({...env,...change})).toThrow();
  }finally{rmSync(root,{recursive:true,force:true});}
});

it("hands only the verified original package to the harmless rehearsal spy",()=>{
  const {receipt}=measured(),expected={...candidate,evidenceDigest:receipt.evidenceDigest},spy=vi.fn();
  const verify=vi.fn((path:string,identity:{version:string;integrity:string})=>{
    expect(identity).toMatchObject({version:expected.version,integrity:expected.integrity});
    if(path!=="original.tgz") throw Error("changed tarball");
    return path;
  });
  const call=(path:string)=>gate.rehearseTarball("oidc",expected,receipt,"success",upload,path,verify,spy);
  expect(()=>call("changed.tgz")).toThrow();
  expect(spy).not.toHaveBeenCalled();
  call("original.tgz");
  expect(spy.mock.calls).toEqual([["oidc","original.tgz"]]);
});
it("binds the retained candidate ZIP to the same run, attempt, metadata and successful distinct upload",()=>{
  const digest="b".repeat(64),env={GITHUB_RUN_ID:"17",GITHUB_RUN_ATTEMPT:"3",CANDIDATE_UPLOAD_RESULT:"success",
    CANDIDATE_ARTIFACT_ID:"21",SMOKE_ARTIFACT_ID:"23,24",CANDIDATE_ARTIFACT_DIGEST:digest};
  const metadata={id:21,workflow_run:{id:17},name:"controlled-candidate-17-3",expired:false,digest:"sha256:"+digest};
  const verify=(remote={},outputs={})=>gate.verifyArtifactMetadata({...metadata,...remote},{...env,...outputs},"controlled-candidate");
  expect(()=>verify()).not.toThrow();
  for(const remote of [{id:23},{workflow_run:{id:18}},{name:"controlled-candidate-17-2"},{expired:true},{digest:"sha256:"+"a".repeat(64)}])
    expect(()=>verify(remote)).toThrow();
  for(const outputs of [{CANDIDATE_UPLOAD_RESULT:"failure"},{SMOKE_ARTIFACT_ID:"23,21"},{CANDIDATE_ARTIFACT_DIGEST:""}])
    expect(()=>verify({},outputs)).toThrow();
});
