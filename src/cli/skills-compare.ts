import { loadCompareManifest } from "../adapters/skills/compare-manifest.js";
import { evaluateCompare } from "../adapters/skills/compare.js";
import { makeClientWithTools } from "../core/behavioral/client.js";
import { budgetClient, type RequestBudget } from "../core/behavioral/request-budget.js";
import type { EndpointConfig } from "../core/behavioral/types.js";

function endpointIdentity(raw: string | undefined) {
  if (raw === undefined) return null;
  let origin: string | null = null;
  try {
    const url = new URL(raw);
    if (url.protocol === "http:" || url.protocol === "https:") {
      origin = url.origin;
      // Check the original spelling before URL normalization can erase delimiters or dot segments.
      const rawParts = /^https?:\/\/([^/?#@\\\s]+)(\/[^?#\\\s]*)?$/iu.exec(raw);
      const path = rawParts?.[2] ?? "/";
      if (rawParts && raw.trim() === raw && ["/", "/v1", "/v1/"].includes(path)) {
        return { status: "usable", origin, path: path === "/" ? "/" : "/v1" };
      }
    }
  } catch { /* Unparseable configurations still produce per-attempt evidence. */ }
  return { status: "indeterminate", origin, path: null };
}

async function collect(path: string, configure: () => { baseUrl: string | undefined; model: string; apiKeyEnv: EndpointConfig["apiKeyEnv"] }, budget?: RequestBudget) {
  const manifest = loadCompareManifest(path);
  const { baseUrl, model, apiKeyEnv } = configure();
  const client = baseUrl === undefined ? undefined : makeClientWithTools({ baseUrl, model, apiKeyEnv });
  const result = await evaluateCompare(manifest, client && budget ? budgetClient(client, budget) : client);
  const interrupted = result.queries.some(query => query.status === "errored");
  return {
    schemaVersion: 1, status: interrupted ? "errored" : client ? "completed" : "not_configured",
    candidates: manifest.candidates.map(({ name, descriptionSha256 }) => ({ name, descriptionSha256 })),
    settings: { offeredOrder: manifest.candidates.map(c => c.name), runs: manifest.runs, model,
      toolChoice: "auto", sampling: {}, endpointIdentity: endpointIdentity(baseUrl) },
    ...result,
  };
}

function label(value: string): string {
  return JSON.stringify(value).replace(/[|\u007f-\u009f\u2028\u2029]/gu, char =>
    `\\u${char.charCodeAt(0).toString(16).padStart(4, "0")}`);
}

function human(report: Awaited<ReturnType<typeof collect>>) {
  const lines = [`Status: ${report.status}`, "Query ID | Expected | Observations | Correct/scored"];
  for (const q of report.queries) {
    const observations = q.routeCounts.candidates.filter(c => c.count).map(c => `${label(c.name)} × ${c.count}`);
    if (q.routeCounts.none) observations.push(`none × ${q.routeCounts.none}`);
    for (const [kind, count] of Object.entries(q.errorCounts)) {
      if (!count) continue;
      const names = q.attempts.flatMap(({ outcome }) => {
        if (outcome.kind !== kind) return [];
        if (outcome.kind === "unknown_name") return [label(outcome.name)];
        return outcome.kind === "multiple_calls" ? outcome.names.map(label) : [];
      });
      observations.push(`${kind} × ${count}${names.length ? " (" + names.join(", ") + ")" : ""}`);
    }
    if (q.reason) observations.push(q.reason);
    lines.push([label(q.id), label(q.expected), observations.join(", ") || "no observations",
      q.expected === "ambiguous" ? "unscored" : `${q.correct}/${q.scored}`].join(" | "));
  }
  lines.push("Confusions:");
  if (!report.confusions.length) lines.push("  none");
  for (const p of report.confusions) lines.push(`  ${label(p.expected)} → ${label(p.observed)} × ${p.count}: ${p.queryIds.map(label).join(", ")}`);
  const t = report.totals;
  lines.push(`Scheduled: ${t.scheduled}  Attempted: ${t.attempted}  Scored: ${t.scored}  Correct: ${t.correct}  Accuracy: ${t.accuracy ?? "unavailable"}`);
  return lines.join("\n");
}

export async function runSkillsCompare(path: string, json: boolean, configure: Parameters<typeof collect>[1], outLine: (s: string) => void, budget?: RequestBudget) {
  const report = await collect(path, configure, budget);
  outLine(json ? JSON.stringify(report) : human(report));
  if (report.status !== "completed") return 2;
  const errors = report.queries.some(q => Object.values(q.errorCounts).some(count => count > 0));
  return errors || report.totals.correct !== report.totals.scored ? 1 : 0;
}
