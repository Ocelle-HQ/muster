// Consume only closed, structured smoke facts. Pack tool diagnostics stay private.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, copyFileSync, lstatSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { emitEvidence } from "./release-smoke.mjs";

const qa = fileURLToPath(new URL("../qa/release-smoke/",import.meta.url));
const names = ["valid_persona","invalid_persona","cts_suite","graded_behavior"];
const commands = ["check frontdesk","check missing_mandatory","cts run packaged manifest","behave run single verbosity case"];
const fullSha = /^[a-f0-9]{40}$/, semver = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const sha512 = /^sha512-[A-Za-z0-9+/]{86}==$/, number = /^[1-9]\d*$/;
function bounded(path) {
  const stat = lstatSync(path);
  assert.ok(stat.isFile() && stat.size <= 1024*1024);
  return readFileSync(path,"utf8");
}

export function requireNativeQa() {
  // Remove this hold only with a reviewed verifier for the real, activated qa mission.
  // Neither repository variables nor standalone carrier measurements can provide that proof.
  throw new Error("Native QA preset activation and mission acceptance remain unverified");
}

export function admitCandidate(expected, receipt, upload) {
  assert.match(expected.source,fullSha); assert.match(expected.version,semver); assert.match(expected.integrity,sha512);
  assert.match(expected.run,number); assert.match(expected.attempt,number);
  assert.ok(["controlled","rehearsal"].includes(expected.mode));
  for (const key of ["source","version","integrity","mode","run","attempt"]) assert.equal(receipt[key],expected[key]);
  assert.equal(receipt.ready,true);
  assert.equal(upload.result,"success");
  assert.match(upload.id,number); assert.match(upload.digest,/^[0-9a-f]{64}$/);
  if (expected.mode === "controlled") requireNativeQa();
}

export function checkedFacts(facts, expected) {
  assert.equal(facts.schema,"muster-release-smoke/v1");
  assert.match(expected.source,fullSha); assert.match(expected.version,semver);
  assert.ok(["controlled","rehearsal"].includes(expected.mode));
  for (const key of ["source","version","mode"]) assert.equal(facts[key],expected[key]);
  assert.equal(new Date(facts.started).toISOString(),facts.started);
  assert.deepEqual(facts.commands,commands);
  if (expected.mode === "controlled") {
    if (facts.ok) assert.match(expected.integrity,sha512);
    assert.equal(facts.run,expected.run); assert.equal(facts.attempt,expected.attempt);
  }
  assert.equal(facts.rows.length,names.length);
  const rows = facts.rows.map((r,i)=>{
    assert.equal(r.name,names[i]);
    assert.ok(["passed","failed","skipped"].includes(r.status));
    const row = {name:names[i],status:r.status};
    if (r.nativeExit !== undefined) {
      assert.ok(Number.isInteger(r.nativeExit) && r.nativeExit >= 0 && r.nativeExit <= 255);
      row.nativeExit = r.nativeExit;
    }
    if (r.status !== "passed") {
      if (r.reason === "assertion-failed") row.reason = r.reason;
      return row;
    }
    if (i < 3) assert.equal(r.nativeExit,i === 1 ? 1 : 0);
    if (i === 2) {
      assert.ok(Number.isSafeInteger(r.cases) && r.cases > 0);
      row.cases = r.cases;
    }
    if (i === 3) {
      assert.equal(r.limit,35); assert.ok(Number.isSafeInteger(r.words) && r.words > 0);
      assert.equal(r.grade,r.words <= 35 ? "passed" : "failed"); assert.equal(r.nativeExit,r.grade === "passed" ? 0 : 1);
      Object.assign(row,{grade:r.grade,words:r.words,limit:35});
    }
    return row;
  });
  const clean = {schema:facts.schema,source:expected.source,version:expected.version,mode:expected.mode,
    started:facts.started,commands,rows,ok:rows.every(r=>r.status === "passed")};
  assert.equal(facts.ok,clean.ok);
  if (facts.integrity !== undefined || facts.ok) {
    assert.match(facts.integrity,sha512);
    if (expected.integrity !== undefined) assert.equal(facts.integrity,expected.integrity);
    clean.integrity = facts.integrity;
  }
  if (expected.mode === "controlled") Object.assign(clean,{run:expected.run,attempt:expected.attempt});
  return clean;
}

function assetTool(python, root, name, args, dir) {
  const lock = JSON.parse(readFileSync(join(qa,"pack-lock.json")));
  const asset = join(root,lock.pack,"assets",name);
  assert.equal(createHash("sha256").update(readFileSync(asset)).digest("hex"),lock.assets[name]);
  const proc = spawnSync(python,["-I",asset,...args],{cwd:dir,env:{PATH:process.env.PATH},timeout:30_000,
    killSignal:"SIGKILL",maxBuffer:1024*1024,encoding:"utf8"});
  assert.ok(!proc.error && proc.signal === null && [0,1].includes(proc.status));
  return JSON.parse(proc.stdout);
}

