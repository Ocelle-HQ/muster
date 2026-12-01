import type { evaluateCompare } from "./compare.js";
import type { CompareOutcome } from "./compare-outcome.js";

type Grading = Awaited<ReturnType<typeof evaluateCompare>>;
type Query = Grading["queries"][number];
type Confusion = Grading["confusions"][number];
type Endpoint = { status: "usable"; origin: string; path: "/" | "/v1" }
  | { status: "indeterminate"; origin: string | null; path: null };
type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

export interface DiffEvidence extends Grading {
  schemaVersion: 1;
  status: "completed";
  candidates: { name: string; descriptionSha256: string }[];
  settings: { offeredOrder: string[]; runs: number; model: string; toolChoice: "auto" | "none";
    sampling: Record<string, Json>; endpointIdentity: Endpoint };
}

// Only trusted field descriptions reach the error channel.
function check(condition: unknown, field: string): asserts condition {
  if (!condition) throw new Error(`Invalid routing evidence: ${field}`);
}

function object(value: unknown, field: string): Record<string, unknown> {
  check(value !== null && typeof value === "object" && !Array.isArray(value), field);
  return value as Record<string, unknown>;
}

function list(value: unknown, field: string): unknown[] {
  check(Array.isArray(value), field);
  return value;
}

function string(value: unknown, field: string): string {
  check(typeof value === "string", field);
  return value;
}

function nonblank(value: unknown, field: string): string {
  const result = string(value, field);
  check(result.trim().length > 0, field);
  return result;
}

function positive(value: unknown, field: string): number {
  check(typeof value === "number" && Number.isSafeInteger(value) && value > 0, field);
  return value;
}

function isSamplingValue(value: unknown): value is Json {
  if (value === null || typeof value === "string" || typeof value === "boolean") return true;
  if (typeof value === "number") {
    return Number.isFinite(value) && (!Number.isInteger(value) || Number.isSafeInteger(value));
  }
  if (Array.isArray(value)) return value.every(isSamplingValue);
  return typeof value === "object" && Object.values(value).every(isSamplingValue);
}

function parseEndpoint(value: unknown): Endpoint {
  const field = "settings.endpointIdentity";
  const { status, origin, path } = object(value, field);
  if (origin !== null) {
    check(typeof origin === "string", field);
    const url = URL.parse(origin);
    check(url && (url.protocol === "https:" || url.protocol === "http:") && url.origin === origin, field);
  }
  if (status === "indeterminate" && path === null) return { status, origin, path };
  check(status === "usable" && origin !== null && (path === "/" || path === "/v1"), field);
  return { status, origin, path };
}

function settings(value: unknown, names: string[]): DiffEvidence["settings"] {
  const raw = object(value, "settings");
  const offered = list(raw.offeredOrder, "settings.offeredOrder");
  check(offered.length === names.length && offered.every((n, i) => n === names[i]), "settings.offeredOrder");
  const sampling = object(raw.sampling, "settings.sampling");
  check(Object.values(sampling).every(isSamplingValue), "settings.sampling");
  check(raw.toolChoice === "auto" || raw.toolChoice === "none", "settings.toolChoice");
  return { runs: positive(raw.runs, "settings.runs"), offeredOrder: names, model: string(raw.model, "settings.model"),
    sampling: sampling as Record<string, Json>, toolChoice: raw.toolChoice, endpointIdentity: parseEndpoint(raw.endpointIdentity) };
}

function parseOutcome(value: unknown, offered: ReadonlySet<string>): CompareOutcome {
  const { kind, name, names } = object(value, "outcome");
  switch (kind) {
    case "candidate":
      check(typeof name === "string" && offered.has(name), "candidate outcome");
      return { kind, name };
    case "unknown_name":
      return { kind, name: string(name, "unknown_name.name") };
    case "multiple_calls":
      return { kind, names: list(names, "multiple_calls.names").map(n => string(n, "multiple_calls.name")) };
    case "none": case "malformed_reply": case "endpoint_error":
      return { kind };
    default: throw new Error("Invalid routing evidence: outcome kind");
  }
}

function verifyCounts(echo: Record<string, unknown>, derived: Record<string, number | null>, field: string) {
  for (const [key, count] of Object.entries(derived)) check(echo[key] === count, `${field}.${key}`);
}

