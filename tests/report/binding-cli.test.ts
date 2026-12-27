import { createHash } from "node:crypto";
import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { reportFixtureInputs } from "../../scripts/generate-report-fixtures.mjs";
import { runCli, type RunCliOptions } from "../../src/cli/index.js";
import { canonicalJson } from "../../src/core/canonical-json.js";
import { validateReport, type ReportV1 } from "../../src/core/report/index.js";

const sha256 = (bytes: Buffer | string) => createHash("sha256").update(bytes).digest("hex");
const environment = [
  "MUSTER_ENDPOINT", "MUSTER_BASE_URL", "MUSTER_MODEL", "MUSTER_API_KEY", "OPENAI_API_KEY",
  "MUSTER_A2A_ENDPOINT", "MUSTER_A2A_TOKEN",
];
let root: string;

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(),"muster-binding-cli-"));
  vi.useFakeTimers({toFake:["Date"]});
  vi.setSystemTime(new Date("2025-01-02T03:04:05.000Z"));
  for (const key of environment) vi.stubEnv(key,undefined);
  vi.stubGlobal("fetch",async () => { throw new Error("Offline binding test"); });
});

afterEach(async () => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  await rm(root,{recursive:true,force:true});
});

async function invoke(args: readonly string[], runtime: Omit<RunCliOptions, "out" | "err"> = {}) {
  let stdout = "";
  let stderr = "";
  const status = await runCli([...args],{
    out:text => {stdout+=text;}, err:text => {stderr+=text;},
    clientFactory:() => ({async chat() {return "A deterministic sample response.";}}),
    skillsTriggerClientFactory:() => ({async chatWithTools() {return null;}}),
    ...runtime,
  });
  return {status,stdout,stderr};
}

async function sideFile(directory: string) {
  const names = await readdir(directory);
  expect(names).toHaveLength(1);
  const bytes = await readFile(join(directory,names[0]!));
  const report = JSON.parse(bytes.toString("utf8")) as ReportV1;
  expect(validateReport(report)).toEqual({valid:true,issues:[]});
  return {bytes,report,filename:names[0]!};
}

it.each(reportFixtureInputs)("binds the actual main input for %s without changing native output", async (group,args) => {
  const input = args[group === "check" ? 1 : 2]!;
  const flags = [...args,"--json"];
  const native = await invoke(flags);
  const directory = join(root,"bound");
  expect(await invoke([...flags,"--report",directory])).toEqual(native);
  const {report} = await sideFile(directory);
  const manifest = JSON.parse(await readFile("package.json","utf8")) as {name:string;version:string};
  expect(report).toMatchObject({toolName:manifest.name,toolVersion:manifest.version,exitCode:native.status});
  const suite = report.suites[0]!;
  expect(suite.binding).toMatchObject({
    inputId:report.inputId,toolName:manifest.name,toolVersion:manifest.version,
  });
  if (group === "claude-subagent" || group === "cursor-rules") {
    const files = group === "claude-subagent" ? ["first.md", "second.md"] : ["always.mdc","ignored.md","manual.mdc","nested/bad-globs.mdc"];
    const expected = await Promise.all(files.map(async filename => ({
      role: "checked-file", id: input + "/" + filename, sha256: sha256(await readFile(join(input, filename))),
    })));
    expect(suite.binding?.artifacts).toEqual(expected);
  } else {
    const primary = {role:group === "check" ? "checked-file" : "manifest",id:input,sha256:sha256(await readFile(input))};
    expect(suite.binding?.artifacts).toContainEqual(primary);
  }
  expect(suite.binding?.executions?.flatMap(execution => execution.models ?? []) ?? []).toEqual([]);
  if (group === "cts") {
    expect(suite.binding?.artifacts.some(artifact => artifact.id.includes("/merge/"))).toBe(false);
  }
  if (group === "tools") for (const id of ["examples/tools/mcp/current-tools.json","examples/tools/mcp/tools.pin.json"]) {
    expect(suite.binding?.artifacts).toContainEqual({role:"fixture",id,sha256:sha256(await readFile(id))});
  }
});

