import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { runCli } from "../../src/cli/index.js";
import { mcnemarMidP, tangoScoreCI } from "../../src/core/behavioral/stats/paired.js";
import { compareBehavioralEvidence } from "../../src/core/report/diff.js";
import type { ReportV1 } from "../../src/core/report/types.js";

let directory: string;
beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), "muster-diff-stats-"));
  for (const name of ["MUSTER_API_KEY", "OPENAI_API_KEY", "MUSTER_ENDPOINT", "MUSTER_MODEL"]) vi.stubEnv(name, undefined);
  vi.stubGlobal("fetch", () => { throw new Error("Offline test"); });
});
afterEach(async () => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  await rm(directory, { recursive: true, force: true });
});

async function saved(args: string[], label: string) {
  const target = join(directory, label);
  const stderr: string[] = [];
  const code = await runCli([...args, "--report", target, "--report-include-model"], {
    out: () => {}, err: message => stderr.push(message),
  });
  expect(code, stderr.join(" ")).toBeLessThan(2);
  return JSON.parse(await readFile(join(target, (await readdir(target))[0]!), "utf8")) as ReportV1;
}

async function selection(base: boolean[], head: boolean[], repeated = false) {
  const scenarios = base.map((_, i) => join(directory, "scenario-" + i + ".json"));
  await Promise.all(scenarios.map((path, i) => writeFile(path, JSON.stringify({
    id: "scenario-" + i, scenario: repeated ? "One repeated question" : "Question " + i, expectedAxis: "abstain", runs: 1, pass_threshold: 1,
  }))));
  const manifest = join(directory, "manifest.json");
  await writeFile(manifest, JSON.stringify({ cases: [{
    id: "selection", toolsFilePath: resolve("examples/tools/TOOLS.md"), selectionScenarioPaths: scenarios,
  }] }));
  vi.stubEnv("MUSTER_ENDPOINT", "http://synthetic.invalid/v1");
  vi.stubEnv("MUSTER_MODEL", "offline-tool-model");
  async function produce(outcomes: boolean[], label: string) {
    let calls = 0;
    const payloads = new Set<string>();
    vi.stubGlobal("fetch", async (_input: unknown, init: RequestInit) => {
      payloads.add(String(init.body));
      return Response.json({ choices: [{ message: {content:"answer", tool_calls:
      outcomes[calls++] ? [] : [{type:"function",function:{name:"list_files",arguments:"{}"}}],
    } }] });
    });
    const result = await saved(["tools", "run", manifest], label);
    expect(calls).toBe(outcomes.length);
    expect(payloads.size).toBe(repeated ? 1 : outcomes.length);
    return result;
  }
  return [await produce(base, "base"), await produce(head, "head")] as const;
}

it("compares actual ordered one-repeat Tools selection observations in both directions", async () => {
  const base = Array.from({length:16}, (_, i) => i < 13);
  const head = base.map((_, i) => i === 0 || i === 15);
  const [a,b] = await selection(base,head);
  const suite = a.suites[0]!;
  expect(suite.binding!.executions).toEqual([{caseIndex:0,method:"live",models:[{role:"subject",requestedModel:"offline-tool-model"}]}]);
  expect(suite.binding!.artifacts.filter(x => x.role === "fixture")).toHaveLength(16);
  const observed = suite.cases[0]!.evidence;
  if (observed.layer !== "tools") throw new Error("Missing Tools trials");
  expect(observed.trials!.map(t => t.measurements?.find(m => m.name === "run")?.subject))
    .toEqual(base.map((_,i) => "scenario-" + i));
  const row = compareBehavioralEvidence([a],[b])[0]!;
  const pairs = base.map((armB,i) => ({armA:head[i]!, armB}));
  expect(row).toMatchObject({outcome:"inconclusive",mode:"paired",statistics:{
    bothPass:1,bothFail:2,headOnlyPass:1,baseOnlyPass:12,pValue:mcnemarMidP(pairs).pValue,
    interval:tangoScoreCI(pairs),
    mdeReason:"distinct-stimuli-not-observable-in-saved-report",
  }});
  expect(compareBehavioralEvidence([b],[a])[0]).toMatchObject({outcome:"inconclusive",statistics:{headOnlyPass:12,baseOnlyPass:1}});
  expect(compareBehavioralEvidence([a],[a])[0]).toMatchObject({outcome:"inconclusive",statistics:{pValue:1}});
  const missing = structuredClone(b);
  delete missing.suites[0]!.binding!.executions![0]!.models;
  expect(compareBehavioralEvidence([a],[missing])[0]!.outcome).toBe("inconclusive");
  const reordered = structuredClone(b);
  const evidence = reordered.suites[0]!.cases[0]!.evidence;
  if (evidence.layer !== "tools") throw new Error("Expected Tools evidence");
  evidence.trials!.reverse();
  expect(compareBehavioralEvidence([a],[reordered])[0]).toMatchObject({mode:"unpaired",outcome:"inconclusive"});
  for (const change of ["file","stale","missing-case","errored","skipped","counts"] as const) {
    const changed = structuredClone(b);
    const suite = changed.suites[0]!;
    const item = suite.cases[0]!;
    const evidence = item.evidence;
    if (evidence.layer !== "tools") throw new Error("Expected Tools evidence");
    if (change === "file") suite.binding!.artifacts.find(x => x.role === "fixture")!.sha256 = "a".repeat(64);
    if (change === "stale") evidence.trials![0]!.measurements!.push({name:"stale",value:true});
    if (change === "missing-case") suite.cases = [];
    if (change === "errored") evidence.trials![0]!.status = "errored";
    if (change === "skipped") item.status = "skipped";
    if (change === "counts") evidence.trials!.pop();
    expect(compareBehavioralEvidence([a],[changed])[0],change).toMatchObject({mode:"unpaired",outcome:"inconclusive"});
  }
  for (const change of ["sampling","role","version","authority","fatal"] as const) {
    const changed = structuredClone(b);
    const binding = changed.suites[0]!.binding!;
    const models = binding.executions![0]!.models!;
    if (change === "sampling") models[0]!.sampling = {temperature:0.1};
    if (change === "role") models.push({role:"subject",requestedModel:"other"});
    if (change === "version") binding.toolVersion = "another";
    if (change === "authority") binding.ruleRevisions = [{ruleId:"tools/scoring",specVersion:"2"}];
    if (change === "fatal") changed.exitCode = 2;
    const comparison = compareBehavioralEvidence([a],[changed])[0]!;
    expect(comparison.outcome,change).toBe("inconclusive");
    expect(comparison.confounders.length).toBeGreaterThan(0);
  }
});

