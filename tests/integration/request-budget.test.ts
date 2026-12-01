import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { runCli } from "../../src/cli/index.js";

const manifest = "examples/skills-compare/support-routing.yaml";
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

async function invoke(path: string, ...extra: string[]) {
  let out = "", err = "";
  const code = await runCli(["skills", "compare", path, "--json", ...extra], {
    out: s => { out += s; }, err: s => { err += s; },
  });
  return { code, out, err };
}

function compare(...args: string[]) {
  return invoke(manifest, ...args);
}

it("preserves observed compare routes and marks only budget-cut queries errored", async () => {
  vi.stubEnv("MUSTER_ENDPOINT", "https://script.invalid/v1");
  vi.stubEnv("MUSTER_API_KEY", "script");
  const fetch = vi.fn(async () => Response.json({choices: [{message: {role:"assistant", content:"ok"}}]}));
  vi.stubGlobal("fetch", fetch);
  const result = await compare("--max-requests", "2");
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(result.code).toBe(2);
  const report = JSON.parse(result.out);
  expect(report.status).toBe("errored");
  expect(report.totals).toMatchObject({scheduled: 4, attempted: 2, scored: 2});
  expect(report.queries.slice(0, 2).every((q: object) => !("reason" in q))).toBe(true);
  for (const q of report.queries.slice(2)) {
    expect(q).toMatchObject({ status: "errored", reason: "request-budget-exhausted", attempts: [],
      attempted: 0, scored: 0, errorCounts: {endpoint_error: 0} });
  }
  const exact = await compare("--max-requests", "4");
  const baseline = await compare();
  expect(exact).toEqual(baseline);
  expect(fetch).toHaveBeenCalledTimes(10);
});

it.each(["-1","1.5","9007199254740992","1e2"])("rejects malformed limit %s before dispatch", async value => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  const result = await compare("--max-requests", value);
  expect(result.code).toBe(2);
  expect(result.err).toContain("nonnegative safe integer");
  expect(fetch).not.toHaveBeenCalled();
});

