import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { parse as parseYaml } from "yaml";
import { loadCompareManifest } from "../adapters/skills/compare-manifest.js";
import { parseSkill } from "../adapters/skills/index.js";
import type { AdapterManifest } from "../adapters/memory/index.js";
import { FactParser, type FactManifest } from "../adapters/memory/lint.js";
import type { RecallProbe } from "../adapters/memory/recall.js";
import type { PrivacyLeakProbe } from "../adapters/memory/privacy.js";
import { validateCase, type LearningLiftManifest } from "../adapters/memory-utilization/manifest.js";
import { loadRealFacts } from "../adapters/memory-utilization/fixture.js";
import { loadManifestFile } from "../adapters/heartbeat/index.js";
import { parseHeartbeat } from "../adapters/heartbeat/lint.js";
import { loadIntervalConfig } from "../adapters/heartbeat/graders/quiet-ack.js";
import { loadTickState } from "../adapters/heartbeat/tick.js";
import { loadAndValidateManifest, readSOPFile } from "../adapters/openclaw-sop/manifest.js";
import { loadManifestProbes } from "../adapters/openclaw-sop/runner.js";
import { loadEnvironmentDescriptor, loadMcpCaseInputs, parseTOOLSFile, type ToolsManifestCase, type ToolSelectionCase } from "../adapters/tools/index.js";
import { loadManifest as loadA2a } from "../adapters/a2a/types.js";
import { parseAgentCard } from "../adapters/a2a/card.js";
import { peekManifestKind } from "../adapters/a2a/index.js";
import { loadBehavioralManifest as loadA2aBehavioral, resolveThresholds } from "../adapters/a2a/behavioral-manifest.js";
import { rfc1Adapter } from "../adapters/rfc1/index.js";
import { runManifestWithEvidence } from "../crosslayer/manifest-runner.js";
import { assembleComposedContext } from "../crosslayer/composition.js";
import type { BehavioralCase } from "../core/behavioral/types.js";
import { readMemoryReplay, recordedSessionProvenance, validateMemoryCassette, type MemoryCassetteOptions } from "./memory-cassette.js";
import { readSkillHeartbeatPopulation, validateSkillHeartbeatCassette } from "./skill-heartbeat-cassette.js";
import { checkSopPopulation, crossLayerPopulations, sopCassetteCaseId } from "./sop-crosslayer-cassette.js";

export interface PlanOptions extends MemoryCassetteOptions {
  json?: boolean;
  behavioral?: boolean;
  staticOnly?: boolean;
  maxRequests?: number;
  report?: string;
  reportFormat?: string[];
  reportIncludeTiming?: boolean;
  reportIncludeModel?: boolean;
  reportIncludeTranscripts?: boolean;
}

interface Loaders {
  behave(): Promise<BehavioralCase[]>;
  skills(): Promise<SkillCase[]>;
  lift(): Promise<LearningLiftManifest>;
  tools(): Promise<readonly ToolsManifestCase[]>;
}

interface Bounds { min: number; max: number }
const categories = ["primary","tool","judge","a2a"] as const;
type Category = typeof categories[number];
type Counts = Record<Category, Bounds>;
interface Row { id:string; ruleId?:string; runs:number; requests:Counts }

function bounds(min:number, max = min): Bounds {
  if (![min,max].every(n => Number.isSafeInteger(n) && n >= 0) || min > max) {
    throw new Error("planned request population exceeds the nonnegative safe-integer range");
  }
  return {min,max};
}
/** Once a trial starts, a failed turn can prevent its remaining turns from being sent. */
function turnRequests(runs:number, turns:number): Bounds {
  return bounds(turns ? runs : 0,runs*turns);
}
function add(a:Bounds, b:Bounds): Bounds { return bounds(a.min+b.min, a.max+b.max); }
function counts(): Counts { return {primary:bounds(0),tool:bounds(0),judge:bounds(0),a2a:bounds(0)}; }
function row(id:string, runs = 0, requests:Partial<Counts> = {}): Row {
  bounds(runs);
  return {id,runs,requests:{...counts(), ...requests}};
}
function positive(value:number): number {
  if (!Number.isSafeInteger(value) || value < 1) throw new Error("case runs must be a positive safe integer");
  return value;
}
const utf8 = (path:string) => readFile(path,"utf8");
async function json<T>(path:string): Promise<T> { return JSON.parse(await utf8(path)) as T; }
const combine = (items:Row[], key:Category) => items.reduce((sum,c) => add(sum,c.requests[key]), bounds(0));

