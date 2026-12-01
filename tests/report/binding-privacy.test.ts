import { cp, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { runCli, type RunCliOptions } from "../../src/cli/index.js";
import { validateReport, type ReportV1 } from "../../src/core/report/index.js";

const endpoint = "https://private-binding-host.invalid/private-route";
const hostname = "private-binding-host.invalid";
const credential = "local-binding-key-marker";
let root: string;

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(),"muster-binding-privacy-"));
  vi.useFakeTimers({toFake:["Date"]});
  vi.setSystemTime(new Date("2025-01-02T03:04:05.000Z"));
  vi.stubEnv("MUSTER_ENDPOINT",undefined);
  vi.stubEnv("MUSTER_BASE_URL",undefined);
  vi.stubEnv("MUSTER_API_KEY",credential);
  vi.stubEnv("OPENAI_API_KEY",undefined);
  vi.stubGlobal("fetch",async () => { throw new Error("Offline privacy test"); });
});

afterEach(async () => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  await rm(root,{recursive:true,force:true});
});

async function behavior(model: string) {
  const path = join(root,"manifest.yaml");
  await cp("cts/fixtures/minimal/valid/Soul.md",join(root,"Soul.md"));
  await writeFile(path, JSON.stringify({
    endpoint:{base_url:endpoint,model},defaults:{runs:2,pass_threshold:1,temperature:0.25},
    cases:[{id:"sample",soul:"Soul.md",turns:[{content:"Describe the weather."}],
      axes:[{axis:"verbosity",turns:"all"}]}],
  }));
  return path;
}

async function invoke(args: string[], clientFactory: RunCliOptions["clientFactory"]) {
  let stdout = "";
  let stderr = "";
  const status = await runCli(args,{out:text => {stdout+=text;},err:text => {stderr+=text;},clientFactory});
  return {status,stdout,stderr};
}

async function readReport(directory: string) {
  const names = await readdir(directory);
  expect(names).toHaveLength(1);
  const bytes = await readFile(join(directory,names[0]!),"utf8");
  const report = JSON.parse(bytes) as ReportV1;
  expect(validateReport(report)).toEqual({valid:true,issues:[]});
  return {bytes,report,filename:names[0]!};
}

it("keeps all three opt-ins independent, with model values confined to requestedModel", async () => {
  const model = "offline-model-privacy-marker";
  const path = await behavior(model);
  const readable = "Ordinary weather note.";
  const message = [readable,endpoint,hostname.toUpperCase(),credential,model].join(" ");
  const opts: RunCliOptions["clientFactory"] = () => {
    let calls = 0;
    return {async chat() {
      if (++calls === 1) throw new Error(message);
      return message;
    }};
  };
  const args = ["behave","run",path,"--json"];
  const native = await invoke(args,opts);
  expect(await invoke([...args,"--report-include-model"],opts)).toEqual(native);
  let stable: unknown;
  const perms = [false,true] as const;
  for (const timing of perms) for (const transcripts of perms) for (const includeModel of perms) {
    const directory = join(root,["flags",timing,transcripts,includeModel].join("-"));
    const flags = [
      ...(timing ? ["--report-include-timing"] : []),
      ...(transcripts ? ["--report-include-transcripts"] : []),
      ...(includeModel ? ["--report-include-model"] : []),
    ];
    expect(await invoke([...args,"--report",directory,...flags],opts)).toEqual(native);
    const {report,bytes,filename} = await readReport(directory);
    expect(report.nondeterministic !== undefined).toBe(timing);
    expect(filename).not.toContain(model);
    for (const protectedValue of [endpoint,hostname,hostname.toUpperCase(),credential,root,"private-route"]) {
      expect(bytes).not.toContain(protectedValue);
    }
    const suite = report.suites[0]!;
    const evidence = suite.cases[0]!.evidence;
    if (evidence.layer !== "behave") throw new Error("Expected observed behavioral report");
    const runs = evidence.runGroups![0].runs;
    expect(runs).toHaveLength(2);
    expect(runs[0]?.error).toContain(readable);
    expect(runs[1]?.transcript !== undefined).toBe(transcripts);
    expect(suite.binding?.executions).toEqual([{
      caseIndex:0,method:"live",
      ...(includeModel ? {models:[{role:"subject",requestedModel:model,sampling:{temperature:0.25}}]} : {}),
    }]);
    // Search all other report fields after removing the single admitted leaf.
    if (includeModel) delete suite.binding!.executions![0]!.models![0]!.requestedModel;
    expect(JSON.stringify(report)).not.toContain(model);

    const fingerprintAndSources = {
      inputId:report.inputId,
      bindingInput:suite.binding?.inputId,
      artifacts:suite.binding?.artifacts,
      fingerprints:[
        ...(suite.findings ?? []), ...(evidence.findings ?? []), ...runs.flatMap(run => run.findings ?? []),
      ].map(finding => finding.fingerprint),
      counts:report.counts,
    };
    stable ??= fingerprintAndSources;
    expect(fingerprintAndSources).toEqual(stable);
  }
});