function parseQuery(value: unknown, runs: number, offered: ReadonlySet<string>): Query {
  const raw = object(value, "query");
  const id = nonblank(raw.id, "query.id");
  const text = nonblank(raw.text, "query.text");
  const expected = string(raw.expected, "query.expected");
  check(offered.has(expected) || expected === "none" || expected === "ambiguous", "query.expected");
  const repeats = new Set<number>();
  const counts = new Map(Array.from(offered, name => [name, 0]));
  const errorCounts = { unknown_name: 0, multiple_calls: 0, malformed_reply: 0, endpoint_error: 0 };
  let none = 0;
  const attempts = list(raw.attempts, "query.attempts").map(value => {
    const attempt = object(value, "attempt");
    const repeat = positive(attempt.repeat, "attempt.repeat");
    check(repeat <= runs && !repeats.has(repeat), "attempt.repeat");
    repeats.add(repeat);
    const outcome = parseOutcome(attempt.outcome, offered);
    if (outcome.kind === "candidate") counts.set(outcome.name, counts.get(outcome.name)! + 1);
    else if (outcome.kind === "none") none++;
    else errorCounts[outcome.kind]++;
    return { repeat, outcome };
  }).sort((a, b) => a.repeat - b.repeat);

  const routes = object(raw.routeCounts, "query.routeCounts");
  check(routes.none === none, "query.routeCounts.none");
  const remaining = new Map(counts);
  for (const value of list(routes.candidates, "query.routeCounts.candidates")) {
    const { name, count } = object(value, "query.routeCounts.candidates");
    check(typeof name === "string" && remaining.has(name) && remaining.get(name) === count, "query.routeCounts.candidates");
    remaining.delete(name);
  }
  check(remaining.size === 0, "query.routeCounts.candidates");
  verifyCounts(object(raw.errorCounts, "query.errorCounts"), errorCounts, "query.errorCounts");
  const attempted = attempts.length;
  const correct = expected === "none" ? none : counts.get(expected) ?? 0;
  const scored = expected === "ambiguous" ? 0 : attempted;
  verifyCounts(raw, { scheduled: runs, attempted, correct, scored }, "query");
  return { id, text, expected, scheduled: runs, attempted, attempts, correct, scored, errorCounts,
    routeCounts: { candidates: Array.from(counts, ([name, count]) => ({ name, count })), none } };
}

function verifyConfusions(value: unknown, queries: Query[]): Confusion[] {
  const pairs = new Map<string, Confusion>();
  for (const { expected, id, routeCounts } of queries) {
    if (expected === "ambiguous") continue;
    for (const { name: observed, count } of [...routeCounts.candidates, { name: "none", count: routeCounts.none }]) {
      if (count === 0 || observed === expected) continue;
      const key = JSON.stringify([expected, observed]);
      const pair = pairs.get(key) ?? { expected, observed, count: 0, queryIds: [] };
      pair.count += count;
      pair.queryIds.push(id);
      pairs.set(key, pair);
    }
  }

  const remaining = new Map(pairs);
  for (const entry of list(value, "confusions")) {
    const { expected, observed, count, queryIds } = object(entry, "confusion");
    check(typeof expected === "string" && typeof observed === "string", "confusion routes");
    const key = JSON.stringify([expected, observed]);
    const pair = remaining.get(key);
    check(pair && pair.count === count, "confusion count");
    const ids = new Set(pair.queryIds);
    for (const id of list(queryIds, "confusion queryIds")) {
      check(typeof id === "string" && ids.delete(id), "confusion queryIds");
    }
    check(ids.size === 0, "confusion queryIds");
    remaining.delete(key);
  }
  check(remaining.size === 0, "confusions");
  return [...pairs.values()];
}

/** Validate native M21 echoes against observed attempts, including sparse schedules. */
export function parseDiffEvidence(input: unknown): DiffEvidence {
  const raw = object(input, "report");
  check(raw.schemaVersion === 1 && raw.status === "completed", "schemaVersion/status");
  const offered = new Set<string>();
  const candidates = list(raw.candidates, "candidates").map(value => {
    const { name, descriptionSha256 } = object(value, "candidate");
    check(typeof name === "string" && name.length <= 64 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(name) &&
      name !== "ambiguous" && name !== "none" && !offered.has(name), "candidate.name");
    check(typeof descriptionSha256 === "string" && descriptionSha256.length === 64 &&
      /^[a-f0-9]+$/u.test(descriptionSha256), "candidate.descriptionSha256");
    offered.add(name);
    return { name, descriptionSha256 };
  });
  check(candidates.length >= 2, "candidates");
  const controls = settings(raw.settings, [...offered]);
  const rows = list(raw.queries, "queries");
  check(rows.length > 0 && Number.isSafeInteger(rows.length * controls.runs), "queries schedule");
  const ids = new Set<string>();
  const sums = { scheduled: 0, attempted: 0, scored: 0, correct: 0 };
  const queries = rows.map(value => {
    const row = parseQuery(value, controls.runs, offered);
    check(!ids.has(row.id), "duplicate query.id");
    ids.add(row.id);
    sums.scheduled += row.scheduled;
    sums.attempted += row.attempted;
    sums.correct += row.correct;
    sums.scored += row.scored;
    return row;
  });
  const totals = { ...sums, accuracy: sums.scored ? sums.correct / sums.scored : null };
  verifyCounts(object(raw.totals, "totals"), totals, "totals");
  return { schemaVersion: 1, status: "completed", candidates, settings: controls, queries,
    confusions: verifyConfusions(raw.confusions, queries), totals };
}