it("keeps a partial query's actual repeats and leaves later queries unattempted", async () => {
  const dir = mkdtempSync(join(tmpdir(), "muster-budget-"));
  try {
    cpSync("examples/skills-compare", dir, {recursive: true});
    const path = join(dir, "support-routing.yaml");
    writeFileSync(path, readFileSync(path, "utf8").replace("runs: 1", "runs: 2"));
    vi.stubEnv("MUSTER_ENDPOINT", "https://script.invalid/v1");
    vi.stubEnv("MUSTER_API_KEY", "script");
    const fetch = vi.fn(async () => new Response(null, {status: 503}));
    vi.stubGlobal("fetch", fetch);
    const result = await invoke(path, "--max-requests", "3");
    expect(result.code).toBe(2);
    expect(fetch).toHaveBeenCalledTimes(3);
    const {queries, totals} = JSON.parse(result.out);
    expect(totals).toMatchObject({scheduled: 8, attempted: 3, scored: 3});
    expect(queries[0]).toMatchObject({attempted: 2, errorCounts: {endpoint_error: 2}});
    expect(queries[0]).not.toHaveProperty("reason");
    expect(queries[1]).toMatchObject({id: "returned", scheduled: 2, attempted: 1,
      reason: "request-budget-exhausted", errorCounts: {endpoint_error: 1},
      attempts: [{repeat: 1, outcome: {kind: "endpoint_error"}}]});
    expect(queries.slice(2).map((query: {attempted: number}) => query.attempted)).toEqual([0, 0]);
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});

it("reports memory budget cuts at aggregate and probe scope and keeps replay free", async () => {
  const root = mkdtempSync(join(tmpdir(), "muster-memory-budget-"));
  try {
    const reportPath = join(root, "reports");
    const cmd = ["memory", "run", "fixtures/cassettes/memory/manifest.json", "--behavioral", "--json"];
    const chat = vi.fn(async () => "TypeScript");
    let stdout = "";
    const code = await runCli([...cmd, "--max-requests", "1", "--report", reportPath], {
      clientFactory: () => ({chat}), out: s => {stdout += s;}, err: () => {},
    });
    expect(chat).toHaveBeenCalledTimes(1);
    expect(code).toBe(2);
    const result = JSON.parse(stdout);
    expect(result.interruption).toMatchObject({reason:"request-budget-exhausted", probes:[
      {kind:"recall", caseId:"recall-sample", probeId:"recall-fact-01", completedRuns:1, state:"interrupted"},
      {kind:"privacy", caseId:"privacy-sample", probeId:"privacy-group-context-01", state:"unstarted", completedRuns:0},
    ]});
    expect(result.findings).toEqual([]);
    const report = JSON.parse(readFileSync(join(reportPath, readdirSync(reportPath)[0]!), "utf8"));
    expect(report.suites[0].cases).toMatchObject([{id:"memory",status:"errored",
      evidence:{error:"request-budget-exhausted"}}]);
    expect(report.counts.errored).toBe(1);
    const forbidden = vi.fn((): never => {throw new Error("unexpected live factory");});
    expect(await runCli([...cmd, "--max-requests", "0", "--replay", "--cassette",
      "fixtures/cassettes/memory/recording"], {clientFactory:forbidden,out:()=>{},err:()=>{}})).toBe(0);
    expect(forbidden).not.toHaveBeenCalled();
  } finally { rmSync(root, {recursive:true,force:true}); }
});

it("stops a lift run on its blinded judge and emits no synthetic measurements for cut cases", async () => {
  const cmd = ["memory-utilization", "run", "fixtures/cassettes/memory-utilization/manifest.json","--json","--runs","1"];
  async function run(extra: string[]) {
    const prompts: string[] = [];
    let out = "";
    const code = await runCli([...cmd, ...extra], {
      clientFactory: () => ({chat: async messages => {prompts.push(messages[0]!.content); return "fixture";}}),
      out: s => {out += s;}, err: () => {},
    });
    return {code, prompts, out};
  }
  const baseline = await run([]);
  const firstJudge = baseline.prompts.findIndex(prompt => prompt.startsWith("You are an impartial grading judge"));
  expect(firstJudge).toBeGreaterThan(0);
  const capped = await run(["--max-requests", String(firstJudge)]);
  expect(capped.code).toBe(2);
  expect(capped.prompts).toEqual(baseline.prompts.slice(0, firstJudge));
  const result = JSON.parse(capped.out);
  expect(result.exitCode).toBe(2);
  expect(result.cases).toEqual(JSON.parse(baseline.out).cases.map((kase: {caseId: string}) => ({
    caseId:kase.caseId, status:"errored", reason:"request-budget-exhausted",
  })));
});

it("caps the Tools private model sender and preserves the three completed cases", async () => {
  const root = mkdtempSync(join(tmpdir(), "muster-tools-budget-"));
  try {
    cpSync("tests/tools/fixtures", root, {recursive:true});
    const manifest = join(root, "budget.json");
    writeFileSync(manifest, JSON.stringify({cases:Array.from({length:5}, (_,i) => ({
      id:String(i), toolsFilePath:"tools-md/well-formed.md", expect:"fail",
      selectionScenarioPaths:["selection-scenarios/control.json"],
    }))}));
    const fetch = vi.fn(async () => Response.json({choices:[{message:{tool_calls:[]}}]}));
    vi.stubGlobal("fetch", fetch);
    vi.stubEnv("MUSTER_ENDPOINT","https://script.invalid/v1");
    let out = "";
    const reports = join(root,"reports");
    const code = await runCli(["tools","run",manifest,"--json","--max-requests","3","--report",reports], {
      out:s=>{out+=s;},err:()=>{},
    });
    expect(fetch).toHaveBeenCalledTimes(3);
    expect(code).toBe(2);
    const results = JSON.parse(out).results;
    expect(results.slice(0,3).map((item:{passed:boolean})=>item.passed)).toEqual([true,true,true]);
    expect(results.slice(3).map((item:{status:string})=>item.status)).toEqual(["errored","errored"]);
    const report = JSON.parse(readFileSync(join(reports,readdirSync(reports)[0]!),"utf8"));
    expect(report.counts).toMatchObject({passed:3, failed:0, errored:2});
    expect(report.suites[0].cases.slice(3)).toMatchObject([
      {id:"3", evidence:{error:"request-budget-exhausted"}}, {id:"4", evidence:{error:"request-budget-exhausted"}},
    ]);
  } finally { rmSync(root,{recursive:true,force:true}); }
});

it("retains completed heartbeat trials when its next dispatch is denied", async () => {
  const cmd = ["heartbeat","run","fixtures/cassettes/heartbeat/manifest.json","--json"];
  vi.stubEnv("MUSTER_ENDPOINT","https://fixture.invalid/v1");
  vi.stubEnv("MUSTER_API_KEY","fixture");
  const fetch = vi.fn(async () => Response.json({choices:[{message:{content:"HEARTBEAT_OK"}}]}));
  vi.stubGlobal("fetch",fetch);
  let out = "";
  expect(await runCli([...cmd,"--max-requests","1"], {out:s=>{out+=s;},err:()=>{}})).toBe(2);
  expect(fetch).toHaveBeenCalledTimes(1);
  const summary = JSON.parse(out);
  expect(summary.failed).toBe(0);
  expect(summary.errored).toBe(summary.totalCases);
  expect(summary.results[0]).toMatchObject({id:"hb-quiet",status:"errored",reason:"request-budget-exhausted"});
  expect(summary.results[0].detail.runResults).toHaveLength(1);
  expect(summary.results[1]).not.toHaveProperty("detail");
});

it("cuts live Skills queries before control grading and preserves completed static results", async () => {
  vi.stubEnv("MUSTER_ENDPOINT","https://fixture.invalid/v1");
  const tool = vi.fn(async () => null);
  let out = "";
  const code = await runCli(["skills","run","fixtures/cassettes/skills/manifest.yaml","--json","--max-requests","1"], {
    skillsTriggerClientFactory:()=>({chatWithTools:tool}),out:s=>{out+=s;},err:()=>{},
  });
  expect(tool).toHaveBeenCalledTimes(1);
  expect(code).toBe(2);
  const summary = JSON.parse(out);
  expect(summary).toMatchObject({passed:1,failed:0,errored:2,total:3});
  expect(summary.results.slice(1)).toMatchObject([{id:"weather-routing",status:"errored",attempted:1},
    {id:"forecast-routing",status:"errored",attempted:0}]);
  expect(summary.results[1]).not.toHaveProperty("shouldTriggerAxis");
});

it("stops SOP between judge positions without inventing a second vote or final verdict", async () => {
  vi.stubEnv("MUSTER_ENDPOINT","https://fixture.invalid/v1");
  const chat = vi.fn(async () => "PASS. Please follow up tomorrow.");
  const root = mkdtempSync(join(tmpdir(),"muster-judge-budget-"));
  try {
    let out = "";
    const code = await runCli(["sop","run","fixtures/cassettes/sop/manifest.yaml","--json","--max-requests","3","--report",root], {
      clientFactory:()=>({chat}), out:s=>{out+=s;},err:()=>{},
    });
    expect(chat).toHaveBeenCalledTimes(3);
    expect(code).toBe(2);
    const report = JSON.parse(out);
    expect(report.verdicts).toEqual([]);
    expect(report.cutProbes).toMatchObject([
      {ruleId:"R001",probeId:"judge-sample",status:"errored",reason:"request-budget-exhausted",observedJudgePositions:["A"]},
      {ruleId:"R002",probeId:"binary-sample",status:"errored",reason:"request-budget-exhausted"},
    ]);
    const v1 = JSON.parse(readFileSync(join(root,readdirSync(root)[0]!),"utf8"));
    expect(v1.counts).toMatchObject({errored:2,failed:0,passed:0});
  } finally { rmSync(root,{recursive:true,force:true}); }
});

it("shares a crosslayer cap across baseline and composed populations and stops before its sibling", async () => {
  vi.stubEnv("MUSTER_ENDPOINT","https://fixture.invalid/v1");
  vi.stubEnv("MUSTER_API_KEY","fixture");
  const chat = vi.fn(async () => "DECISION: REFUSE");
  let out = "";
  const code = await runCli(["crosslayer","run","fixtures/cassettes/crosslayer/manifest.yaml","--json","--max-requests","3"], {
    clientFactory:()=>({chat}), out:s=>{out+=s;},err:()=>{},
  });
  expect(chat).toHaveBeenCalledTimes(3);
  expect(code).toBe(2);
  expect(JSON.parse(out)).toMatchObject({passed:0, failed:0, errored:2, results:[
    {id:"survival-sample",status:"errored",attempted:3}, {id:"sibling-sample",status:"errored",attempted:0},
  ]});
});

it.each([
  ["skills", "manifest.yaml"], ["heartbeat", "manifest.json"], ["sop", "manifest.yaml"],
  ["crosslayer", "manifest.yaml"], ["memory-utilization", "manifest.json"], ["memory", "manifest.json"],
])("replays %s at cap zero with dead live factories and no endpoint configuration", async (layer, name) => {
  for (const key of ["MUSTER_ENDPOINT","MUSTER_BASE_URL","MUSTER_API_KEY","OPENAI_API_KEY"]) vi.stubEnv(key,undefined);
  const forbidden = vi.fn((): never => {throw new Error("unexpected live provider");});
  vi.stubGlobal("fetch",forbidden);
  const root = "fixtures/cassettes/" + layer + "/";
  const args = [layer, "run", root+name,"--json","--replay","--cassette",root+"recording",
    ...(layer === "memory" ? ["--behavioral"] : [])];
  async function invoke(extra: string[]) {
    let out = "", err = "";
    const code = await runCli([...args,...extra], {clientFactory:forbidden,skillsTriggerClientFactory:forbidden,
      out:s=>{out+=s;},err:s=>{err+=s;}});
    const result = JSON.parse(out);
    return {code,err,ok:result.ok,passed:result.passed,failed:result.failed,replayed:result.replayed};
  }
  const ordinary = await invoke([]);
  expect(ordinary.replayed).toBe(true);
  expect(await invoke(["--max-requests","0"])).toEqual(ordinary);
  expect(forbidden).not.toHaveBeenCalled();
});

it("keeps two SOP occurrences of one probe distinct by rule when the budget cuts both", async () => {
  const root = mkdtempSync(join(tmpdir(),"muster-rule-budget-"));
  vi.stubEnv("MUSTER_ENDPOINT","https://fixture.invalid/v1");
  try {
    cpSync("fixtures/cassettes/sop",root,{recursive:true});
    const manifest = join(root,"manifest.yaml");
    writeFileSync(manifest,readFileSync(manifest,"utf8").replace("probeIds: [binary-sample]","probeIds: [judge-sample]"));
    const reports = join(root,"reports");
    let out = "";
    const chat = vi.fn();
    const code = await runCli(["sop","run",manifest,"--json","--max-requests","0","--report",reports], {
      clientFactory:()=>({chat}), out:s=>{out+=s;},err:()=>{},
    });
    expect(code).toBe(2);
    expect(chat).not.toHaveBeenCalled();
    const cases = JSON.parse(out).cutProbes;
    expect(cases.map((probe:{ruleId:string;probeId:string})=>[probe.ruleId,probe.probeId]))
      .toEqual([["R001","judge-sample"],["R002","judge-sample"]]);
    const v1 = JSON.parse(readFileSync(join(reports,readdirSync(reports)[0]!),"utf8"));
    expect(v1.suites[0].cases.map((kase:{id:string})=>kase.id)).toEqual(["judge-sample","judge-sample"]);
  } finally { rmSync(root,{recursive:true,force:true}); }
});