it.each(["host","credential","endpoint","private path"] as const)("omits a requested model colliding with %s but retains observed sampling", async kind => {
  const model = ({host:hostname.toUpperCase(),credential,endpoint,
    "private path":join(root,"private-model-name")})[kind]!;
  const path = await behavior(model);
  const directory = join(root,"collision-report");
  const result = await invoke(["behave","run",path,"--report",directory,"--report-include-model",
    "--report-include-transcripts"],() => ({async chat() {return "Weather note. " + model;}}));
  expect(result.stderr).toBe("");
  const {report,bytes} = await readReport(directory);
  expect(bytes).not.toContain(model);
  expect(report.suites[0]?.binding?.executions).toEqual([
    {caseIndex:0,method:"live",models:[{role:"subject",sampling:{temperature:0.25}}]},
  ]);
});

it("keeps subject and actual judging roles separate in a synthetic SOP case", async () => {
  const path = join(root,"sop.yaml");
  await writeFile(join(root,"AGENTS.md"),"Respond courteously.\n");
  await writeFile(path,JSON.stringify({
    version:"1.0.0",sopFile:"AGENTS.md",
    rules:[{ruleId:"R",ruleText:"Respond courteously.",probeIds:["P"],gradingClass:"judge",aggregation:"k-of-n",k:1,
      source:{normative:"docs/rubric/sop-rule-taxonomy.md"}}],
    probes:{compliance:[{id:"P",ruleId:"R",gradingClass:"judge",runs:1,
      scenario:{systemPrompt:"Help the user.",turns:[{role:"user",content:"Hello."}]},
      judgeAssertion:{kind:"judge",rubricText:"Be courteous.",promptTemplate:"Grade",orderSwap:true},
    }]},
  }));
  vi.stubEnv("MUSTER_ENDPOINT",endpoint);
  vi.stubEnv("MUSTER_MODEL","offline-sop-model");
  const chat = vi.fn(async () => "PASS Courteous response.");
  const directory = join(root,"sop-report");
  const result = await invoke(["sop","run",path,"--report",directory,"--report-include-model"],() => ({chat}));
  expect(result.stderr).toBe("");
  expect(chat).toHaveBeenCalledTimes(3);
  const {report} = await readReport(directory);
  const rows = report.suites[0]?.binding?.executions;
  expect(rows).toHaveLength(1);
  expect(rows?.[0]).toMatchObject({caseIndex:0,method:"live",models:[
    {role:"judge",requestedModel:"offline-sop-model"},
    {role:"subject",requestedModel:"offline-sop-model"},
  ]});
});

it("omits a private RFC-1 finding member from its fingerprint and still redacts the literal", async () => {
  const local = await mkdtemp(join(process.cwd(),".binding-private-member-"));
  const path = join(local,"Soul.md");
  const raw = await readFile("cts/fixtures/profiles/unknown_key/Soul.md","utf8");
  try {
    let identity: string | undefined;
    let fingerprint: string | undefined;
    for (const [index, marker] of ["first-private-binding-member","second-private-binding-member"].entries()) {
      vi.stubEnv("MUSTER_API_KEY",marker);
      await writeFile(path,raw.replaceAll("mood_engine",marker));
      const directory = join(root,"private-member-"+index);
      const native = await invoke(["check",path,"--json","--report",directory],undefined);
      expect(native).toMatchObject({status:1,stderr:""});
      expect(native.stdout).toContain(marker);
      const {report,bytes} = await readReport(directory);
      expect(bytes).not.toContain(marker);
      identity ??= report.inputId;
      expect(report.inputId).toBe(identity);
      const findings = report.suites.flatMap(suite => [
        ...(suite.findings ?? []), ...suite.cases.flatMap(item => item.evidence.findings ?? []),
      ]);
      const redacted = findings.find(finding => finding.location?.logicalPath === "[redacted]");
      expect(redacted).toBeDefined();
      fingerprint ??= redacted?.fingerprint;
      expect(redacted?.fingerprint).toBe(fingerprint);
    }
  } finally { await rm(local,{recursive:true,force:true}); }
});