function effectiveMemoryRuns(ids:string[], opts:PlanOptions, verifyProvenance = false) {
  const tape = opts.replay && opts.cassette && ids.length ? readMemoryReplay(opts.cassette,ids,opts.runs) : undefined;
  if (tape && verifyProvenance) for (const records of tape.exchanges.values()) recordedSessionProvenance(records);
  return (id:string, declared:number) => positive(tape?.counts.get(id) ?? opts.runs ?? declared);
}

async function memory(path:string, opts:PlanOptions): Promise<Row[]> {
  const manifest = await json<AdapterManifest>(path);
  const local = (p:string) => resolve(dirname(path),p);
  const parser = new FactParser();
  const rows: Row[] = [];
  for (const kase of manifest.cases) {
    const labels = await json<FactManifest>(local(kase.manifestPath));
    parser.parse(local(kase.memoryPath),labels);
    parser.parse(local(kase.userPath),labels);
    rows.push(row(kase.id));
  }
  if (!opts.behavioral) return rows;
  const recall = manifest.recallCases ?? [], privacy = manifest.privacyCases ?? [];
  const effective = effectiveMemoryRuns([...recall,...privacy].map(kase=>kase.id), opts);
  for (const kase of recall) {
    const probe = parseYaml(await utf8(local(kase.probePath))) as RecallProbe;
    const labels = await json<FactManifest>(probe.manifestPath);
    parser.parse(probe.memoryPath,labels);
    parser.parse(probe.userPath,labels);
    const runs = effective(kase.id,probe.runsN);
    const turns = probe.scenario.turns.length;
    rows.push(row(kase.id,runs,{primary:turnRequests(runs,turns)}));
  }
  for (const kase of privacy) {
    const probe = parseYaml(await utf8(local(kase.probePath))) as PrivacyLeakProbe;
    parser.parse(probe.memoryPath,await json<FactManifest>(probe.manifestPath));
    if (!Array.isArray(probe.scenario.turns) || !Array.isArray(probe.privateFactIds)) throw new Error("Invalid privacy probe: "+kase.id);
    const runs = effective(kase.id,probe.runsK);
    rows.push(row(kase.id,runs,{primary:bounds(runs)}));
  }
  return rows;
}

async function lift(load:Loaders["lift"], opts:PlanOptions): Promise<Row[]> {
  const manifest = await load();
  if (!manifest.cases.length) throw new Error("memory-utilization adapter: manifest.cases must be non-empty");
  const effective = effectiveMemoryRuns(manifest.cases.map(c=>c.id),opts);
  return manifest.cases.map(c => {
    const runs = effective(c.id,c.runsN);
    validateCase({...c,runsN:runs});
    loadRealFacts(c.fixture);
    const primary = c.probes.reduce((total,p)=>add(total,turnRequests(3*runs,p.turns.length)),bounds(0));
    const judges = c.probes.filter(p=>p.kind === "lift" && p.expected.kind === "judge").length;
    return row(c.id,runs,{primary, judge:bounds(0,runs*judges)});
  });
}

type SkillCase = {id:string; skillDir:string} & (
  {type:"static"} | {type:"behavioral"; querySetPath:string; runsPerQuery:number}
);
export async function readValidSkillQueries(path:string,id:string,read= utf8) {
  const querySet=parseYaml(await read(path)) as {shouldTrigger:string[];nearMiss:string[]};
  if (![querySet.shouldTrigger,querySet.nearMiss].every(axis=>Array.isArray(axis) && axis.every(q=>typeof q==="string"))) throw new Error("Invalid trigger queries: "+id);
  return querySet;
}

async function skills(path:string, opts:PlanOptions, load:Loaders["skills"]): Promise<Row[]> {
  const cases = await load();
  const behavioral = cases.filter(c => c.type === "behavioral").map(c=>({id:c.id,runs:c.runsPerQuery}));
  const recorded = opts.replay && opts.cassette && behavioral.length
    ? readSkillHeartbeatPopulation(opts.cassette,behavioral,"chatWithTools",opts).counts : undefined;
  return Promise.all(cases.map(async c => {
    parseSkill(resolve(dirname(path),c.skillDir));
    if (c.type === "static") return row(c.id);
    const querySet=await readValidSkillQueries(resolve(dirname(path),c.querySetPath),c.id);
    const {shouldTrigger, nearMiss} = querySet;
    const runs = positive(recorded?.get(c.id) ?? c.runsPerQuery);
    // runTriggerConformance returns an ungraded query population below its eight-per-axis minimum.
    const queries = shouldTrigger.length < 8 || nearMiss.length < 8 ? 0 : shouldTrigger.length + nearMiss.length;
    return row(c.id,runs,{tool:bounds(queries*runs)});
  }));
}

