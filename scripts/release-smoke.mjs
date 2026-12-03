// Exercise a clean, tarball-installed CLI. Evidence has a closed, secret-free vocabulary.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { Writable } from "node:stream";
import { loadConfiguration, loadSupport, runCucumber } from "@cucumber/cucumber/api";
import { parseArgs } from "node:util";
import { parse, stringify } from "yaml";

const qa = fileURLToPath(new URL("../qa/release-smoke/",import.meta.url));
const names = ["valid_persona","invalid_persona","cts_suite","graded_behavior"];
const packageName = "@ocelle/muster";
const caseId = "smoke-opening-hours";
const regression = "invalid-persona-native-exit";
function requireThat(value) {
  if (!value) throw new Error("Smoke assertion failed");
}

export function settings(mode, env) {
  if (mode === "rehearsal") {
    const transport = env.MUSTER_SMOKE_SIMULATION ?? "short";
    requireThat(["short","long","dead"].includes(transport));
    return {transport, endpoint:"https://smoke.invalid/v1", model:"fixture", key:"synthetic"};
  }
  requireThat(mode === "controlled" && env.MUSTER_SMOKE_ENABLED === "true" && !env.MUSTER_SMOKE_SIMULATION);
  const url = new URL(env.MUSTER_SMOKE_ENDPOINT);
  requireThat(url.protocol === "https:" && !url.search && !url.hash && !url.username && !url.password &&
    url.origin === env.MUSTER_SMOKE_APPROVED_ORIGIN && env.MUSTER_SMOKE_MODEL?.trim() && env.MUSTER_SMOKE_KEY?.trim());
  return {transport:"controlled", endpoint:url.href.replace(/\/+$/,""), model:env.MUSTER_SMOKE_MODEL, key:env.MUSTER_SMOKE_KEY};
}

function child(cmd,args,cwd,env,timeout = 90_000) {
  const result = spawnSync(cmd,args,{cwd,env,timeout,killSignal:"SIGKILL",maxBuffer:8*1024*1024,encoding:"utf8"});
  requireThat(!result.error && result.signal === null && Number.isInteger(result.status));
  return {code:result.status, out:result.stdout};
}
function success(cmd,args,cwd,env,timeout) {
  const result = child(cmd,args,cwd,env,timeout);
  requireThat(result.code === 0);
  return result.out.trim();
}
function json(file) { return JSON.parse(readFileSync(file,"utf8")); }

function applyRehearsalMutation(src) {
  const file = join(src,"src/cli/index.ts");
  const source = readFileSync(file,"utf8");
  const original = '  capture?.("rfc1", (locate) => projectRfcCheck(report, locate(soul)));\n  return report.ok ? 0 : 1;';
  const mutated = original.replace("  return report.ok",
    '  if (report.soul_id === "org.example.cts.minimal.missing-mandatory") return 0;\n  return report.ok');
  requireThat(source.split(original).length === 2);
  writeFileSync(file,source.replace(original,mutated));
}