export function measure({input,dir,pack,python,expected}) {
  mkdirSync(dir,{mode:0o700});
  let ready = false, clean, reason = "Evidence unavailable or invalid";
  try {
    clean = checkedFacts(JSON.parse(bounded(join(input,"smoke.json"))),expected);
    emitEvidence(dir,clean);
    // Compare the original runner XML with the regenerated safe JUnit. Unknown XML is never uploaded.
    assert.equal(bounded(join(input,"cases.xml")),bounded(join(dir,"cases.xml")));
    mkdirSync(join(dir,"tasks"));
    copyFileSync(join(qa,"spec.md"),join(dir,"spec.md"));
    copyFileSync(join(qa,"tasks/WP01-cases.md"),join(dir,"tasks/WP01-cases.md"));
    const ingest = assetTool(python,pack,"qa_result_ingest.py",["--results","cases.xml","--strategy","spec.md",
      "--tasks-dir","tasks","--since",clean.started,"--mission-dir",dir,"--json"],dir);
    assert.equal(ingest.status,"ingested"); assert.equal(ingest.cases_total,4); assert.equal(ingest.requirements_total,4);
    assert.deepEqual(ingest.unmapped_testcases,[]);
    const coverage = assetTool(python,pack,"qa_carrier_lint.py",["--carrier","qa-traceability.yaml","--mission-dir",dir,"--json"],dir);
    const passed = clean.rows.filter(r=>r.status === "passed").length;
    assert.equal(coverage.status,"measured"); assert.equal(coverage.requirements_total,4); assert.equal(coverage.cases_total,4);
    assert.equal(coverage.results_parsed,4); assert.equal(coverage.results_missing,0);
    assert.equal(coverage.failed,clean.rows.filter(r=>r.status === "failed").length);
    assert.equal(coverage.skipped,clean.rows.filter(r=>r.status === "skipped").length);
    assert.equal(coverage.passed,passed); assert.equal(coverage.requirements_covered,passed);
    ready = clean.ok && coverage.verdict === "ready" && coverage.failed === 0 && coverage.skipped === 0;
    reason = ready ? "Four required smoke assertions passed" : "One or more required smoke assertions did not pass";
  } catch {
    // All details can contain local paths, JUnit data or provider strings. Retain the safe reason only.
  }
  const receipt = {source:expected.source,version:expected.version,mode:expected.mode,
    run:expected.run,attempt:expected.attempt,integrity:clean?.integrity,ready};
  // Validate caller-supplied identity before writing it to a public artifact.
  assert.match(receipt.source,fullSha); assert.match(receipt.version,semver); assert.match(receipt.run,number);
  assert.match(receipt.attempt,number); assert.ok(["rehearsal","controlled"].includes(receipt.mode));
  if (!clean) {
    // Infrastructure failures leave four explicitly unexecuted assertions.
    emitEvidence(dir,{schema:"muster-release-smoke/v1",source:receipt.source,version:receipt.version,mode:receipt.mode,
      run:receipt.run,attempt:receipt.attempt,started:new Date().toISOString(),commands,
      rows:names.map(name=>({name,status:"skipped"})),ok:false});
  }
  writeFileSync(join(dir,"receipt.json"),JSON.stringify(receipt,null,2)+"\n");
  writeFileSync(join(dir,"test-report.md"),`# Release smoke test report\n\nCandidate ${receipt.source}, version ${receipt.version}.\n\n`+
    `Smoke result: ${ready ? "go" : "no-go"} (${receipt.mode}). ${reason}.\n\n`+
    "Production decision: no-go. Native QA preset activation and mission acceptance remain unverified. Hosted nonpublishing evidence remains pending.\n");
  return receipt;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const env = process.env;
    const expected = {source:env.RELEASE_SOURCE,version:env.RELEASE_VERSION,mode:env.SMOKE_MODE,
      run:env.GITHUB_RUN_ID,attempt:env.GITHUB_RUN_ATTEMPT,integrity:env.CANDIDATE_INTEGRITY || undefined};
    const receipt = measure({input:env.SMOKE_INPUT,dir:env.SMOKE_EVIDENCE,pack:env.QA_PACK_ROOT,python:env.QA_PYTHON,expected});
    if (receipt.ready && env.GITHUB_OUTPUT) appendFileSync(env.GITHUB_OUTPUT,`receipt=${JSON.stringify(receipt)}\n`);
    process.exitCode = receipt.ready ? 0 : 1;
  } catch { console.error("Could not produce release smoke evidence"); process.exitCode=2; }
}
