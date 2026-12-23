import { comparePopulations } from "./diff-stats.js";
import { canonicalJson } from "../canonical-json.js";
import { outerJoin } from "../outer-join.js";
import type { Finding, ReportCase, ReportExecution, ReportLocation, ReportSuite, ReportV1 } from "./types.js";

export type Alignment = "matched" | "base-only" | "head-only" | "ambiguous";
export interface SourceSuite {
  inputId: string | null;
  suiteId: string;
  suite: ReportSuite;
  report: ReportV1;
  identifiable: boolean;
  cases: SourceCase[];
}
export interface SourceCase {
  caseId: string;
  ruleSubject: string | null;
  item: ReportCase;
  executions: ReportExecution[];
}

function status(base: readonly unknown[], head: readonly unknown[], identifiable = true): Alignment {
  if (!identifiable || base.length > 1 || head.length > 1) return "ambiguous";
  if (!base.length) return "head-only";
  return head.length ? "matched" : "base-only";
}

/** Only mergeReports emits these canonical wrappers. Cross-check both halves at every level. */
function wrapper(id: string): unknown[] | undefined {
  if (!id.startsWith("[")) return undefined;
  try {
    const value: unknown = JSON.parse(id);
    return Array.isArray(value) && canonicalJson(value) === id ? value : undefined;
  } catch {
    return undefined;
  }
}

function position(n: unknown): n is number {
  return typeof n === "number" && Number.isSafeInteger(n) && n >= 0;
}

function sourceSuite(report: ReportV1, suite: ReportSuite): SourceSuite {
  const merged = report.command === "report merge";
  const inputId = suite.binding?.inputId ?? (merged ? null : report.inputId);
  let suiteId = suite.id;
  let ids = suite.cases.map(item => item.id);
  let identifiable = inputId !== null && (merged || inputId === report.inputId);
  if (merged) {
    let depth = 0;
    for (let tuple = wrapper(suiteId); tuple; tuple = wrapper(suiteId)) {
      const [token, index, original] = tuple;
      if (tuple.length !== 3 || typeof token !== "string" || !/^[a-f0-9]{64}$/u.test(token) ||
          !position(index) || typeof original !== "string") break;
      depth++;
      const seen = new Set<number>();
      ids = ids.map((id, i) => {
        const c = wrapper(id);
        if (!c || c.length !== 5 || c[0] !== token || c[1] !== suite.cases[i]!.evidence.layer ||
            c[2] !== index || !position(c[3]) || c[3] >= ids.length || seen.has(c[3]) || typeof c[4] !== "string") {
          identifiable = false;
          return id;
        }
        seen.add(c[3]);
        return c[4];
      });
      suiteId = original;
    }
    identifiable &&= depth > 0;
  }
  const byIndex = new Map<number, ReportExecution[]>();
  for (const row of suite.binding?.executions ?? []) {
    const existing = byIndex.get(row.caseIndex) ?? [];
    existing.push(row);
    byIndex.set(row.caseIndex, existing);
  }
  const cases = suite.cases.map((item, index) => {
    const subjects = item.evidence.layer === "sop" ? new Set(item.evidence.measurements
      ?.filter(m => m.name === "aggregation" && m.subject !== undefined).map(m => m.subject!)) : new Set<string>();
    const ruleSubject = subjects.size === 1 ? [...subjects][0]! : null;
    return { caseId: ids[index]!, ruleSubject, item, executions: byIndex.get(index) ?? [] };
  });
  return { inputId, suiteId, suite, report, identifiable, cases };
}

/** Internal alignment retains source evidence for statistical analysis. Renderers must project safe fields. */
export function alignReportEvidence(base: readonly ReportV1[], head: readonly ReportV1[]) {
  const sources = (reports: readonly ReportV1[]) => reports.flatMap(report => report.suites.map(s => sourceSuite(report, s)));
  return outerJoin(sources(base), sources(head), s => canonicalJson([s.inputId, s.suiteId])).map(row => {
    const owner = (row.base[0] ?? row.head[0])!;
    const alignment = status(row.base, row.head, [...row.base,...row.head].every(s => s.identifiable));
    const cases = outerJoin(
      row.base.flatMap(s => s.cases),
      row.head.flatMap(s => s.cases),
      c => canonicalJson([c.item.evidence.layer, c.caseId]),
    ).flatMap(group => {
      const all = [...group.base, ...group.head];
      const first = all[0]!;
      const subjects = new Set(all.map(c => c.ruleSubject));
      const split = subjects.size > 1 && !subjects.has(null);
      return outerJoin(group.base, group.head, c =>
        canonicalJson([c.item.evidence.layer, c.caseId, split ? c.ruleSubject : null]),
      ).map(c => ({
        ...c,
        caseId: first.caseId,
        layer: first.item.evidence.layer,
        ruleSubject: split ? (c.base[0] ?? c.head[0])!.ruleSubject : subjects.size === 1 ? first.ruleSubject : null,
        status: status(c.base, c.head, alignment !== "ambiguous"),
      }));
    });
    return {...row, inputId:owner.inputId, suiteId:owner.suiteId, status:alignment, cases};
  });
}

function scheme(source: SourceSuite | undefined): string | undefined {
  const b = source?.suite.binding;
  if (!source || b?.toolName !== "@ocelle/muster") return undefined;
  if (source.report.command !== "report merge" &&
      (source.report.toolName !== b.toolName || source.report.toolVersion !== b.toolVersion)) return undefined;
  return b.toolVersion;
}