function prepare(cwd, temp, sha, version, store, env, mutation, checkLifecycle) {
  requireThat(success("git",["rev-parse","HEAD"],cwd,env) === sha);
  const src = join(temp,"source"), consumer = join(temp,"consumer");
  mkdirSync(src); mkdirSync(consumer);
  const archive = join(temp,"source.tar");
  success("git",["archive","--format=tar","-o",archive,sha],cwd,env);
  success("tar",["-xf",archive,"-C",src],temp,env);
  if (checkLifecycle) {
    // The release invariant scans tracked working-tree bytes, including ignored tracked files.
    // Index only the exact archive, before installing dependencies or creating build outputs.
    success("git",["init","--quiet"],src,env);
    success("git",["add","--force","--all"],src,env);
  }
  const manifestFile = join(src,"package.json");
  const pkg = json(manifestFile);
  requireThat(pkg.name === packageName && pkg.bin.muster === "dist/cli/index.js");
  writeFileSync(manifestFile,JSON.stringify({...pkg,version},null,2)+"\n");
  const install = ["install","--offline","--frozen-lockfile","--ignore-scripts","--ignore-workspace","--store-dir",store];
  success("pnpm",install,src,env,180_000);
  if (mutation === regression) applyRehearsalMutation(src);
  if (checkLifecycle) {
    // Publishing a prebuilt archive does not run npm's directory prepublishOnly lifecycle.
    success("pnpm",["run","prepublishOnly"],src,env,900_000);
  } else {
    success("pnpm",["build"],src,env,180_000);
  }
  success("pnpm",["pack","--pack-destination",temp],src,env);
  const filename = `ocelle-muster-${version}.tgz`;
  const integrity = "sha512-"+createHash("sha512").update(readFileSync(join(temp,filename))).digest("base64");
  const lock = parse(readFileSync(join(src,"pnpm-lock.yaml"),"utf8"));
  const file = "file:../"+filename;
  const key = packageName+"@"+file;
  const deps = Object.fromEntries(Object.entries(lock.importers["."].dependencies).map(([name,d])=>[name,d.version]));
  lock.importers = {".":{dependencies:{[packageName]:{specifier:file,version:file}}}};
  lock.packages[key] = {resolution:{integrity,tarball:file},version,hasBin:true};
  lock.snapshots[key] = {dependencies:deps};
  writeFileSync(join(consumer,"pnpm-lock.yaml"),stringify(lock));
  writeFileSync(join(consumer,"package.json"),JSON.stringify({name:"muster-release-smoke",private:true,type:"module",
    pnpm:{overrides:lock.overrides},dependencies:{[packageName]:file}}));
  success("pnpm",install,consumer,env,180_000);
  requireThat(json(join(consumer,"node_modules",packageName,"package.json")).version === version);
  return {consumer,integrity,tarball:join(temp,filename)};
}

// The public validator checks v1 structure and semantics first. Also reconcile the
// native verdict with this particular axis rather than accepting a failed aggregate.
export function graded(code, native, report, version) {
  requireThat((code === 0 || code === 1) && report.toolVersion === version && report.toolName === packageName &&
    report.command === "behave run" && report.exitCode === code && report.ok === (code === 0) && report.suites.length === 1);
  const passed = code === 0, status = passed ? "passed" : "failed";
  const suite = report.suites[0], kase = suite.cases[0], groups = kase.evidence.runGroups;
  const execs = suite.binding?.executions;
  requireThat(report.counts.total === 1 && report.counts[status] === 1 && suite.cases.length === 1 &&
    kase.id === caseId && kase.status === status && kase.evidence.layer === "behave" && execs?.length === 1 &&
    execs[0].method === "live" && execs[0].caseIndex === 0 && groups.length === 1);
  const group = groups[0], trial = group.runs[0];
  requireThat(group.kind === "observed" && group.label === "composed" && group.runs.length === 1 &&
    group.passRate === Number(passed) && group.threshold?.value === 1 && trial.status === status && !("error" in trial));
  const axes = trial.measurements.filter(m=>m.name === "verbosity");
  requireThat(axes.length === 1);
  const axis = axes[0];
  requireThat(axis.subject === "0" && Number.isSafeInteger(axis.value) && axis.value > 0 && axis.threshold === 35 &&
    axis.passed === passed && (axis.value <= axis.threshold) === passed);
  const verdict = native[0], run = verdict?.runs[0], observed = run?.axes[0];
  requireThat(Array.isArray(native) && native.length === 1 && verdict.id === caseId &&
    verdict.passed === passed && verdict.passCount === Number(passed) && verdict.passRate === Number(passed) &&
    verdict.runs.length === 1 && run.run === 1 && run.passed === passed && !("error" in run) &&
    run.axes.length === 1 && observed.axis === "verbosity" && observed.turn === 0 && observed.passed === passed &&
    observed.measured === axis.value && observed.limit === axis.threshold);
  return {nativeExit:code, grade:status, words:axis.value, limit:axis.threshold};
}

const featureFile = join(qa,"features/candidate.feature");
const stepModule = pathToFileURL(join(qa,"steps/candidate.mjs")).href;
const sink = () => new Writable({write(_chunk,_encoding,done) { done(); }});
let supportLibrary;

