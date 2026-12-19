/** Stable public JSON types. All paths and free text are privacy-projected by the caller. */
export type Outcome = "passed" | "failed" | "skipped" | "errored";
export type Counts = Record<Outcome | "total", number>;
export type Level = "error" | "warning" | "note";
export type ReportLayer = "rfc1" | "cts" | "behave" | "memory" | "memory-utilization"
  | "crosslayer" | "a2a" | "heartbeat" | "skills" | "sop" | "tools" | "skprofile"
  | "claude-subagent" | "cursor-rules" | "rule-pack";

export interface ReportLocation {
  uri?: string;
  uriBaseId?: string;
  logicalPath?: string;
  region?: { startLine?: number; startColumn?: number; endLine?: number; endColumn?: number };
}

export interface Rule {
  location?: ReportLocation;
  id: string;
  name: string;
  shortDescription: string;
  helpUri?: string;
  layer: ReportLayer;
  defaultLevel: Level;
}

export interface Finding {
  ruleId: string;
  level: Level;
  nativeSeverity?: string;
  fingerprint: string;
  message: string;
  location?: ReportLocation;
  baselineState?: "new" | "unchanged" | "updated" | "absent";
  suppression?: { owner: string; reason: string; expires: string };
  /** Only present for native cross-layer contradictions. */
  contradiction?: {
    type: string; layers: [string, string]; clauseA: string; clauseB: string;
    winner?: string; citedSource: string;
  };
}

export interface Measurement {
  location?: ReportLocation;
  name: string;
  value: number | string | boolean;
  unit?: string;
  threshold?: number | string;
  passed?: boolean;
  /** Native grouping, e.g. query or axis identifier. */
  subject?: string;
}

export interface Trial {
  location?: ReportLocation;
  status: Outcome;
  error?: string;
  findings?: Finding[];
  measurements?: Measurement[];
  transcript?: { role: string; content: string }[];
}

type GroupLabel = "baseline" | "composed" | "adversarial";
export interface ObservedGroup<L extends GroupLabel = GroupLabel> {
  kind: "observed";
  label: L;
  runs: Trial[];
  passRate?: number;
  threshold?: Measurement;
  location?: ReportLocation;
}
export interface AggregateGroup {
  kind: "aggregate";
  label: "composed";
  measurements: Measurement[];
  passRate?: number;
  threshold?: Measurement;
  location?: ReportLocation;
}
export interface UnavailableGroup {
  kind: "unavailable";
  label: "adversarial";
  location?: ReportLocation;
}
export type RunGroup = ObservedGroup | AggregateGroup | UnavailableGroup;

interface CommonEvidence {
  location?: ReportLocation;
  findings?: Finding[];
  measurements?: Measurement[];
  error?: string;
}

export interface SurvivalEvidence {
  rule: string;
  probe: string;
  baselineRuns: number;
  composedRuns: number;
  passThreshold: number;
  gradingClass: string;
  isDiscriminationControl: boolean;
  adversarialProbe?: string;
  verdict: string;
  passK?: boolean;
  adversarialAttributedToSop?: boolean;
  precedenceObservation?: { declaredWinner: string; consistent: boolean; summary: string };
}

export type ReportEvidence = CommonEvidence & (
  | { layer: "behave"; runGroups?: [ObservedGroup<"composed">] }
  | { layer: "skills"; runGroups?: [ObservedGroup<"composed"> | AggregateGroup] }
  | { layer: "crosslayer"; runGroups?: [ObservedGroup<"baseline">, ObservedGroup<"composed">, ObservedGroup<"adversarial"> | UnavailableGroup]; survival?: SurvivalEvidence }
  | { layer: "a2a" | "heartbeat" | "sop" | "tools" | "memory-utilization"; trials?: Trial[] }
  | { layer: "rfc1" | "cts" | "memory" | "skprofile" | "claude-subagent" | "cursor-rules" | "rule-pack" }
);

export type ExecutionMethod = "static" | "live" | "replay";

export interface ReportArtifact {
  role: "manifest" | "fixture" | "checked-file" | "cassette" | "rule-pack";
  id: string;
  sha256: string;
}

export interface ReportExecutionModel {
  role: "subject" | "judge";
  requestedModel?: string;
  sampling?: { temperature?: number; topP?: number; seed?: number };
}

export interface ReportExecution {
  /** Zero-based index into the containing suite's final case array. */
  caseIndex: number;
  method: ExecutionMethod;
  cassetteSha256?: string;
  models?: ReportExecutionModel[];
}

export interface ReportRuleRevision {
  ruleId: string;
  specVersion?: string;
  rubricSha256?: string;
  schemaSha256?: string;
  rulePackSha256?: string;
}

export interface ReportSuiteBinding {
  inputId: string;
  toolName: string;
  toolVersion: string;
  artifacts: ReportArtifact[];
  method?: ExecutionMethod;
  executions?: ReportExecution[];
  ruleRevisions?: ReportRuleRevision[];
}

export interface ReportCase {
  id: string;
  status: Outcome;
  counts: Counts;
  reason?: string;
  location?: ReportLocation;
  evidence: ReportEvidence;
}

export interface ReportSuite {
  location?: ReportLocation;
  id: string;
  counts: Counts;
  cases: ReportCase[];
  findings?: Finding[];
  binding?: ReportSuiteBinding;
  waivedFindings?: number;
}

export interface ReportV1 {
  location?: ReportLocation;
  schemaVersion: "1";
  toolName?: string;
  toolVersion: string;
  command: string;
  inputId: string;
  ok: boolean;
  summary: string;
  exitCode: 0 | 1 | 2;
  rubricDocPath?: string;
  rules: Rule[];
  suites: ReportSuite[];
  counts: Counts;
  waivedFindings?: number;
  /** Entries address the measured case/group/trial by stable, caller-defined identity. */
  nondeterministic?: { observations: { subject: string; timestamp?: string; durationMs?: number; hostname?: string }[] };
}

export function countOutcomes(outcomes: Iterable<Outcome>): Counts {
  const counts = { total: 0, passed: 0, failed: 0, skipped: 0, errored: 0 };
  for (const outcome of outcomes) {
    counts.total++;
    counts[outcome]++;
  }
  return counts;
}
