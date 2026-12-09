// Public evidence is rebuilt from the four closed native observations.
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {appendFileSync,lstatSync,mkdirSync,readFileSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import {pathToFileURL} from "node:url";
import {emitEvidence,observationSha256} from "./release-smoke.mjs";

const names=["valid_persona","invalid_persona","cts_suite","graded_behavior"];
const commands=["check frontdesk","check missing_mandatory","cts run packaged manifest","behave run single verbosity case"];
const regression="invalid-persona-native-exit";
const scenarioRequirement="FR-002";
const number=/^[1-9]\d*$/, sha=/^[a-f0-9]{64}$/, sri=/^sha512-[A-Za-z0-9+/]{86}==$/;
const digest=value=>createHash("sha256").update(JSON.stringify(value)).digest("hex");
function bounded(path) {
  const stat=lstatSync(path);
  assert.ok(stat.isFile() && stat.size<=1024*1024);
  return readFileSync(path,"utf8");
}
function checkIdentity(value) {
  assert.match(value.source,/^[a-f0-9]{40}$/);
  assert.match(value.version,/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/);
  assert.match(value.run,number); assert.match(value.attempt,number);
  assert.ok(value.mode==="rehearsal" || value.mode==="controlled");
  assert.ok(value.mutation==="none" || value.mode==="rehearsal" && value.mutation===regression);
}
function checkedRow(row,index) {
  assert.equal(row.name,names[index]);
  assert.ok(["passed","failed","skipped"].includes(row.status));
  const result={name:row.name,status:row.status};
  if (row.nativeExit!==undefined) {
    assert.ok(Number.isInteger(row.nativeExit) && row.nativeExit>=0 && row.nativeExit<=255);
    result.nativeExit=row.nativeExit;
  }
  if (row.status==="skipped") assert.equal(result.nativeExit,undefined);
  if (row.status==="failed") {assert.equal(row.reason,"assertion-failed");result.reason=row.reason;}
  if (row.status!=="passed") return result;
  assert.equal(row.reason,undefined);
  if (index<3) assert.equal(row.nativeExit,index===1 ? 1 : 0);
  if (index===2) {
    assert.ok(Number.isSafeInteger(row.cases) && row.cases>0);
    result.cases=row.cases;
  }
  if (index===3) {
    assert.equal(row.limit,35);assert.ok(Number.isSafeInteger(row.words) && row.words>0);
    assert.equal(row.grade,row.words<=35 ? "passed" : "failed");
    assert.equal(row.nativeExit,row.grade==="passed" ? 0 : 1);
    Object.assign(result,{grade:row.grade,words:row.words,limit:35});
  }
  return result;
}
export function checkedFacts(facts,expected) {
  checkIdentity(expected);
  for (const key of ["source","version","mode","mutation","run","attempt"]) assert.equal(facts[key],expected[key]);
  assert.equal(facts.schema,"muster-release-smoke/v1");
  assert.equal(new Date(facts.started).toISOString(),facts.started);
  assert.deepEqual(facts.commands,commands);
  assert.equal(facts.rows.length,4);assert.equal(facts.scenarios.length,4);
  const rows=facts.rows.map(checkedRow);
  const scenarios=rows.map(({name:id,status},index)=>{
    const scenario=facts.scenarios[index];
    assert.equal(scenario.id,id);
    assert.equal(scenario.status,status==="skipped" ? "not-run" : status);
    assert.ok(scenario.attempt===1 || scenario.attempt===null && scenario.status==="not-run");
    return {id,attempt:scenario.attempt,status:scenario.status};
  });
  const ok=rows.every(r=>r.status==="passed");assert.equal(facts.ok,ok);
  if (facts.integrity!==undefined || scenarios.some(r=>r.status!=="not-run")) {
    assert.match(expected.integrity,sri);assert.equal(facts.integrity,expected.integrity);
  }
  return {schema:facts.schema,source:expected.source,version:expected.version,mode:expected.mode,mutation:expected.mutation,
    run:expected.run,attempt:expected.attempt,started:facts.started,commands,rows,scenarios,ok,integrity:facts.integrity};
}
function mapping(facts) {
  return facts.rows.map((row,i)=>({requirement:scenarioRequirement,scenario:row.name,attempt:facts.scenarios[i].attempt,
    status:facts.scenarios[i].status,nativeExit:row.nativeExit??null,observationSha256:observationSha256(row)}));
}
function receiptDigest(receipt) {
  return digest([receipt.source,receipt.version,receipt.integrity,receipt.run,receipt.attempt,receipt.mode,
    receipt.mutation,receipt.verified,receipt.results.map(r=>[r.requirement,r.scenario,r.attempt,r.status,r.nativeExit,r.observationSha256])]);
}
export function measure({input,dir,expected}) {
  checkIdentity(expected);
  mkdirSync(dir,{mode:0o700});
  let facts,verified=false;
  try {
    facts=checkedFacts(JSON.parse(bounded(join(input,"smoke.json"))),expected);
    emitEvidence(dir,facts);
    assert.equal(bounded(join(input,"cases.xml")),bounded(join(dir,"cases.xml")));
    verified=true;
  } catch {
    // Unverified input and its diagnostics cannot appear in public reports.
    facts={schema:"muster-release-smoke/v1",source:expected.source,version:expected.version,mode:expected.mode,
      run:expected.run,attempt:expected.attempt,mutation:expected.mutation,started:new Date().toISOString(),commands,
      rows:names.map(name=>({name,status:"skipped"})),scenarios:names.map(id=>({id,attempt:null,status:"not-run"})),ok:false};
    emitEvidence(dir,facts);
  }
  const results=mapping(facts), exercised=results.filter(r=>r.status!=="not-run").length,passed=results.filter(r=>r.status==="passed").length;
  const receipt={source:expected.source,version:expected.version,integrity:facts.integrity,run:expected.run,attempt:expected.attempt,
    mode:expected.mode,mutation:expected.mutation,verified,results,exercised,passed,ready:verified && passed===4};
  receipt.evidenceDigest=receiptDigest(receipt);
  writeFileSync(join(dir,"coverage.json"),JSON.stringify({results,exercised,passed,total:4},null,2)+"\n");
  writeFileSync(join(dir,"receipt.json"),JSON.stringify(receipt,null,2)+"\n");
  writeFileSync(join(dir,"test-report.md"),`# Release smoke test report\n\nCandidate ${receipt.source}, version ${receipt.version}.\n\n`+
    `Smoke result: ${receipt.ready ? "go" : "no-go"} (${receipt.mode}). Exercised ${exercised}/4. Passed ${passed}/4.\n\n`+
    results.map(r=>`- ${r.scenario}: ${r.status} (native exit ${r.nativeExit ?? "unobserved"})`).join("\n")+"\n");
  return receipt;
}
function checkUpload(upload) {
  assert.equal(upload.result,"success");assert.match(upload.id,number);assert.match(upload.digest,sha);
}
function checkReceipt(mode,expected,receipt) {
  checkIdentity({...expected,mode});
  for (const key of ["source","version","run","attempt","integrity","mutation"]) assert.equal(receipt[key],expected[key]);
  assert.equal(receipt.mode,mode);assert.match(expected.integrity,sri);
  assert.equal(receipt.verified,true);assert.match(expected.evidenceDigest,sha);
  assert.equal(receipt.evidenceDigest,expected.evidenceDigest);assert.equal(receiptDigest(receipt),expected.evidenceDigest);
  assert.equal(receipt.results.length,4);
  for(const [i,row] of receipt.results.entries()) {
    assert.equal(row.scenario,names[i]);assert.equal(row.requirement,scenarioRequirement);assert.match(row.observationSha256,sha);
    assert.equal(row.attempt,1);assert.ok(["passed","failed"].includes(row.status));
  }
  assert.equal(receipt.exercised,4);
  assert.equal(receipt.passed,receipt.results.filter(r=>r.status==="passed").length);
  assert.equal(receipt.ready,receipt.passed===4);
}
/** The mode is a literal at each call site. No IO, publishing or environment access. */
export function admitCandidate(mode,expected,receipt,smokeStatus,upload) {
  checkReceipt(mode,expected,receipt);
  assert.equal(expected.mutation,"none");assert.equal(smokeStatus,"success");checkUpload(upload);
  assert.equal(receipt.ready,true);
}
export function rehearse(action,expected,receipt,smokeStatus,upload,spy) {
  assert.ok(["bootstrap","oidc"].includes(action));
  admitCandidate("rehearsal",expected,receipt,smokeStatus,upload);
  spy(action);
}
export function rehearseTarball(action,expected,receipt,smokeStatus,upload,path,verifyTarball,spy) {
  return rehearse(action,expected,receipt,smokeStatus,upload,admittedAction=>{
    const verified=verifyTarball(path,{version:expected.version,integrity:expected.integrity});
    spy(admittedAction,verified);
  });
}
function verifyLeg(env,label,mutation,verifyTarball) {
  const expected={source:env.RELEASE_SOURCE,version:env.RELEASE_VERSION,run:env.GITHUB_RUN_ID,attempt:env.GITHUB_RUN_ATTEMPT,
    integrity:env[label+"_SRI"],evidenceDigest:env[label+"_EVIDENCE"],mutation};
  const receipt=JSON.parse(bounded(join(env.SMOKE_ROOT,label,"receipt.json")));
  const upload={result:env[label+"_UPLOAD"],id:env[label+"_ID"],digest:env[label+"_DIGEST"]};
  checkUpload(upload);checkReceipt("rehearsal",expected,receipt);
  const healthy=mutation==="none";
  assert.equal(env[label+"_RUNNER"],healthy ? "success" : "failure");
  assert.equal(env[label+"_MEASURE"],healthy ? "success" : "failure");
  assert.deepEqual(receipt.results.map(r=>[r.status,r.nativeExit]),[["passed",0],[healthy ? "passed":"failed",healthy ? 1:0],
    ["passed",0],["passed",0]]);
  const calls=[];
  const path=join(env.SMOKE_ROOT,label+"-download","candidate.tgz");
  if (verifyTarball) verifyTarball(path,{version:expected.version,integrity:expected.integrity});
  for(const action of ["bootstrap","oidc"]) {
    const run=()=>verifyTarball
      ? rehearseTarball(action,expected,receipt,env[label+"_RUNNER"],upload,path,verifyTarball,a=>calls.push(a))
      : rehearse(action,expected,receipt,env[label+"_RUNNER"],upload,a=>calls.push(a));
    if(healthy) run(); else assert.throws(run);
  }
  assert.deepEqual(calls,healthy ? ["bootstrap","oidc"] : []);
  if (verifyTarball && healthy) {
    // Substitute the other same-SHA/version tarball while preserving the good receipt.
    const substituted=join(env.SMOKE_ROOT,"REGRESSED-download","candidate.tgz");
    const forbidden=[];
    for (const action of ["bootstrap","oidc"]) {
      assert.throws(()=>rehearseTarball(action,expected,receipt,"success",upload,substituted,verifyTarball,a=>forbidden.push(a)));
    }
    assert.deepEqual(forbidden,[]);
  }
  return {integrity:expected.integrity,id:upload.id,digest:upload.digest};
}
export function verifyArtifactMetadata(metadata,env,prefix) {
  assert.ok(["controlled-candidate","rehearsal-package-healthy","rehearsal-package-regressed"].includes(prefix));
  assert.equal(env.CANDIDATE_UPLOAD_RESULT,"success");
  assert.match(env.CANDIDATE_ARTIFACT_ID,/^[1-9][0-9]*$/u);
  const evidenceIds=(env.SMOKE_ARTIFACT_ID??"").split(",");
  assert.ok(evidenceIds.every(id=>/^[1-9][0-9]*$/u.test(id) && id!==env.CANDIDATE_ARTIFACT_ID));
  assert.match(env.CANDIDATE_ARTIFACT_DIGEST,/^[0-9a-f]{64}$/u);
  assert.match(env.GITHUB_RUN_ID,/^[1-9][0-9]*$/u);
  assert.match(env.GITHUB_RUN_ATTEMPT,/^[1-9][0-9]*$/u);
  assert.equal(String(metadata.id),env.CANDIDATE_ARTIFACT_ID);
  assert.equal(String(metadata.workflow_run?.id),env.GITHUB_RUN_ID);
  assert.equal(metadata.name,`${prefix}-${env.GITHUB_RUN_ID}-${env.GITHUB_RUN_ATTEMPT}`);
  assert.equal(metadata.expired,false);
  assert.equal(metadata.digest,`sha256:${env.CANDIDATE_ARTIFACT_DIGEST}`);
}
export function verifyRehearsal(env,verifyTarball) {
  const healthy=verifyLeg(env,"HEALTHY","none",verifyTarball),regressed=verifyLeg(env,"REGRESSED",regression,verifyTarball);
  for(const key of ["integrity","id","digest"]) assert.notEqual(healthy[key],regressed[key]);
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  try {
    const env=process.env;
    if(process.argv[2]==="verify-artifact") {
      verifyArtifactMetadata(JSON.parse(readFileSync(0,"utf8")),env,process.argv[3]);
    } else if(process.argv[2]==="verify-rehearsal") {
      const {verifyCandidateTarball}=await import("./release-tarball-plugin.mjs");
      verifyRehearsal(env,verifyCandidateTarball);console.log("Healthy candidate admitted to both rehearsal stubs. Regressed candidate blocked.");
    } else {
      const expected={source:env.RELEASE_SOURCE,version:env.RELEASE_VERSION,run:env.GITHUB_RUN_ID,attempt:env.GITHUB_RUN_ATTEMPT,
        mode:env.SMOKE_MODE,mutation:env.SMOKE_MUTATION??"none",integrity:env.CANDIDATE_INTEGRITY};
      const receipt=measure({input:env.SMOKE_INPUT,dir:env.SMOKE_EVIDENCE,expected});
      if(env.GITHUB_OUTPUT) appendFileSync(env.GITHUB_OUTPUT,`receipt=${JSON.stringify(receipt)}\nevidence_digest=${receipt.evidenceDigest}\n`);
      process.exitCode=receipt.ready ? 0 : 1;
    }
  } catch {console.error("Release smoke evidence verification failed");process.exitCode=2;}
}