it("binds the changed input byte and re-identifies the changed external input by digest while keeping the output outside the input", async () => {
  const local = await mkdtemp(join(tmpdir(),".binding-input-"));
  vi.stubEnv("MUSTER_SOUL_ROOT",resolve(local));
  const file = join(local,"Soul.md");
  const reports = join(root,"stable-output");
  try {
    const raw = await readFile("cts/fixtures/minimal/missing_mandatory/Soul.md");
    const id = "rfc1:external:Soul.md:"+sha256(raw);
    const args = ["check",file,"--json","--report",reports];
    await writeFile(file,raw);
    const firstNative = await invoke(args);
    const first = await sideFile(reports);
    expect(first.report.suites[0]?.binding).toMatchObject({
      method:"static", artifacts:[{id,role:"checked-file",sha256:sha256(raw)}],
    });
    expect(await invoke(args)).toEqual(firstNative);
    expect((await sideFile(reports)).bytes).toEqual(first.bytes);

    const edited = Buffer.concat([raw,Buffer.from("\n")]);
    const editedId = "rfc1:external:Soul.md:"+sha256(edited);
    await writeFile(file,edited);
    expect(await invoke(args)).toEqual(firstNative);
    const names = await readdir(reports);
    expect(names).toHaveLength(2);
    expect(names).toContain(first.filename);
    expect(await readFile(join(reports,first.filename))).toEqual(first.bytes);
    const secondName = names.find(name => name !== first.filename)!;
    const second = JSON.parse((await readFile(join(reports,secondName))).toString("utf8")) as ReportV1;
    expect(validateReport(second)).toEqual({valid:true,issues:[]});
    expect(second.inputId).toBe(editedId);
    expect(second.inputId).not.toBe(first.report.inputId);
    expect(second.suites[0]?.binding?.artifacts).toEqual([
      {id:editedId,role:"checked-file",sha256:sha256(edited)},
    ]);
    const fingerprints = (report: ReportV1) => report.suites.flatMap(suite =>
      [...(suite.findings ?? []), ...suite.cases.flatMap(item => item.evidence.findings ?? [])]
        .map(finding => finding.fingerprint));
    expect(fingerprints(first.report).length).toBeGreaterThan(0);
    // External inputs lose their location uri, so finding fingerprints fall back to the digest-keyed inputId.
    expect(fingerprints(second)).not.toEqual(fingerprints(first.report));
  } finally { await rm(local,{recursive:true,force:true}); }
});

it("binds the changed input byte while keeping the portable path and prior output ownership outside the input", async () => {
  // Restored project-identity case: the chdir seam pins io.cwd (index.ts:3417)
  // so the checked input is lexically inside the identity root and keeps a
  // stable project identity across content edits.
  const raw = await readFile("cts/fixtures/minimal/missing_mandatory/Soul.md");
  const local = await mkdtemp(join(tmpdir(),".binding-input-project-"));
  const startingCwd = process.cwd();
  const reports = join(root,"stable-output-project");
  try {
    process.chdir(local);
    vi.stubEnv("MUSTER_SOUL_ROOT",local);
    await writeFile(join(local,"Soul.md"),raw);
    const args = ["check","Soul.md","--json","--report",reports];
    const firstNative = await invoke(args);
    const first = await sideFile(reports);
    expect(first.report.suites[0]?.binding).toMatchObject({
      method:"static", artifacts:[{id:"Soul.md",role:"checked-file",sha256:sha256(raw)}],
    });
    expect(first.report.inputId).toBe("rfc1:project:Soul.md");
    expect(await invoke(args)).toEqual(firstNative);
    expect((await sideFile(reports)).bytes).toEqual(first.bytes);

    const edited = Buffer.concat([raw,Buffer.from("\n")]);
    await writeFile(join(local,"Soul.md"),edited);
    expect(await invoke(args)).toEqual(firstNative);
    const second = await sideFile(reports);
    expect(second.filename).toBe(first.filename);
    expect(second.report.inputId).toBe(first.report.inputId);
    expect(second.report.suites[0]?.binding?.artifacts).toEqual([
      {id:"Soul.md",role:"checked-file",sha256:sha256(edited)},
    ]);
    const fingerprints = (report: ReportV1) => report.suites.flatMap(suite =>
      [...(suite.findings ?? []), ...suite.cases.flatMap(item => item.evidence.findings ?? [])]
        .map(finding => finding.fingerprint));
    expect(fingerprints(first.report).length).toBeGreaterThan(0);
    expect(fingerprints(second.report)).toEqual(fingerprints(first.report));
  } finally {
    process.chdir(startingCwd);
    await rm(local,{recursive:true,force:true});
  }
});