it("uses recorded behave repetitions descriptively without independent-probe power", async () => {
  const root = "fixtures/cassettes/discrimination-control";
  const report = await saved(["behave","run",root + "/manifest.yaml","--cassette",root,"--replay"], "replayed");
  const row = compareBehavioralEvidence([report],[report])[0]!;
  expect(row).toMatchObject({mode:"paired",outcome:"inconclusive",statistics:{pValue:1}});
  expect(row.statistics).not.toHaveProperty("mde");
});

it("keeps a single weak Tools discordance inconclusive", async () => {
  const [a,b] = await selection([true,true,false], [true,false,false]);
  const row = compareBehavioralEvidence([a],[b])[0]!;
  expect(row).toMatchObject({mode:"paired",outcome:"inconclusive",statistics:{headOnlyPass:0,baseOnlyPass:1}});
  expect(row.statistics!.pValue).toBeGreaterThan(0.05);
});

it("renders Skills aggregate trigger counts and memory means without cross-run binary trials", async () => {
  const root = "fixtures/cassettes/skills";
  const skills = await saved(["skills","run",root + "/manifest.yaml","--cassette",root + "/recording","--replay"], "skills");
  const groups = compareBehavioralEvidence([skills],[skills]);
  expect(groups.length).toBeGreaterThan(0);
  for (const row of groups) {
    expect(row).toMatchObject({mode:"unpaired",outcome:"inconclusive",base:{metric:"trigger-rate"}});
    expect(row.base).not.toHaveProperty("passed");
    expect(row).not.toHaveProperty("statistics");
  }
  expect(groups.some(row => row.base && "totalRuns" in row.base && (row.base.totalRuns ?? 0) > 0)).toBe(true);
  const memory = JSON.parse(await readFile("fixtures/report/memory-utilization.json","utf8")) as ReportV1;
  const means = compareBehavioralEvidence([memory],[memory]);
  expect(means.length).toBeGreaterThan(0);
  expect(means.every(row => row.mode === "unpaired" && row.base && "metric" in row.base && row.base.metric === "mean-probe-pass-rate")).toBe(true);
});

it("keeps strong discordance descriptive when distinct scenario files sent one identical request", async () => {
  const base = Array.from({length:16}, (_, i) => i < 13);
  const head = base.map((_, i) => i === 0 || i === 15);
  const [a,b] = await selection(base,head,true);
  const row = compareBehavioralEvidence([a],[b])[0]!;
  expect(row).toMatchObject({mode:"paired",outcome:"inconclusive", statistics:{
    interpretation:"descriptive-only", headOnlyPass:1,baseOnlyPass:12,
    mdeReason:"distinct-stimuli-not-observable-in-saved-report",
  }});
  expect(row.statistics).not.toHaveProperty("mde");
  for (const unsafe of ["/workspace/private/model","D:\\private\\model","../../private/model","org/../model","https://private.invalid/v1","[redacted]"]) {
    for (const source of [a,b]) source.suites[0]!.binding!.executions![0]!.models![0]!.requestedModel = unsafe;
    const comparison = compareBehavioralEvidence([a],[b])[0]!;
    expect(JSON.stringify(comparison)).not.toContain(unsafe);
    expect(comparison.headSettings.models[0]!.requestedModel).toBeNull();
    expect(comparison.confounders).toContain("model-change-cannot-be-ruled-out");
  }
});
