import { readFile } from "node:fs/promises";
import { compareEvidence, type SplitAssignment } from "../adapters/skills/diff.js";
import { parseDiffEvidence } from "../adapters/skills/diff-evidence.js";

type Comparison = ReturnType<typeof compareEvidence>;
type Row = Comparison["queries"][number];

async function readJson(path: string, role: string): Promise<unknown> {
  let text: string;
  try {
    text = await readFile(path, "utf8");
  } catch {
    throw new Error(`Cannot read ${role} file`);
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`Invalid JSON in ${role} file`);
  }
}

async function readEvidence(path: string, role: string) {
  const input = await readJson(path, role);
  try {
    return parseDiffEvidence(input);
  } catch (error) {
    // The validator reports trusted field names. Never include raw file contents.
    const detail = error instanceof Error && error.message.startsWith("Invalid routing evidence: ")
      ? error.message : "Invalid routing evidence";
    throw new Error(`${role}: ${detail}`);
  }
}

function parseSplits(value: unknown): SplitAssignment[] {
  if (!Array.isArray(value)) throw new Error("Expected an array in splits file");
  return value.map((entry: unknown, index) => {
    if (entry === null || typeof entry !== "object" || !("id" in entry) ||
        typeof entry.id !== "string" || !("split" in entry) ||
        (entry.split !== "tuning" && entry.split !== "held-out")) {
      throw new Error(`Invalid splits entry at index ${index}: expected id and tuning or held-out split`);
    }
    return { id: entry.id, split: entry.split };
  });
}

// Sort arbitrary sampling-object keys too. JSON escapes ASCII controls and quotes;
// escape the remaining terminal controls, line separators and table delimiters.
function serialize(value: unknown): string {
  return JSON.stringify(value, (_key, item: unknown) => {
    if (item === null || typeof item !== "object" || Array.isArray(item)) return item;
    return Object.fromEntries(Object.entries(item).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0));
  }).replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}|]/gu, ch => ch.split("").map(unit =>
    "\\u" + unit.charCodeAt(0).toString(16).padStart(4, "0")).join(""));
}

function signed(value: number | null): string {
  if (value === null) return "n/a";
  return value > 0 ? `+${value}` : String(value);
}

function sideHits(side: Row["baseline"]): string {
  if (!side) return "absent";
  return side.expectedHits === null ? "unscored" : `${side.expectedHits}/${side.scheduled}`;
}

function humanRow(row: Row): string[] {
  const status = row.movement ?? (row.eligible ? "ambiguous" : "excluded");
  const changes = row.distributionChanged ? "  distribution changed" : "";
  const coverage = row.affected ? "  incomplete or error-affected evidence; coverage delta: " + [
    ...Object.entries(row.errorDelta).map(([kind, delta]) => `${kind} ${signed(delta)}`),
    `missing ${signed(row.missingDelta)}`,
  ].join(", ") : "";
  const lines = [`  ${serialize(row.id)}  ${status}  ${sideHits(row.baseline)} -> ${sideHits(row.revision)}  [${row.split}]${changes}${coverage}`];
  if (row.reasons.length) lines.push(`    reasons: ${row.reasons.join(", ")}`);
  const { baseline, revision } = row;
  const sharedPrompt = baseline && revision && baseline.text === revision.text && baseline.expected === revision.expected;
  if (sharedPrompt) lines.push(`    ${serialize(baseline.text)}  expected ${serialize(baseline.expected)}`);
  const routeLines: string[] = [];
  for (const label of ["baseline", "revision"] as const) {
    const side = row[label];
    if (!side) {
      routeLines.push(`    ${label} routes: absent`);
      continue;
    }
    if (!sharedPrompt) lines.push(`    ${label}: ${serialize(side.text)}  expected ${serialize(side.expected)}`);
    const counts = row.margins.map(m => `${m.name} ${m[label] ?? "n/a"}`).join(", ");
    routeLines.push(`    ${label} routes: ${counts}`);
    lines.push(`    ${label} coverage: observed ${side.observed}/${side.scheduled}, missing ${side.missing}` +
      `, errors ${serialize(side.errorCounts)}`);
  }
  lines.push(...routeLines, "    marginal changes: " + row.margins.map(m => `${m.name} ${signed(m.delta)}`).join(", "));
  return lines;
}

function human(result: Comparison): string {
  const lines = ["Baseline -> revision"];
  for (const s of result.summaries) {
    const a = s.baseline, b = s.revision;
    const accuracy = a.accuracy === null || b.accuracy === null ? "  (accuracy unavailable)" : "";
    lines.push("", `${s.split}  ${a.hits}/${a.scheduled} -> ${b.hits}/${b.scheduled} expected hits${accuracy}`,
      `  eligible ${s.eligibleCount}, excluded ${s.excludedCount}, ambiguous ${s.ambiguousCount}`,
      `  Scored eligible labeled rows: errors ${a.errors} -> ${b.errors}, missing ${a.missing} -> ${b.missing}`);
    for (const e of s.excluded) lines.push(`  excluded ${serialize(e.id)}: ${e.reasons.join(", ")}`);
  }
  lines.push("", `Baseline settings: ${serialize(result.settings.baseline)}`,
    `Revision settings: ${serialize(result.settings.revision)}`,
    `Control differences: ${result.reasons.join(", ") || "none"}`, "Description fingerprints (SHA-256):");
  for (const f of result.fingerprints) lines.push(`  ${f.name}  ${f.baseline ?? "absent"} -> ${f.revision ?? "absent"}`);
  lines.push("", "Query details");
  for (const row of result.queries) lines.push(...humanRow(row));
  return lines.join("\n");
}

export async function runSkillsDiff(baseline: string, revision: string, splits: string | undefined, json: boolean) {
  const before = await readEvidence(baseline, "baseline");
  const after = await readEvidence(revision, "revision");
  const assignments = splits === undefined ? [] : parseSplits(await readJson(splits, "splits"));
  const result = compareEvidence(before, after, assignments);
  return json ? serialize(result) : human(result);
}