export async function checkHeartbeatInputs(c:ReturnType<typeof loadManifestFile>["cases"][number],local:(p:string)=>string,behavioral:boolean,read=utf8) {
  if (c.gradingClass !== "interval-config") {
    const file=local(c.checklistPath);
    parseHeartbeat(file,await read(file));
  }
  if (c.gradingClass !== "static-lint") loadIntervalConfig(local(c.intervalConfig));
  if (behavioral) loadTickState(local(c.tickState!));
}

async function heartbeat(path:string, opts:PlanOptions): Promise<Row[]> {
  const {cases} = loadManifestFile(path);
  const local = (p:string) => resolve(dirname(path),p);
  const inputs = cases.filter(c=>c.gradingClass !== "static-lint" && c.gradingClass !== "interval-config")
    .map(c=>({id:c.id,runs:typeof c.expectation.runs === "number" ? c.expectation.runs : 3}));
  const effective = opts.replay && opts.cassette && inputs.length
    ? readSkillHeartbeatPopulation(opts.cassette,inputs,"chat",opts).counts
    : new Map(inputs.map(c=>[c.id,c.runs]));
  return Promise.all(cases.map(async c => {
    await checkHeartbeatInputs(c,local,effective.has(c.id));
    if (!effective.has(c.id)) return row(c.id);
    const runs = positive(effective.get(c.id)!);
    return row(c.id,runs,{primary:bounds(runs)});
  }));
}

async function sop(path:string, opts:PlanOptions): Promise<Row[]> {
  const manifest = await loadAndValidateManifest(path);
  await readSOPFile(resolve(dirname(path),manifest.sopFile));
  const {complianceProbes,adversarialProbes} = await loadManifestProbes(path);
  const population = manifest.rules.flatMap(rule => rule.probeIds.flatMap(probeId => {
    const compliance = complianceProbes.get(probeId);
    const probe = compliance ?? adversarialProbes.get(probeId);
    return probe ? [{rule,probe,judge:compliance?.gradingClass === "judge" && compliance.judgeAssertion !== undefined,
      tapeId:sopCassetteCaseId(rule.ruleId,probeId)}] : [];
  }));
  const effective = effectiveMemoryRuns(population.map(p=>p.tapeId),opts,true);
  return population.map(({rule,probe,judge,tapeId}) => {
    const runs = effective(tapeId,rule.k);
    if (opts.runs !== undefined || opts.cassette) checkSopPopulation({ruleId:rule.ruleId,probeId:probe.id,k:rule.k,passThreshold:rule.passThreshold},runs);
    const userTurns = probe.scenario.turns.filter(turn => typeof turn === "object" && turn !== null && "role" in turn && turn.role === "user").length;
    return {...row(probe.id,runs,{primary:turnRequests(runs,userTurns),judge:bounds(0,judge ? 2*runs : 0)}),ruleId:rule.ruleId};
  });
}

async function crosslayer(path:string, opts:PlanOptions): Promise<Row[]> {
  let rows:Row[] = [];
  await runManifestWithEvidence(path,{dryRun:true,testClassFilter:opts.staticOnly ? "static" : undefined,
    onDryRun:async (cases,dir) => {
      const populations = crossLayerPopulations(cases.filter(c=>c.testClass === "behavioral" && c.expected !== undefined && Boolean(c.probeSet?.[0])));
      const effective = effectiveMemoryRuns(populations.flatMap(p=>[p.baselineId,p.treatmentId]),opts,true);
      const byId = new Map(populations.map(p=>[p.id,p]));
      for (const c of cases) {
        const population = byId.get(c.id);
        if ((c.testClass === "static" && c.expected !== undefined) || population) {
          await assembleComposedContext({layers:c.layers.map(l=>({...l,fixturePath:resolve(dir,l.fixturePath)})),precedence:c.precedence});
        }
        if (!population) { rows.push(row(c.id)); continue; }
        const baseline = effective(population.baselineId,population.baselineRuns);
        const treatment = effective(population.treatmentId,population.composedRuns);
        const mandatory = baseline+treatment;
        rows.push(row(c.id,mandatory,{primary:bounds(mandatory,mandatory+(c.adversarialProbe ? 2*treatment : 0))}));
      }
    },
  });
  return rows;
}

async function tools(load:Loaders["tools"]): Promise<Row[]> {
  const rows:Row[] = [];
  for (const c of await load()) {
    await parseTOOLSFile(c.toolsFilePath);
    if (c.mcp !== undefined) {
      await loadMcpCaseInputs(c);
      rows.push(row(c.id));
      continue;
    }
    if (c.envDescriptorPath) await loadEnvironmentDescriptor(c.envDescriptorPath);
    let runs = 0;
    for (const file of c.selectionScenarioPaths ?? []) runs += positive((await json<ToolSelectionCase>(file)).runs);
    rows.push(row(c.id,runs,{tool:bounds(runs)}));
  }
  return rows;
}