function observeCucumber() {
  const pickles = new Map(), cases = new Map(), starts = new Map();
  const steps = new Map(), finished = new Map();
  let active;
  return {
    active() { return active; },
    message({pickle,testCase,testCaseStarted,testStepFinished,testCaseFinished}) {
      if (pickle) pickles.set(pickle.id,pickle.tags.map(tag=>tag.name));
      if (testCase) cases.set(testCase.id,testCase);
      if (testCaseStarted) {
        requireThat(active === undefined && !starts.has(testCaseStarted.id));
        active = testCaseStarted.id;
        starts.set(active,testCaseStarted);
      }
      if (testStepFinished) {
        const {testCaseStartedId,testStepId,testStepResult} = testStepFinished;
        requireThat(!steps.has(testCaseStartedId));
        steps.set(testCaseStartedId,{step:testStepId,status:testStepResult.status});
      }
      if (testCaseFinished) {
        requireThat(active === testCaseFinished.testCaseStartedId && !finished.has(active));
        finished.set(active,testCaseFinished);
        active = undefined;
      }
    },
    outcomes(exercised) {
      requireThat([pickles,cases,starts,steps,finished].every(map=>map.size === names.length));
      const outcomes = new Map();
      for (const [key,start] of starts) {
        const test = cases.get(start.testCaseId);
        const tags = pickles.get(test?.pickleId);
        const id = tags?.[0]?.slice(1);
        requireThat(tags?.length === 1 && names.includes(id) && !outcomes.has(id));
        requireThat(start.attempt === 0 && finished.get(key)?.willBeRetried === false);
        const step = steps.get(key);
        requireThat(test.testSteps.length === 1 && test.testSteps[0].id === step?.step);
        const native = exercised.get(key);
        const status = step.status === "PASSED" ? "passed" : native ? "failed" : "not-run";
        requireThat(status === "not-run" ? native === undefined : native?.id === id && native.status === status);
        outcomes.set(id,{id,attempt:1,status});
      }
      return names.map(id=>outcomes.get(id));
    },
  };
}

/** A scenario measures its installed-case assertion only when Cucumber completes the step. */
export async function executeCandidateScenarios(checks, feature = featureFile) {
  const environment = {cwd:qa,stdout:sink(),stderr:sink(),env:{}};
  const {runConfiguration} = await loadConfiguration({file:false,provided:{
    paths:[feature],import:[join(qa,"steps/candidate.mjs")],retry:0,parallel:0,dryRun:false,publish:false,
  }},environment);
  supportLibrary ??= loadSupport(runConfiguration,environment);
  const support = await supportLibrary;
  const {withCandidateAssertions} = await import(stepModule);
  const trace = observeCucumber();
  const exercised = new Map();
  const assertions = Object.fromEntries(names.map(id=>[id,async () => {
    const key = trace.active();
    requireThat(key !== undefined && !exercised.has(key));
    exercised.set(key,{id,status:"failed"});
    await checks[id]();
    exercised.set(key,{id,status:"passed"});
  }]));
  const result = await withCandidateAssertions(assertions,()=>runCucumber({...runConfiguration,support},environment,trace.message));
  const outcomes = trace.outcomes(exercised);
  requireThat(result.success === outcomes.every(row=>row.status === "passed"));
  return outcomes;
}

// Imported offline probes can inspect only synthetic transports.
export function inspectCandidate(consumer, version, mode, env, configEnv, rows) {
  requireThat(mode === "rehearsal");
  return inspectInstalled(consumer,version,mode,env,configEnv,rows);
}

