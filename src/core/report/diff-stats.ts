import { canonicalJson } from "../canonical-json.js";
import { mcnemarMidP, tangoScoreCI } from "../behavioral/stats/paired.js";
import { outerJoin } from "../outer-join.js";
import type { Alignment, SourceCase, SourceSuite } from "./diff.js";
import type { Measurement, ReportExecutionModel, Trial } from "./types.js";

interface Population {
  kind: "observed" | "aggregate" | "unavailable";
  label: string;
  runs?: Trial[];
  metric?: "trigger-rate" | "mean-probe-pass-rate";
  rate?: number;
  threshold?: unknown;
  probeCount?: number;
  triggered?: number;
  totalRuns?: number;
  errored?: number;
}

function triggerCounts(measurements: Measurement[], axis: string) {
  const sums = {runsTotal:0, runsTriggered:0, runsErrored:0};
  const subjects = new Map<string, Set<string>>();
  for (const m of measurements) {
    if (!m.subject?.startsWith(axis + "/") || !Object.hasOwn(sums, m.name)) continue;
    if (typeof m.value !== "number" || !Number.isSafeInteger(m.value) || m.value < 0) return {};
    const fields = subjects.get(m.subject) ?? new Set<string>();
    if (fields.has(m.name)) return {};
    fields.add(m.name);
    subjects.set(m.subject, fields);
    sums[m.name as keyof typeof sums] += m.value;
  }
  if (!subjects.size || [...subjects.values()].some(fields => fields.size !== 3) ||
      sums.runsTriggered + sums.runsErrored > sums.runsTotal) return {};
  return {triggered:sums.runsTriggered, totalRuns:sums.runsTotal, errored:sums.runsErrored};
}

function populations(source: SourceCase): Population[] {
  const evidence = source.item.evidence;
  if ("runGroups" in evidence && evidence.runGroups) {
    return evidence.runGroups.flatMap((group): Population[] => {
      if (group.kind !== "aggregate") return [group];
      return group.measurements.filter(m => m.name === "triggerRate" && typeof m.value === "number" &&
        (m.subject === "should-trigger" || m.subject === "near-miss")).map(m => ({
          kind: "aggregate", label: group.label + "/" + m.subject, metric: "trigger-rate",
          rate: m.value as number, threshold: m.threshold ?? null, ...triggerCounts(group.measurements,m.subject!),
        }));
    });
  }
  if ("trials" in evidence && evidence.trials) return [{kind:"observed", label:"trials", runs:evidence.trials}];
  if (evidence.layer === "memory-utilization") {
    const n = evidence.measurements?.find(m => m.name === "probeCount")?.value;
    const probeCount = typeof n === "number" && Number.isSafeInteger(n) && n > 0 ? n : undefined;
    return (evidence.measurements ?? []).filter(m => m.name === "passRate" && typeof m.value === "number" &&
      ["with-memory","no-memory","scrambled-memory"].includes(m.subject ?? "")).map(m => ({
        kind:"aggregate", label:m.subject!, metric:"mean-probe-pass-rate", ...(probeCount && {probeCount, rate:m.value as number}),
      }));
  }
  return [];
}

function summary(group: Population | undefined) {
  if (!group) return null;
  if (!group.runs) return {
    kind:group.kind, ...(group.metric && {metric:group.metric}),
    proportion:group.metric === "trigger-rate" && !group.totalRuns ? null : group.rate ?? null,
    ...(group.probeCount && {probeCount:group.probeCount}),
    ...(group.totalRuns !== undefined && {totalRuns:group.totalRuns,triggered:group.triggered,errored:group.errored}),
  };
  const counts = {passed:0, failed:0, skipped:0, errored:0};
  for (const trial of group.runs) counts[trial.status]++;
  const n = counts.passed + counts.failed;
  return {kind:group.kind, ...counts, n, proportion:n ? counts.passed / n : null};
}

function sorted<T>(values: readonly T[]): T[] {
  return [...values].sort((a,b) => {
    const left = canonicalJson(a);
    const right = canonicalJson(b);
    return left < right ? -1 : Number(left > right);
  });
}

function modelDetails(model: ReportExecutionModel) {
  const name = model.requestedModel;
  // Persisted reports are external input. Accept a simple model name or provider/name.
  const requestedModel = name && /^[a-z0-9][a-z0-9._-]*(?:\/[a-z0-9][a-z0-9._-]*)?$/iu.test(name) ? name : null;
  return {role:model.role, requestedModel, sampling:model.sampling ?? null};
}