it("uses final case indices for mixed static and live Skills cases with duplicate public IDs", async () => {
  const manifest = join(root,"skills.json");
  const skillDir = resolve("examples/skills/valid/weather-lookup");
  const querySetPath = resolve("examples/skills/trigger-queries/weather-skill-queries.yaml");
  const base = {id:"duplicate",skillDir,profile:"base"};
  await writeFile(manifest, JSON.stringify({cases:[
    {...base,type:"static",expectations:{ok:true}},
    {...base,type:"behavioral",querySetPath,runsPerQuery:1,threshold:0.5,isControl:false},
  ]}));
  vi.stubEnv("MUSTER_ENDPOINT","http://synthetic.invalid/v1");
  vi.stubEnv("MUSTER_MODEL","offline-routing");
  const settings = {skillsTriggerClientFactory:() => ({async chatWithTools() {return null;}})};
  const args = ["skills","run",manifest,"--json"];
  const directory = join(root,"skills");
  const native = await invoke(args,settings);
  const opted = [...args,"--report",directory,"--report-include-model"];
  expect(await invoke(opted,settings)).toEqual(native);
  const suite = (await sideFile(directory)).report.suites[0]!;
  expect(suite.cases.map(item => item.id)).toEqual(["duplicate","duplicate"]);
  expect(suite.binding?.method).toBeUndefined();
  expect(suite.binding?.executions).toEqual([
    {caseIndex:0,method:"static"},
    {caseIndex:1,method:"live",models:[{role:"subject",requestedModel:"offline-routing"}]},
  ]);
  const modelOff = join(root,"skills-skipped");
  vi.stubEnv("MUSTER_ENDPOINT",undefined);
  await invoke([...args,"--report",modelOff,"--report-include-model"],settings);
  const skipped = (await sideFile(modelOff)).report.suites[0]!;
  expect(skipped.cases[1]?.status).toBe("skipped");
  expect(skipped.binding?.method).toBe("static");
  expect(skipped.binding?.executions?.filter(row => row.caseIndex === 1) ?? []).toEqual([]);
});

it("distinguishes a first admitted failed Behave call from a zero-budget cut", async () => {
  const manifest = join(root,"behave.json");
  await cp("cts/fixtures/minimal/valid/Soul.md",join(root,"Soul.md"));
  await writeFile(manifest,JSON.stringify({
    endpoint:{base_url:"https://synthetic.invalid/v1",model:"offline-subject"},
    defaults:{runs:1,pass_threshold:1,temperature:0.25},
    cases:[{id:"sample",soul:"Soul.md",turns:[{content:"Describe the weather."}],
      axes:[{axis:"verbosity",turns:"all"}]}],
  }));
  const chat = vi.fn(async () => { throw new Error("Synthetic transport failure"); });
  const settings = {clientFactory:() => ({chat})};
  const args = ["behave","run",manifest,"--json","--report-include-model"];
  const denied = join(root,"zero-budget");
  expect((await invoke([...args,"--max-requests","0","--report",denied],settings)).status).toBe(2);
  expect(chat).not.toHaveBeenCalled();
  const cut = (await sideFile(denied)).report.suites[0]!;
  expect(cut.binding?.method).toBeUndefined();
  expect(cut.binding?.executions ?? []).toEqual([]);
  const dispatched = join(root,"attempt");
  expect((await invoke([...args,"--report",dispatched],settings)).status).toBe(2);
  expect(chat).toHaveBeenCalledTimes(1);
  const evidence = (await sideFile(dispatched)).report.suites[0]!.binding!;
  expect(evidence.method).toBe("live");
  expect(evidence.executions).toEqual([
    {caseIndex:0,method:"live",models:[{role:"subject",requestedModel:"offline-subject",sampling:{temperature:0.25}}]},
  ]);
});