async function inspectInstalled(consumer, version, mode, env, configEnv, rows) {
  const bin = join(consumer,"node_modules/.bin/muster"), root = join(consumer,"node_modules",packageName);
  requireThat(success(bin,["--version"],consumer,env) === version);
  const fixture = path => join(root,path);
  const run = (index,args,extra={}) => {
    const result = child(bin,["--json",...args],consumer,{...env,...extra});
    rows[index].nativeExit = result.code;
    return result;
  };
  const checks = [
    () => {
      const result = run(0,["check",fixture("souls/voice-frontdesk/Soul.md")]);
      const value = JSON.parse(result.out);
      requireThat(result.code === 0 && value.ok === true && value.mode === "strict" && value.soul_id === "dev.garrison-hq.voice-frontdesk" &&
        Array.isArray(value.errors) && value.errors.length === 0);
      return {nativeExit:0};
    },
    () => {
      const result = run(1,["check",fixture("cts/fixtures/minimal/missing_mandatory/Soul.md")]);
      const value = JSON.parse(result.out);
      requireThat(result.code === 1 && value.ok === false && value.mode === "strict" &&
        value.soul_id === "org.example.cts.minimal.missing-mandatory" && value.errors.some(e => e.path === "voice" &&
        e.section === "Appendix E" && e.message === "must have required property 'voice'"));
      return {nativeExit:1};
    },
    () => {
      const manifest = fixture("cts/manifest.yaml");
      const expected = parse(readFileSync(manifest,"utf8")).map(k=>k.id);
      const result = run(2,["cts","run",manifest]);
      const cases = JSON.parse(result.out);
      requireThat(result.code === 0 && expected.length > 0 && cases.length === expected.length &&
        cases.every((k,i)=>k.id === expected[i] && k.passed === true && k.mismatches.length === 0));
      return {nativeExit:0,cases:cases.length};
    },
    async () => {
      const config = settings(mode,configEnv);
      const manifest = parse(readFileSync(join(qa,"behave.yaml"),"utf8"));
      manifest.endpoint = {base_url:config.endpoint,model:config.model};
      const folder = mkdtempSync(join(consumer,"behavior-"));
      manifest.cases[0].soul = fixture("souls/voice-frontdesk/Soul.md");
      const path = join(folder,"manifest.yaml"), reports = join(folder,"reports"), observation = join(folder,"dispatch");
      writeFileSync(path,stringify(manifest),{mode:0o600});
      const result = run(3,["behave","run",path,"--max-requests","1","--report",reports], {
        NODE_OPTIONS:"--import="+pathToFileURL(join(qa,"controlled-fetch.mjs")).href,
        SMOKE_OBSERVATION:observation, SMOKE_CHAT_URL:config.endpoint+"/chat/completions", SMOKE_TRANSPORT:config.transport, SMOKE_EXPECTED_MODEL:config.model,
        MUSTER_API_KEY:config.key,
      });
      const files = readdirSync(reports);
      requireThat(files.length === 1 && files[0].endsWith(".json") && readFileSync(observation,"utf8") === "received");
      const report = json(join(reports,files[0]));
      // Resolve the public export in the installed consumer instead of importing source-tree code.
      const validation = child(process.execPath,["--input-type=module","-e",
        'import {validateReport} from "@ocelle/muster/report/validate"; import {readFileSync} from "node:fs"; process.exitCode = validateReport(JSON.parse(readFileSync(process.argv[1]))).valid ? 0 : 1;',
        join(reports,files[0])],consumer,env);
      requireThat(validation.code === 0);
      return graded(result.code,JSON.parse(result.out),report,version);
    },
  ];
  const observed = new Map();
  const assertions = Object.fromEntries(checks.map((check,index)=>[names[index],async () => {
    observed.set(names[index],await check());
  }]));
  const scenarios = await executeCandidateScenarios(assertions);
  for (const [i,scenario] of scenarios.entries()) {
    if (scenario.status === "passed") Object.assign(rows[i],observed.get(scenario.id),{status:"passed"});
    if (scenario.status === "failed") Object.assign(rows[i],{status:"failed",reason:"assertion-failed"});
  }
  return scenarios;
}

export function observationSha256(row) {
  const observation = [row.name,row.status,row.nativeExit ?? null,row.cases ?? null,
    row.grade ?? null,row.words ?? null,row.limit ?? null,row.reason ?? null];
  return createHash("sha256").update(JSON.stringify(observation),"utf8").digest("hex");
}

