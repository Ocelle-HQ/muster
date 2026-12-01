import { isDeepStrictEqual } from "node:util";
import type { DiffEvidence } from "./diff-evidence.js";

export type SplitAssignment = { id: string; split: "tuning" | "held-out" };
type Split = SplitAssignment["split"] | "unassigned";
type Query = DiffEvidence["queries"][number];
const splits: Split[] = ["tuning", "held-out", "unassigned"];
const errorKinds = ["unknown_name", "multiple_calls", "malformed_reply", "endpoint_error"] as const;

type JsonValue = DiffEvidence["settings"]["sampling"][string];

function equalJson(a: JsonValue, b: JsonValue): boolean {
  // All input numbers are finite. JSON treats the two signs of zero as equal.
  if (a === b) return true;
  if (a === null || b === null || typeof a !== "object" || typeof b !== "object") return false;
  if (Array.isArray(a)) {
    return Array.isArray(b) && a.length === b.length && a.every((value, i) => equalJson(value, b[i]!));
  }
  if (Array.isArray(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length &&
    keys.every(key => Object.hasOwn(b, key) && equalJson(a[key]!, b[key]!));
}

function compareStrings(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

function controls(baseline: DiffEvidence, revision: DiffEvidence) {
  const hashes = (e: DiffEvidence) => new Map(e.candidates.map(c => [c.name, c.descriptionSha256]));
  const before = hashes(baseline);
  const after = hashes(revision);
  const names = [...new Set([...before.keys(), ...after.keys()])].sort(compareStrings);
  const fingerprints = names.map(name => ({ name, baseline: before.get(name) ?? null, revision: after.get(name) ?? null }));
  const reasons: string[] = [];
  if (fingerprints.some(f => f.baseline === null || f.revision === null)) reasons.push("candidate-membership");
  if (fingerprints.every(f => f.baseline === f.revision)) reasons.push("descriptions-unchanged");
  const a = baseline.settings;
  const b = revision.settings;
  if (!isDeepStrictEqual(a.offeredOrder, b.offeredOrder)) reasons.push("offered-order");
  if (a.runs !== b.runs) reasons.push("repeats");
  if (a.model !== b.model) reasons.push("model");
  if (a.toolChoice !== b.toolChoice) reasons.push("tool-choice");
  if (!equalJson(a.sampling, b.sampling)) reasons.push("sampling");
  if (!isDeepStrictEqual(a.endpointIdentity, b.endpointIdentity)) reasons.push("endpoint");
  if ([a.endpointIdentity.status, b.endpointIdentity.status].includes("indeterminate")) reasons.push("endpoint-indeterminate");
  return { fingerprints, reasons };
}

function observations(q: Query | undefined) {
  if (!q) return null;
  return { text: q.text, expected: q.expected, scheduled: q.scheduled, observed: q.attempted,
    missing: q.scheduled - q.attempted, attempts: [...q.attempts].sort((a, b) => a.repeat - b.repeat),
    expectedHits: q.expected === "ambiguous" ? null : q.correct, routeCounts: q.routeCounts, errorCounts: q.errorCounts };
}
type Side = ReturnType<typeof observations>;
function routes(side: Side) {
  const counts = new Map(side?.routeCounts.candidates.map(c => [c.name, c.count]));
  if (side) counts.set("none", side.routeCounts.none);
  return counts;
}
function affectedSide(side: Side) {
  return side !== null && (side.missing > 0 || errorKinds.some(kind => side.errorCounts[kind] > 0));
}
function difference(a: number | null, b: number | null) {
  return a === null || b === null ? null : b - a;
}
function compareRow(id: string, split: Split, baseline: Side, revision: Side, names: string[], globalReasons: string[]) {
  const reasons = [...globalReasons];
  if (!baseline) reasons.push("baseline-absent");
  if (!revision) reasons.push("revision-absent");
  if (baseline && revision) {
    if (baseline.text !== revision.text) reasons.push("query-text");
    if (baseline.expected !== revision.expected) reasons.push("expected-label");
  }
  const eligible = reasons.length === 0;
  const hitDelta = eligible ? difference(baseline?.expectedHits ?? null, revision?.expectedHits ?? null) : null;
  const movement = hitDelta === null ? null : hitDelta > 0 ? "improved" : hitDelta < 0 ? "regressed" : "unchanged";
  const before = routes(baseline);
  const after = routes(revision);
  const margins = names.map(name => {
    const a = before.get(name) ?? null;
    const b = after.get(name) ?? null;
    return { name, baseline: a, revision: b, delta: difference(a, b) };
  });
  const errorDelta = Object.fromEntries(errorKinds.map(kind => [kind,
    difference(baseline?.errorCounts[kind] ?? null, revision?.errorCounts[kind] ?? null)]));
  return { id, split, baseline, revision, reasons, eligible, hitDelta, movement, margins,
    distributionChanged: baseline && revision ? margins.some(m => m.delta !== null && m.delta !== 0) : null,
    affected: affectedSide(baseline) || affectedSide(revision), errorDelta,
    missingDelta: difference(baseline?.missing ?? null, revision?.missing ?? null) };
}
type Row = ReturnType<typeof compareRow>;
function totals(rows: Row[], key: "baseline" | "revision") {
  let hits = 0, scheduled = 0, errors = 0, missing = 0;
  for (const row of rows) {
    const side = row[key]!;
    hits += side.expectedHits!;
    scheduled += side.scheduled;
    errors += errorKinds.reduce((sum, kind) => sum + side.errorCounts[kind], 0);
    missing += side.missing;
  }
  return { hits, scheduled, accuracy: scheduled ? hits / scheduled : null, errors, missing };
}
function summarize(split: Split, queries: Row[]) {
  const rows = queries.filter(row => row.split === split);
  const scored = rows.filter(row => row.movement !== null);
  const ambiguousIds = rows.filter(row => row.baseline?.expected === "ambiguous" || row.revision?.expected === "ambiguous").map(row => row.id);
  const excluded = rows.filter(row => !row.eligible).map(({ id, reasons }) => ({ id, reasons }));
  return { split, eligibleIds: scored.map(row => row.id), eligibleCount: scored.length,
    excluded, excludedCount: excluded.length, ambiguousIds, ambiguousCount: ambiguousIds.length,
    baseline: totals(scored, "baseline"), revision: totals(scored, "revision") };
}

/** Inputs have been validated and their echoed counts reconstructed by parseDiffEvidence. */
export function compareEvidence(baseline: DiffEvidence, revision: DiffEvidence, assignments: readonly SplitAssignment[] = []) {
  const index = (e: DiffEvidence) => new Map(e.queries.map(q => [q.id, q]));
  const before = index(baseline);
  const after = index(revision);
  const ids = new Set([...before.keys(), ...after.keys()]);
  const byId = new Map<string, Split>();
  for (const { id, split } of assignments) {
    if (!ids.has(id)) throw new Error("Unknown query ID in split assignments");
    if (byId.has(id)) throw new Error("Duplicate query ID in split assignments");
    byId.set(id, split);
  }
  const { reasons, fingerprints } = controls(baseline, revision);
  const names = [...fingerprints.map(f => f.name), "none"];
  const queries = [...ids].sort(compareStrings).map(id => compareRow(id, byId.get(id) ?? "unassigned",
    observations(before.get(id)), observations(after.get(id)), names, reasons));
  return { schemaVersion: 1 as const, settings: { baseline: baseline.settings, revision: revision.settings },
    fingerprints, reasons, queries, summaries: splits.map(split => summarize(split, queries)) };
}