it("keeps a missing input fatal without inventing read bytes or an execution", async () => {
  vi.stubEnv("MUSTER_SOUL_ROOT", root);
  const directory = join(root,"missing-report");
  const result = await invoke(["check",join(root,"missing.md"),"--json","--report",directory]);
  expect(result).toMatchObject({status:2,stdout:""});
  const {report} = await sideFile(directory);
  expect(report).toMatchObject({exitCode:2,counts:{total:0}});
  const suite = report.suites[0]!;
  expect(suite.binding?.artifacts).toEqual([]);
  expect(suite.binding?.method).toBeUndefined();
  expect(suite.binding?.executions ?? []).toEqual([]);
});

it("rejects combination with --plan before a dispatch or artifact write", async () => {
  const directory = join(root,"plan-report");
  const factory = vi.fn(() => ({async chat() {return "untouched";}}));
  const args = ["behave","run","examples/behave/manifest.yaml","--plan","--report-include-model"];
  for (const flags of [[],["--report",directory]]) {
    const result = await invoke([...args,...flags],{clientFactory:factory});
    expect(result).toMatchObject({status:2,stdout:""});
    expect(result.stderr).toMatch(/plan|report/i);
  }
  expect(factory).not.toHaveBeenCalled();
  await expect(readdir(directory)).rejects.toMatchObject({code:"ENOENT"});
});