function displayed(f: Finding) {
  const location: ReportLocation = {};
  const safe = (value: string) => !/(?:^[a-z][a-z\d+.-]*:|^\/|\\|(?:^|\/)\.\.(?:\/|$)|:\/\/|[?#])/iu.test(value);
  if (f.location?.uri && safe(f.location.uri)) {
    location.uri = f.location.uri;
    if (f.location.uriBaseId && safe(f.location.uriBaseId)) location.uriBaseId = f.location.uriBaseId;
  }
  if (f.location?.logicalPath && safe(f.location.logicalPath)) location.logicalPath = f.location.logicalPath;
  if (f.location?.region) location.region = f.location.region;
  return { ruleId:f.ruleId, level:f.level, ...(Object.keys(location).length ? {location} : {}) };
}

interface Owner { inputId: string | null; suiteId: string; layer?: string; caseId?: string; ruleSubject?: string }
interface FindingDelta extends Owner {
  fingerprint: string;
  state: "new" | "fixed" | "unchanged" | "uncomparable";
  reason?: string;
  base?: ReturnType<typeof displayed>;
  head?: ReturnType<typeof displayed>;
}

function groupFindings(owner: Owner, base: Finding[], head: Finding[], a: SourceSuite | undefined,
  b: SourceSuite | undefined, currentToolVersion: string, reason?: string): FindingDelta[] {
  return outerJoin(base,head,f => f.fingerprint).map(row => {
    const left=row.base[0], right=row.head[0];
    const rule=(left ?? right)!.ruleId;
    const revision = (source?: SourceSuite) => source?.suite.binding?.ruleRevisions?.find(r => r.ruleId === rule);
    const collision = (findings: Finding[]) => new Set(findings.map(f => canonicalJson(f))).size > 1;
    let limit = reason;
    const generation = scheme(a);
    if (!limit && (generation !== scheme(b) || (generation !== "0.0.0" && generation !== currentToolVersion))) limit = "unknown-or-incompatible-fingerprint-generation";
    if (!limit && (collision(row.base) || collision(row.head) || (left && right && left.ruleId !== right.ruleId))) limit = "conflicting-fingerprint";
    // A genuinely new/removed rule may have no catalog entry on the other side.
    const baseRule = a?.report.rules.find(entry => entry.id === rule);
    const headRule = b?.report.rules.find(entry => entry.id === rule);
    if (!limit && baseRule && headRule && (
      canonicalJson(baseRule) !== canonicalJson(headRule) ||
      canonicalJson(revision(a) ?? null) !== canonicalJson(revision(b) ?? null)
    )) limit = "different-or-unknown-rule-authority";
    return {...owner,fingerprint:row.key,state:limit ? "uncomparable" : left && right ? "unchanged" : left ? "fixed" : "new",
      ...(limit && {reason:limit}), ...(left && !collision(row.base) && {base:displayed(left)}), ...(right && !collision(row.head) && {head:displayed(right)})};
  });
}

function caseFindings(source: SourceCase): Finding[] {
  const e=source.item.evidence;
  if (e.layer === "memory-utilization") return []; // Native behavioral guard findings.
  return (e.findings ?? []).filter(f => e.layer !== "memory" || !["memory/recall","memory/privacy"].includes(f.ruleId));
}

/** The checked-in binding fixtures pin the development generation; callers supply the installed package version. */
export function compareStaticFindings(base: readonly ReportV1[], head: readonly ReportV1[], currentToolVersion = "0.0.0"): FindingDelta[] {
  return alignReportEvidence(base,head).flatMap(s => {
    const owner={inputId:s.inputId,suiteId:s.suiteId};
    const a=s.base[0], b=s.head[0];
    const unavailable=(c:SourceCase) => c.item.status === "errored" || c.item.status === "skipped";
    const suiteReason=s.status === "matched" ? undefined : s.status;
    const incomplete = [...s.base, ...s.head].some(side =>
      side.cases.some(unavailable) || side.report.exitCode === 2,
    );
    const rows=groupFindings(owner,s.base.flatMap(v=>v.suite.findings ?? []),s.head.flatMap(v=>v.suite.findings ?? []),
      a,b,currentToolVersion,suiteReason ?? (incomplete ? "incomplete-suite" : undefined));
    for (const c of s.cases) {
      const reason=c.status !== "matched" ? c.status : [...c.base,...c.head].some(unavailable) ? "unmeasured-case" : undefined;
      rows.push(...groupFindings({...owner,layer:c.layer,caseId:c.caseId,...(c.ruleSubject && {ruleSubject:c.ruleSubject})},
        c.base.flatMap(caseFindings),c.head.flatMap(caseFindings),a,b,currentToolVersion,suiteReason ?? reason));
    }
    return rows;
  });
}

/** Statistical comparison consumes only evidence in the loaded report snapshots. */
export function compareBehavioralEvidence(base: readonly ReportV1[], head: readonly ReportV1[], currentToolVersion = "0.0.0") {
  return alignReportEvidence(base,head).flatMap(s => s.cases.flatMap(c =>
    comparePopulations(c.status, s.base.length === 1 ? s.base[0] : undefined,
      s.head.length === 1 ? s.head[0] : undefined, c.base, c.head, currentToolVersion).map(result => ({
      inputId:s.inputId,suiteId:s.suiteId,layer:c.layer,caseId:c.caseId,ruleSubject:c.ruleSubject,...result,
    }))));
}