function provenance(source?: SourceSuite, item?: SourceCase) {
  const binding = source?.suite.binding;
  const executions = item?.executions ?? [];
  const models = sorted(executions.flatMap(e => (e.models ?? []).map(modelDetails)));
  return {
    toolName:binding?.toolName ?? null, toolVersion:binding?.toolVersion ?? null,
    consistentOrigin:!!source && !!binding && (source.report.command === "report merge" ||
      (source.report.toolName === binding.toolName && source.report.toolVersion === binding.toolVersion &&
        source.report.inputId === binding.inputId)),
    methods:sorted(executions.map(e => e.method)), models,
    cassetteDigests:sorted(executions.flatMap(e => e.cassetteSha256 ? [e.cassetteSha256] : [])),
    ruleRevisions:sorted(binding?.ruleRevisions ?? []),
  };
}

function incomplete(item: SourceCase, group: Population) {
  const stale = (m: Measurement) => ["stale", "cassetteStale"].includes(m.name) && m.value === true;
  return ["skipped","errored"].includes(item.item.status) || item.item.evidence.error !== undefined ||
    item.item.evidence.measurements?.some(stale) || group.runs?.some(t =>
      t.status === "errored" || t.status === "skipped" || t.error !== undefined || t.measurements?.some(stale));
}

function same(a: unknown, b: unknown) {
  return canonicalJson(a) === canonicalJson(b);
}

function toolsSchedule(item: SourceCase, runs: Trial[]) {
  const schedule: [string, string, number][] = [];
  const counts = new Map<string, number>();
  for (const trial of runs) {
    const run = trial.measurements?.filter(m => m.name === "run") ?? [];
    const axis = trial.measurements?.filter(m => m.name === "axis") ?? [];
    const r = run[0], a = axis[0];
    if (run.length !== 1 || axis.length !== 1 || !r?.subject || a?.subject !== r.subject ||
        typeof a.value !== "string" || !["correct-selection","abstain","control"].includes(a.value) ||
        typeof r.value !== "number" || r.value !== (counts.get(r.subject) ?? 0) + 1) return;
    schedule.push([r.subject, a.value, r.value]);
    counts.set(r.subject, r.value);
  }
  const totals = item.item.evidence.measurements?.filter(m => m.name === "totalRuns") ?? [];
  if (totals.length !== counts.size || new Set(totals.map(m => m.subject)).size !== counts.size ||
      totals.some(m => !m.subject || m.value !== counts.get(m.subject))) return;
  return {schedule, units:counts.size};
}

function scheduleWitness(a: SourceSuite, b: SourceSuite, left: SourceCase, right: SourceCase,
  base: Population, head: Population) {
  const ar = base.runs ?? [], br = head.runs ?? [];
  if (incomplete(left,base) || incomplete(right,head)) return {reason:"partial-or-stale-observations"};
  if (!ar.length || ar.length !== br.length) return {reason:"unequal-or-empty-observations"};
  const artifacts = (s: SourceSuite) => sorted(s.suite.binding?.artifacts.filter(x => x.role !== "cassette") ?? []);
  const files = artifacts(a);
  if (!files.some(f => f.role === "manifest") || !files.some(f => f.role === "checked-file") ||
      !same(files, artifacts(b))) return {reason:"different-or-unknown-stimulus-artifacts"};
  const x = left.executions[0], y = right.executions[0];
  if (left.executions.length !== 1 || right.executions.length !== 1 || !x || !y || x.method !== y.method)
    return {reason:"different-or-unknown-execution-method"};
  if (left.item.evidence.layer === "behave" && base.label === "composed" && x.method === "replay" &&
      x.cassetteSha256 && x.cassetteSha256 === y.cassetteSha256)
    return {witness:"same-cassette-repeat-ordinals", limitation:"repeated-stimulus-is-not-an-independent-probe"};
  if (left.item.evidence.layer === "tools" && x.method === "live") {
    const as = toolsSchedule(left, ar), bs = toolsSchedule(right, br);
    if (as && bs && same(as.schedule,bs.schedule) && files.filter(f => f.role === "fixture").length === as.units)
      return {witness:"ordered-tools-scenario-axis-run", limitation:"distinct-stimuli-not-observable-in-saved-report"};
  }
  return {reason:"no-matching-native-schedule-witness"};
}

function paired(base: Trial[], head: Trial[], limitation: string) {
  const pairs = base.map((trial,i) => ({armA:head[i]!.status === "passed", armB:trial.status === "passed"}));
  const {pValue, discordantFavoringA:headOnlyPass, discordantFavoringB:baseOnlyPass,n} = mcnemarMidP(pairs);
  const bothPass = pairs.filter(p => p.armA && p.armB).length;
  const bothFail = n - headOnlyPass - baseOnlyPass - bothPass;
  return {
    n, bothPass, bothFail, headOnlyPass, baseOnlyPass, pValue, interval:tangoScoreCI(pairs),
    interpretation:"descriptive-only", mdeReason:limitation,
  };
}