it("binds each replay case to its selected cassette snapshots and ignores an unused sibling", async () => {
  const directory = join(root,"tape");
  await cp("fixtures/cassettes/skills/recording",directory,{recursive:true});
  const args = ["skills","run","fixtures/cassettes/skills/manifest.yaml","--cassette",directory,"--replay","--json"];
  const reportDir = join(root,"report");
  const deny = vi.fn(async () => { throw new Error("Replay reached a live transport"); });
  vi.stubGlobal("fetch",deny);
  const native = await invoke(args);
  expect(native.status).toBe(0);
  const capture = async () => {
    expect(await invoke([...args,"--report",reportDir,"--report-include-model"])).toEqual(native);
    return (await sideFile(reportDir)).report.suites[0]!;
  };
  const expectedDigest = async (id: string) => {
    const files = ["_suite-index.json",id+".json"].sort();
    const pairs = await Promise.all(files.map(async file => [file,sha256(await readFile(join(directory,file)))]));
    return sha256(canonicalJson(pairs));
  };
  const first = await capture();
  const recordedCases = ["weather-routing","forecast-routing"];
  for (const id of recordedCases) {
    const caseIndex = first.cases.findIndex(item => item.id === id);
    expect(caseIndex).toBeGreaterThanOrEqual(0);
    const row = first.binding?.executions?.find(item => item.caseIndex === caseIndex);
    const tape = JSON.parse(await readFile(join(directory,id+".json"),"utf8")) as {
      exchanges: {provenance:{model:string}}[];
    };
    expect(row).toMatchObject({
      method:"replay",cassetteSha256:await expectedDigest(id),
      models:[{role:"subject",requestedModel:tape.exchanges[0]!.provenance.model}],
    });
    expect(row?.models?.[0]).not.toHaveProperty("sampling");
  }
  await writeFile(join(directory,"unused.json"),'{"unused":true}');
  expect((await capture()).binding).toEqual(first.binding);

  const changed = join(directory,"weather-routing.json");
  await writeFile(changed,Buffer.concat([await readFile(changed),Buffer.from("\n")]));
  const after = await capture();
  const row = (suite: typeof first, id: string) => suite.binding?.executions?.find(item =>
    item.caseIndex === suite.cases.findIndex(kase => kase.id === id));
  expect(row(after,"weather-routing")?.cassetteSha256).toBe(await expectedDigest("weather-routing"));
  expect(row(after,"weather-routing")?.cassetteSha256).not.toBe(row(first,"weather-routing")?.cassetteSha256);
  expect(row(after,"forecast-routing")).toEqual(row(first,"forecast-routing"));
  expect(after.binding?.artifacts.some(artifact => basename(artifact.id) === "unused.json")).toBe(false);

  const caseFile = JSON.parse(await readFile(changed,"utf8")) as Record<string,unknown>;
  await writeFile(changed,JSON.stringify({...caseFile,exchanges:[]}));
  const stale = await invoke([...args,"--report",reportDir,"--report-include-model"]);
  expect(stale.status).toBe(1);
  const staleSuite = (await sideFile(reportDir)).report.suites[0]!;
  expect(row(staleSuite,"weather-routing")).toMatchObject({
    method:"replay",cassetteSha256:await expectedDigest("weather-routing"),
  });
  expect(row(staleSuite,"weather-routing")).not.toHaveProperty("models");
  expect(row(staleSuite,"forecast-routing")).toEqual(row(first,"forecast-routing"));
  expect(deny).not.toHaveBeenCalled();
});

it("reports Heartbeat methods by final sorted index and keeps a budget-cut suffix unobserved", async () => {
  const manifest = "fixtures/cassettes/heartbeat/manifest.json";
  vi.stubEnv("MUSTER_ENDPOINT","http://synthetic.invalid/v1");
  vi.stubEnv("MUSTER_MODEL","offline-heartbeat");
  const fetcher = vi.fn(async () => Response.json({choices:[{message:{content:"HEARTBEAT_OK"}}]}));
  vi.stubGlobal("fetch",fetcher);
  const args = ["heartbeat","run",manifest,"--json","--report-include-model"];
  const full = join(root,"heartbeat-full");
  await invoke([...args,"--report",full]);
  const suite = (await sideFile(full)).report.suites[0]!;
  expect(suite.cases.map(item => item.id)).toEqual([
    "hb-action","hb-idempotency","hb-interval","hb-quiet","hb-static",
  ]);
  expect(suite.binding?.method).toBeUndefined();
  expect(suite.binding?.executions).toEqual(suite.cases.map((kase,caseIndex) => {
    if (kase.id === "hb-static" || kase.id === "hb-interval") return {caseIndex,method:"static"};
    return {caseIndex,method:"live",models:[{role:"subject",requestedModel:"offline-heartbeat"}]};
  }));
  expect(fetcher).toHaveBeenCalledTimes(9);

  fetcher.mockClear();
  const partial = join(root,"heartbeat-cut");
  expect((await invoke([...args,"--report",partial,"--max-requests","1"])).status).toBe(2);
  const cut = (await sideFile(partial)).report.suites[0]!;
  expect(cut.cases[0]).toMatchObject({id:"hb-quiet",status:"errored"});
  expect(cut.binding?.executions).toEqual([
    {caseIndex:0,method:"live",models:[{role:"subject",requestedModel:"offline-heartbeat"}]},
  ]);
  expect(fetcher).toHaveBeenCalledTimes(1);
});