export function emitEvidence(dir, facts) {
  const failure = facts.rows.filter(r=>r.status === "failed").length;
  const skipped = facts.rows.filter(r=>r.status === "skipped").length;
  const cases = facts.rows.map((r,index) => {
    requireThat(r.name === names[index]);
    const child = r.status === "failed" ? '<failure message="Smoke assertion failed"/>' :
      r.status === "skipped" ? "<skipped/>" : "";
    return `  <testcase classname="MusterReleaseSmoke" name="${r.name}"><properties><property name="observation-sha256" value="${observationSha256(r)}"/></properties>${child}</testcase>`;
  });
  const xml = `<testsuite name="MusterReleaseSmoke" timestamp="${facts.started}" tests="4" failures="${failure}" skipped="${skipped}">\n${cases.join("\n")}\n</testsuite>\n`;
  writeFileSync(join(dir,"cases.xml"),xml);
  writeFileSync(join(dir,"smoke.json"),JSON.stringify(facts,null,2)+"\n");
}

async function main(args) {
  const {values} = parseArgs({args,options:Object.fromEntries(["source-sha","version","store-dir","evidence","mode","mutation","candidate-dir"].map(k=>[k,{type:"string"}]))});
  const sha = values["source-sha"], version = values.version, mode = values.mode;
  const mutation = values.mutation ?? "none";
  requireThat(typeof sha === "string" && /^[a-f0-9]{40}$/.test(sha) &&
    typeof version === "string" && /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version) &&
    ["controlled","rehearsal"].includes(mode) && values["store-dir"] && values.evidence &&
    (mutation === "none" || (mode === "rehearsal" && mutation === regression)));
  const output = resolve(values.evidence), store = resolve(values["store-dir"]);
  mkdirSync(output,{mode:0o700});
  const facts = {schema:"muster-release-smoke/v1",source:sha,version,mode,mutation,started:new Date().toISOString(),
    commands:["check frontdesk","check missing_mandatory","cts run packaged manifest","behave run single verbosity case"],
    rows:names.map(name=>({name,status:"skipped"})),
    scenarios:names.map(id=>({id,attempt:null,status:"not-run"})),ok:false};
  const {GITHUB_RUN_ID:run,GITHUB_RUN_ATTEMPT:attempt} = process.env;
  if (/^[1-9]\d*$/.test(run ?? "") && /^[1-9]\d*$/.test(attempt ?? "")) Object.assign(facts,{run,attempt});
  const temp = mkdtempSync(join(tmpdir(),"muster-smoke-"));
  try {
    if (mode === "controlled") {
      const {controlledSource} = await import("./release-guard.mjs");
      controlledSource(JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH,"utf8")),process.env,sha,version);
      facts.run = process.env.GITHUB_RUN_ID;
      facts.attempt = process.env.GITHUB_RUN_ATTEMPT;
    }
    const env = {PATH:process.env.PATH,HOME:temp,CI:"true",npm_config_offline:"true",npm_config_userconfig:join(temp,"empty.npmrc")};
    const retain=values["candidate-dir"];
    const {consumer,integrity,tarball} = prepare(process.cwd(),temp,sha,version,store,env,mutation,
      mode==="controlled" || Boolean(retain && mutation==="none"));
    facts.integrity = integrity;
    if (process.env.GITHUB_OUTPUT) writeFileSync(process.env.GITHUB_OUTPUT,`integrity=${integrity}\n`,{flag:"a"});
    facts.scenarios = await inspectInstalled(consumer,version,mode,env,process.env,facts.rows);
    if (retain) {
      const bytes=readFileSync(tarball);
      requireThat("sha512-"+createHash("sha512").update(bytes).digest("base64")===integrity);
      mkdirSync(retain,{mode:0o700});
      writeFileSync(join(retain,"candidate.tgz"),bytes,{flag:"wx",mode:0o600});
    }
    facts.ok = facts.rows.every(row=>row.status === "passed");
  } catch { facts.reason = "candidate-preparation-failed"; }
  finally { rmSync(temp,{recursive:true,force:true}); emitEvidence(output,facts); }
  return facts.ok ? 0 : 1;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { process.exitCode = await main(process.argv.slice(2)); }
  catch { console.error("Invalid release smoke invocation or evidence destination"); process.exitCode = 2; }
}