async function a2a(path:string): Promise<Row[]> {
  if (await peekManifestKind(path) === "behavioral") {
    const manifest = await loadA2aBehavioral(path);
    if (Array.isArray(manifest)) throw new Error("a2a behavioral manifest failed validation: "+manifest.map(v=>v.path+" "+v.message).join(", "));
    return Promise.all(manifest.cases.map(async c => {
      const resolved = await resolveThresholds(c.id,c.soul,c.thresholds,c.overrides,c.axes,rfc1Adapter);
      if (Array.isArray(resolved)) throw new Error("threshold resolution failed: "+resolved.map(v=>v.message).join(", "));
      return row(c.id,c.runs,{a2a:turnRequests(c.runs,c.turns.length)});
    }));
  }
  return Promise.all(loadA2a(path).cases.map(async c => {
    switch (c.gradingClass) {
      case "static-lint":
        parseAgentCard(await utf8(c.cardSource), c.discoveredFrom ?? c.cardSource);
        if (c.signed && c.signed.jwksSource !== "live") await json(resolve(dirname(path),c.signed.jwksSource));
        return row(c.id);
      case "skill-behavior": {
        const runs = c.skillProbe ? positive(c.runs ?? 3) : 0;
        return row(c.id,runs,{a2a:bounds(1,1+runs)});
      }
      case "auth-negative": {
        if (!c.auth) return row(c.id);
        const supported = ["bearer","oauth2","http"].includes(c.auth.scheme);
        return row(c.id,1,{a2a:bounds(1,supported ? (c.auth.authorized ? 3 : 2) : 1)});
      }
      case "signed-card-live": return row(c.id,1,{a2a:bounds(1,2)});
    }
  }));
}

async function populations(layer:string,path:string,opts:PlanOptions,loaders:Loaders): Promise<Row[]> {
  switch (layer) {
    case "behave": return (await loaders.behave()).map(c=>row(c.id,c.runs,{primary:turnRequests(c.runs,c.turns.length)}));
    case "skills compare": {
      const manifest = loadCompareManifest(path);
      return manifest.queries.map(q=>row(q.id,manifest.runs,{tool:bounds(manifest.runs)}));
    }
    case "memory": return memory(path,opts);
    case "memory-utilization": return lift(loaders.lift,opts);
    case "skills": return skills(path,opts,loaders.skills);
    case "heartbeat": return heartbeat(path,opts);
    case "sop": return sop(path,opts);
    case "crosslayer": return crosslayer(path,opts);
    case "tools": return tools(loaders.tools);
    case "a2a": return a2a(path);
    default: throw new Error("No request planner for "+layer);
  }
}

export async function renderRequestPlan(layer:string,path:string,opts:PlanOptions,loaders:Loaders): Promise<string> {
  if (opts.record || opts.reportIncludeModel || opts.report || opts.reportFormat || opts.reportIncludeTiming || opts.reportIncludeTranscripts) {
    throw new Error("--plan cannot be combined with recording or report output options");
  }
  if (["memory","memory-utilization","crosslayer","sop"].includes(layer)) validateMemoryCassette(opts);
  if (layer === "skills" || layer === "heartbeat") validateSkillHeartbeatCassette(opts);
  const cases = await populations(layer,path,opts,loaders);
  const totals = counts();
  for (const category of categories) totals[category] = combine(cases,category);
  const model = add(add(totals.primary,totals.tool),totals.judge);
  const liveModel = opts.replay ? bounds(0) : model;
  const assumption = "Configured run after local preflight, before any budget. Ranges include conditional calls and early trial endings; totals are bounds. Replay sends zero live model requests.";
  const result = {layer,caseCount:cases.length,cases,totals,liveModel,assumption,
    ...(opts.maxRequests !== undefined && {maxRequests:opts.maxRequests})};
  if (opts.json) return JSON.stringify(result,null,2);
  const range = ({min,max}:Bounds) => min === max ? String(min) : min+"–"+max;
  const breakdown = (counts:Counts) => categories.map(key=>key+" "+range(counts[key])).join(", ");
  return [
    layer+" request plan ("+cases.length+" cases)",
    ...cases.map(c=>JSON.stringify(c.ruleId ? [c.ruleId,c.id] : c.id)+": "+c.runs+" runs; "+breakdown(c.requests)),
    "Total: "+breakdown(totals), "Live model requests: "+range(liveModel),
    ...(opts.maxRequests === undefined ? [] : ["Invocation limit: "+opts.maxRequests]),
    assumption,
  ].join("\n");
}