it("marks only Tools cases with actual selection requests as live", async () => {
  const path = join(root,"tools.json");
  const scenario = join(root,"weather.json");
  await writeFile(scenario,JSON.stringify({
    id:"forecast", scenario:"Describe today's weather.", expectedAxis:"abstain",runs:2,pass_threshold:1,
  }));
  await writeFile(path,JSON.stringify({cases:[
    {id:"local",toolsFilePath:resolve("examples/tools/TOOLS.md"),expect:"pass"},
    {id:"selection",toolsFilePath:resolve("examples/tools/TOOLS.md"),selectionScenarioPaths:[scenario]},
  ]}));
  vi.stubEnv("MUSTER_ENDPOINT","http://synthetic.invalid/v1");
  vi.stubEnv("MUSTER_MODEL","offline-tool-model");
  const fetcher = vi.fn(async () => Response.json({choices:[{message:{content:"Forecast noted.",tool_calls:[]}}]}));
  vi.stubGlobal("fetch",fetcher);

  const full = join(root,"tools-full");
  const args = ["tools","run",path,"--json","--report-include-model"];
  expect((await invoke([...args,"--report",full])).status).toBe(0);
  const evidence = (await sideFile(full)).report.suites[0]?.binding;
  expect(evidence?.method).toBeUndefined();
  expect(evidence?.executions).toEqual([
    {caseIndex:0,method:"static"},
    {caseIndex:1,method:"live",models:[{role:"subject",requestedModel:"offline-tool-model"}]},
  ]);
  expect(fetcher).toHaveBeenCalledTimes(2);

  fetcher.mockClear();
  const denied = join(root,"tools-denied");
  expect((await invoke([...args,"--report",denied,"--max-requests","0"])).status).toBe(2);
  const cut = (await sideFile(denied)).report.suites[0]!;
  expect(cut.cases[1]).toMatchObject({id:"selection",status:"errored"});
  expect(cut.binding?.method).toBe("static");
  expect(cut.binding?.executions?.filter(row => row.caseIndex === 1) ?? []).toEqual([]);
  expect(fetcher).not.toHaveBeenCalled();
});

it.each([true,false])("records only native CTS checks with valid first case: %s", async validFirst => {
  const valid = resolve("cts/fixtures/minimal/valid/Soul.md");
  const path = join(root,"cts.yaml");
  const cases = [
    ...(validFirst ? [{id:"graded",root:valid,mode:"strict",expect_ok:true}] : []),
    {id:"missing",root:join(root,"missing.md"),mode:"strict",expect_ok:true},
  ];
  const raw = Buffer.from(JSON.stringify(cases)+"\r\n");
  await writeFile(path,raw);
  const args = ["cts","run",path,"--json"];
  const native = await invoke(args);
  expect(native.status).toBe(1);
  const directory = join(root,"cts-report");
  expect(await invoke([...args,"--report",directory])).toEqual(native);
  const suite = (await sideFile(directory)).report.suites[0]!;
  expect(suite.cases.map(item => item.id)).toEqual(cases.map(item => item.id));
  expect(suite.binding?.artifacts).toContainEqual(expect.objectContaining({role:"manifest",sha256:sha256(raw)}));
  expect(suite.binding?.artifacts.some(artifact => artifact.id.includes("missing.md"))).toBe(false);
  expect(suite.binding?.method).toBe(validFirst ? "static" : undefined);
  expect(suite.binding?.executions ?? []).toEqual(validFirst ? [{caseIndex:0,method:"static"}] : []);
});

