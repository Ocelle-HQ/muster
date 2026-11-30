import type { ToolChatResultClient } from "../../core/behavioral/client.js";
import type { CompareManifest } from "./compare-manifest.js";
import { classifyCompareOutcome, type CompareOutcome } from "./compare-outcome.js";

type Attempt = { repeat: number; outcome: CompareOutcome };
type Confusion = { expected: string; observed: string; count: number; queryIds: string[] };

function summarize(query: CompareManifest["queries"][number], attempts: Attempt[], scheduled: number, names: string[]) {
  const counts = new Map(names.map(name => [name, 0]));
  const errorCounts = { unknown_name: 0, multiple_calls: 0, malformed_reply: 0, endpoint_error: 0 };
  let none = 0;
  for (const { outcome } of attempts) {
    if (outcome.kind === "candidate") counts.set(outcome.name, counts.get(outcome.name)! + 1);
    else if (outcome.kind === "none") none++;
    else errorCounts[outcome.kind]++;
  }
  const candidates = Array.from(counts, ([name, count]) => ({ name, count }));
  return { ...query, scheduled, attempted: attempts.length, attempts, routeCounts: { candidates, none }, errorCounts,
    correct: query.expected === "none" ? none : counts.get(query.expected) ?? 0,
    scored: query.expected === "ambiguous" ? 0 : attempts.length };
}

function confusionPairs(queries: ReturnType<typeof summarize>[], order: string[]) {
  const pairs = new Map<string, Confusion>();
  for (const { expected, routeCounts, id } of queries) {
    if (expected === "ambiguous") continue;
    for (const { name: observed, count } of [...routeCounts.candidates, { name: "none", count: routeCounts.none }]) {
      if (!count || expected === observed) continue;
      const key = JSON.stringify([expected, observed]);
      const pair = pairs.get(key) ?? { expected, observed, count: 0, queryIds: [] };
      pair.count += count;
      pair.queryIds.push(id);
      pairs.set(key, pair);
    }
  }
  return [...pairs.values()].sort((a, b) => b.count - a.count ||
    order.indexOf(a.expected) - order.indexOf(b.expected) || order.indexOf(a.observed) - order.indexOf(b.observed));
}

function redactObservedNames(outcome: CompareOutcome, apiKey: string | undefined): CompareOutcome {
  if (apiKey === undefined || (outcome.kind !== "unknown_name" && outcome.kind !== "multiple_calls")) {
    return outcome;
  }

  const authorization = `Bearer ${apiKey}`;
  // Fetch trims trailing HTTP whitespace from the header value.
  const wireAuthorization = authorization.replace(/[ \t]+$/u, "");
  const wireKey = apiKey.replace(/^[ \t]+|[ \t]+$/gu, "");
  const literals = [authorization, wireAuthorization, apiKey, wireKey].filter(Boolean);
  const pattern = literals.map(value => value.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&")).join("|");
  const sensitive = new RegExp(pattern, "gu");
  const redact = (name: string) => name.replace(sensitive, "[redacted]");
  return outcome.kind === "unknown_name"
    ? { kind: outcome.kind, name: redact(outcome.name) }
    : { kind: outcome.kind, names: outcome.names.map(redact) };
}

/** Scoring contract: docs/rubric/skills-compare.md. */
export async function evaluateCompare(manifest: CompareManifest, client?: ToolChatResultClient) {
  const names = manifest.candidates.map(c => c.name);
  const queries = [];
  for (const query of manifest.queries) {
    const attempts: Attempt[] = [];
    if (client) {
      for (let repeat = 1; repeat <= manifest.runs; repeat++) {
        let apiKey: string | undefined;
        const reply = await client.chatWithToolsResult(
          [{ role: "user", content: query.text }],
          manifest.tools,
          value => { apiKey = value; }
        );
        const outcome = redactObservedNames(classifyCompareOutcome(reply, names), apiKey);
        attempts.push({ repeat, outcome });
      }
    }
    queries.push(summarize(query, attempts, manifest.runs, names));
  }
  const counts = { scheduled: 0, attempted: 0, correct: 0, scored: 0 };
  for (const query of queries) {
    counts.scheduled += query.scheduled;
    counts.attempted += query.attempted;
    counts.correct += query.correct;
    counts.scored += query.scored;
  }
  return {
    queries, confusions: confusionPairs(queries, [...names, "none"]),
    totals: { ...counts, accuracy: counts.scored ? counts.correct / counts.scored : null },
  };
}
