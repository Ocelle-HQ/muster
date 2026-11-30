/** Stable public JSON types. All paths and free text are privacy-projected by the caller. */
export type Outcome = "passed" | "failed" | "skipped" | "errored";
export type Counts = Record<Outcome | "total", number>;
export type Level = "error" | "warning" | "note";
export type ReportLayer = "rfc1" | "cts" | "behave" | "memory" | "memory-utilization"
  | "crosslayer" | "a2a" | "heartbeat" | "skills" | "sop" | "tools" | "skprofile";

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
  | { layer: "rfc1" | "cts" | "memory" | "skprofile" }
);

export interface ReportCase {
  id: string;
  status: Outcome;
  counts: Counts;
  location?: ReportLocation;
  evidence: ReportEvidence;
}

export interface ReportSuite {
  location?: ReportLocation;
  id: string;
  counts: Counts;
  cases: ReportCase[];
  findings?: Finding[];
}

export interface ReportV1 {
  location?: ReportLocation;
  schemaVersion: "1";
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