it("binds an external primary manifest to the consumed bytes when it changes during dispatch", async () => {
  const path = join(root,"external.json");
  await cp("cts/fixtures/minimal/valid/Soul.md",join(root,"Soul.md"));
  const original = Buffer.from(JSON.stringify({
    endpoint:{base_url:"https://synthetic.invalid/v1",model:"offline-subject"},
    defaults:{runs:1,pass_threshold:1},
    cases:[{id:"sample",soul:"Soul.md",turns:[{content:"Describe the weather."}],
      axes:[{axis:"verbosity",turns:"all"}]}],
  }));
  const changed = Buffer.concat([original,Buffer.from("\n")]);
  await writeFile(path,original);
  const args = ["behave","run",path,"--json"];
  const expectedDir = join(root,"expected");
  const native = await invoke([...args,"--report",expectedDir]);
  const expected = await sideFile(expectedDir);
  expect(expected.report.inputId).toBe("behave:external:external.json:"+sha256(original));

  const actualDir = join(root,"replaced");
  const chat = vi.fn(async () => {
    await writeFile(path,changed);
    return "A deterministic sample response.";
  });
  const result = await invoke([...args,"--report",actualDir],{clientFactory:() => ({chat})});
  expect(result).toEqual(native);
  expect(chat).toHaveBeenCalledTimes(1);
  expect(await readFile(path)).toEqual(changed);
  const actual = await sideFile(actualDir);
  expect(actual.report.inputId).toBe(expected.report.inputId);
  expect(actual.filename).toBe(expected.filename);
  expect(actual.bytes).toEqual(expected.bytes);
  expect(actual.report.suites[0]?.binding?.artifacts).toContainEqual({
    role:"manifest",id:actual.report.inputId,sha256:sha256(original),
  });
});

it.each([
  ["a literal dot segment","."],
  ["literal repeated separators",""],
  ["a literal parent segment in the fixture directory","nested/.."],
])("binds the consumed external Heartbeat manifest through %s", async (_label, segment) => {
  const fixture = "fixtures/cassettes/heartbeat";
  for (const name of ["HEARTBEAT.md","nothing-due.json","interval.json"]) {
    await cp(join(fixture,name),join(root,name));
  }
  await mkdir(join(root,"nested"));
  const input = join(root,"manifest.json");
  const nativeSpelling = root+"/"+segment+"/manifest.json";
  expect(nativeSpelling).not.toBe(input);
  expect(resolve(nativeSpelling)).toBe(input);
  const fixtureManifest = JSON.parse(await readFile(join(fixture,"manifest.json"),"utf8")) as {
    cases: {id:string; expectation: Record<string,unknown>}[];
  };
  const quiet = fixtureManifest.cases.find(item => item.id === "hb-quiet")!;
  const original = Buffer.from(JSON.stringify({cases:[
    {...quiet,expectation:{...quiet.expectation,runs:1}},
  ]}));
  const replaced = Buffer.concat([original,Buffer.from("\n")]);
  await writeFile(input,original);
  vi.stubEnv("MUSTER_ENDPOINT","http://synthetic.invalid/v1");
  vi.stubEnv("MUSTER_MODEL","offline-heartbeat");
  const response = () => Response.json({choices:[{message:{content:"HEARTBEAT_OK"}}]});
  vi.stubGlobal("fetch",async () => response());

  const reports = join(root,"ordinary");
  const native = await invoke(["heartbeat","run",input,"--json","--report",reports]);
  expect(native.status).toBe(0);
  const expected = await sideFile(reports);
  expect(expected.report.inputId).toBe("heartbeat:external:manifest.json:"+sha256(original));

  const fetcher = vi.fn(async () => {
    await writeFile(input,replaced);
    return response();
  });
  vi.stubGlobal("fetch",fetcher);
  const alternateReports = join(root,"alternate-spelling");
  expect(await invoke(["heartbeat","run",nativeSpelling,"--json","--report",alternateReports])).toEqual(native);
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(await readFile(input)).toEqual(replaced);
  const actual = await sideFile(alternateReports);
  expect(actual.report.inputId).toBe(expected.report.inputId);
  expect(actual.filename).toBe(expected.filename);
  expect(actual.bytes).toEqual(expected.bytes);
  expect(actual.report.suites[0]?.binding?.artifacts).toContainEqual({
    role:"manifest",id:expected.report.inputId,sha256:sha256(original),
  });
});