type Settings = ReturnType<typeof provenance>;
function confounders(a: Settings, b: Settings, tools: boolean, version: string) {
  const reasons: string[] = [];
  if (!a.consistentOrigin || !b.consistentOrigin || a.toolName !== "@ocelle/muster" || b.toolName !== a.toolName ||
      a.toolVersion !== b.toolVersion || ![version,"0.0.0"].includes(a.toolVersion ?? "")) reasons.push("different-or-unknown-producer-version");
  if (!same(a.methods,b.methods) || a.methods.length !== 1) reasons.push("different-or-unknown-execution-method");
  if (!a.models.length || !b.models.length || [...a.models,...b.models].some(m => !m.requestedModel))
    reasons.push("model-change-cannot-be-ruled-out");
  if (!same(a.models,b.models)) reasons.push("different-requested-model-or-sampling");
  if ([a,b].some(s => !s.models.some(m => m.role === "subject") || new Set(s.models.map(m => m.role)).size !== s.models.length))
    reasons.push("mixed-or-missing-model-role");
  if (tools && [a,b].some(s => s.models.some(m => m.role !== "subject" || m.sampling !== null)))
    reasons.push("settings-inconsistent-with-native-tools-sender");
  if (!same(a.cassetteDigests,b.cassetteDigests)) reasons.push("different-replay-evidence");
  if (!same(a.ruleRevisions,b.ruleRevisions) || (!tools && !a.ruleRevisions.length)) reasons.push("different-or-unknown-grading-authority");
  return reasons;
}

export function comparePopulations(status: Alignment, sourceA: SourceSuite | undefined, sourceB: SourceSuite | undefined,
  baseCases: SourceCase[], headCases: SourceCase[], version: string) {
  const a = baseCases.length === 1 ? baseCases[0] : undefined;
  const b = headCases.length === 1 ? headCases[0] : undefined;
  const baseSettings = provenance(sourceA,a), headSettings = provenance(sourceB,b);
  return outerJoin(baseCases.flatMap(populations), headCases.flatMap(populations), p => canonicalJson([p.kind,p.label])).map(row => {
    const left = row.base.length === 1 ? row.base[0] : undefined;
    const right = row.head.length === 1 ? row.head[0] : undefined;
    const example = (row.base[0] ?? row.head[0])!;
    const base = summary(left), head = summary(right);
    const difference = base?.proportion != null && head?.proportion != null ? head.proportion - base.proportion : null;
    const tools = (a ?? b)?.item.evidence.layer === "tools";
    const reasons = confounders(baseSettings,headSettings,tools,version);
    if (tools && [left,right].some(group => group?.runs?.some(t =>
      t.measurements?.some(m => m.name === "axis" && m.value === "control"))))
      reasons.push("discrimination-control-population");
    if (sourceA?.report.exitCode === 2 || sourceB?.report.exitCode === 2) reasons.push("incomplete-source-execution");
    if (sourceA && sourceB) {
      const currentRules = new Map(sourceA.report.rules.map(r => [r.id,r]));
      if (sourceB.report.rules.some(r => currentRules.has(r.id) && !same(currentRules.get(r.id),r)))
        reasons.push("different-reported-rule-definition");
    }
    if (!same(left?.threshold ?? null,right?.threshold ?? null)) reasons.push("different-grading-threshold");
    const witness = status === "matched" && sourceA && sourceB && a && b && left && right && example.kind === "observed"
      ? scheduleWitness(sourceA,sourceB,a,b,left,right) : {reason:status === "matched" ? "no-matched-observed-population" : status};
    const statistics = witness.limitation && left?.runs && right?.runs
      ? paired(left.runs,right.runs,witness.limitation) : undefined;
    // The Tools fixture hash covers metadata (including scenario ID) together with the prompt.
    // Neither that hash nor a repeat ordinal establishes independent wire stimuli.
    const outcome = "inconclusive";
    return {kind:example.kind, label:example.label,base,head,difference,mode:statistics ? "paired" : "unpaired",
      outcome, reason:witness.reason ?? witness.witness, confounders:reasons, baseSettings,headSettings,
      samplingBasis:tools ? "native-tools-sender-omits-sampling-options" : "recorded-settings-only",
      authorityBasis:tools && !baseSettings.ruleRevisions.length && !headSettings.ruleRevisions.length
        ? "producer-version-native-tools-selection-scoring" : "reported-rule-revisions",
      ...(statistics && {statistics})};
  });
}
