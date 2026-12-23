/**
 * Memory adapter: ContradictionLinter
 *
 * FR-004: detect cross-file (MEMORY.md ↔ USER.md) and intra-file
 *         (MEMORY.md ↔ MEMORY.md) contradictions.
 * FR-010: distinguish timestamped supersession from genuine contradiction.
 * NFR-001: byte-stable deterministic output — findings sorted by factAId then
 *          factBId in UTF-16 code-unit order; no Math.random(), Date.now(),
 *          or locale-dependent collation.
 * C-001: adapter boundary — src/core/ never imports memory specifics.
 * C-002: every ContradictionFinding carries a normative rubricCitation
 *        (imported from lint.ts — do NOT redeclare).
 *
 * This module is consumed by WP05 (LintReport composer). It imports types
 * from lint.ts but NEVER modifies that file.
 */

import type {
  MemoryFact,
  LintReport,
  ContradictionFinding,
  SupersessionNote,
} from "./lint.js";
import { RUBRIC_CITATION } from "./lint.js";

// Re-export the interfaces so callers can import from this module if desired.
export type { ContradictionFinding, SupersessionNote };

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/**
 * Extract a set of lowercase "content words" from a fact's text.
 * Words shorter than 3 characters or in the stop-list are omitted to reduce
 * noise. Returns a Set of strings.
 *
 * NFR-001: no locale-dependent APIs (toLocaleLowerCase → toLowerCase).
 */
const STOP_WORDS = new Set([
  "the", "and", "for", "are", "was", "has", "have", "had", "but", "not",
  "all", "one", "any", "can", "its", "our", "you", "her", "his", "they",
  "them", "their", "that", "this", "with", "from", "into", "been", "will",
  "just", "also", "some", "each", "than", "then", "more", "over", "such",
  "only", "very", "may", "out", "now", "who", "both", "your", "time",
  // Generic subject words that appear across many unrelated facts:
  "user", "prefer", "prefers", "preferred", "uses", "use", "without",
  "address", "responses", "direct", "new",
]);

function contentWords(text: string): Set<string> {
  const words = text
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
  return new Set(words);
}

// ---------------------------------------------------------------------------
// Evidence gate (mission memory-contradiction-precision #235, FR-002;
// contracts/contradiction-classification.md §2–§3)
// ---------------------------------------------------------------------------

/**
 * Parsed assertion evidence for one fact's text (data-model.md
 * §AssertionEvidence).
 */
interface AssertionEvidence {
  /** Which supported pattern matched — contract §2 precedence: copula first. */
  pattern: "copula" | "assignment";
  /**
   * `contentWords` of the subject/key, sorted and space-joined; empty when
   * the subject reduces to nothing but stopwords/short words (contract §7).
   */
  subjectKey: string;
  /** Everything after the copula/colon, trailing period stripped (lowercased). */
  value: string;
}

/**
 * Contract §2 supported patterns, parsed on the lowercased, trimmed text.
 * Copula: subject = group 1 (optional leading "the"), value = group 2 up to
 * the optional trailing period; present tense only. Assignment: key =
 * group 1, value = group 2. Precedence: the copula is tried first; the
 * assignment pattern applies only when the copula does not match.
 */
const COPULA_PATTERN = /^(?:the\s+)?(.+?)\s+(?:is|are)\s+(.+?)\.?$/; // NOSONAR - contract §2 pins the pattern verbatim; facts are bounded single lines, so the backtracking bound is linear in fact length.
const ASSIGNMENT_PATTERN = /^([^:]+):\s*(.+?)\.?$/; // NOSONAR - contract §2 pins the pattern verbatim; facts are bounded single lines, so the backtracking bound is linear in fact length.

/**
 * Parse one fact's text into an assertion (contract §2). Returns undefined
 * when neither supported pattern matches — an ambiguous fact (contract §3).
 * Pure and deterministic (NFR-001): no clock, randomness or locale collation.
 */
function parseAssertion(text: string): AssertionEvidence | undefined {
  const lower = text.toLowerCase().trim();
  const copula = COPULA_PATTERN.exec(lower);
  if (copula) {
    return {
      pattern: "copula",
      subjectKey: [...contentWords(copula[1])].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)).join(" "),
      value: copula[2],
    };
  }
  const assignment = ASSIGNMENT_PATTERN.exec(lower);
  if (assignment) {
    return {
      pattern: "assignment",
      subjectKey: [...contentWords(assignment[1])].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)).join(" "),
      value: assignment[2],
    };
  }
  return undefined;
}

/**
 * Evidence gate for a topic-related pair (contract §1 condition 4). A
 * finding requires both facts to parse, both normalized subject keys to be
 * non-empty, the key sets to be equal, and the values to differ (lowercased
 * string inequality — negation is handled by value inequality; no separate
 * polarity detector). Ambiguous pairs — unparseable fact, empty normalized
 * key, or differing keys — yield no finding: precision-first, fail-closed
 * (contract §3).
 *
 * Normative substance: the BRIEF.md `## Memory layer` section (§3.2,
 * BRIEF.md#memory-layer — the anchor RUBRIC_CITATION already cites; the
 * section is created by WP03 in the same mission PR, so the citation
 * resolves at merge).
 */
function evidenceGateHolds(textA: string, textB: string): boolean {
  const a = parseAssertion(textA);
  const b = parseAssertion(textB);
  if (a === undefined || b === undefined) return false;
  if (a.subjectKey === "" || b.subjectKey === "") return false;
  return a.subjectKey === b.subjectKey && a.value !== b.value;
}

/**
 * Return the count of shared words between two Sets.
 */
function sharedWordCount(a: Set<string>, b: Set<string>): number {
  let count = 0;
  for (const word of a) {
    if (b.has(word)) count++;
  }
  return count;
}

/**
 * Determine whether two facts are "topic-related" based on keyword overlap.
 * At least one shared content word is required.
 */
function topicRelated(factA: MemoryFact, factB: MemoryFact): boolean {
  const wordsA = contentWords(factA.text);
  const wordsB = contentWords(factB.text);
  return sharedWordCount(wordsA, wordsB) >= 1;
}

/**
 * Compare two Date-or-undefined values for ordering.
 * Returns -1 if a < b, 0 if equal or both undefined, 1 if a > b.
 */
function compareDates(
  a: Date | undefined,
  b: Date | undefined
): -1 | 0 | 1 {
  if (a === undefined && b === undefined) return 0;
  if (a === undefined) return 0; // treat missing as unordered
  if (b === undefined) return 0; // treat missing as unordered
  const diff = a.getTime() - b.getTime();
  if (diff < 0) return -1;
  if (diff > 0) return 1;
  return 0;
}

/**
 * UTF-16 code-unit string comparison (no localeCompare).
 * Returns negative if a < b, 0 if equal, positive if a > b.
 */
function utf16Compare(a: string, b: string): number {
  const minLen = Math.min(a.length, b.length);
  for (let i = 0; i < minLen; i++) {
    const diff = (a.codePointAt(i) ?? 0) - (b.codePointAt(i) ?? 0);
    if (diff !== 0) return diff;
  }
  return a.length - b.length;
}

// ---------------------------------------------------------------------------
// T006 helpers (file-local, extraction-only — identical control flow)
// ---------------------------------------------------------------------------

/**
 * Build all fact pairs to examine: MEMORY×USER (cross-file) and
 * MEMORY×MEMORY (intra-file). USER×USER pairs are excluded per rubric.
 */
function buildPairs(
  memoryFacts: MemoryFact[],
  userFacts: MemoryFact[]
): Array<[MemoryFact, MemoryFact]> {
  const pairs: Array<[MemoryFact, MemoryFact]> = [];
  // Cross-file: MEMORY × USER
  for (const memFact of memoryFacts) {
    for (const userFact of userFacts) {
      pairs.push([memFact, userFact]);
    }
  }
  // Intra-file: MEMORY × MEMORY (each distinct ordered pair once)
  for (let i = 0; i < memoryFacts.length; i++) {
    for (let j = i + 1; j < memoryFacts.length; j++) {
      pairs.push([memoryFacts[i], memoryFacts[j]]);
    }
  }
  return pairs;
}

/**
 * Classify one topic-related pair as supersession, contradiction, or neither.
 * Appends to the caller-supplied output arrays (mutation is intentional —
 * avoids allocating intermediate result objects for each pair).
 */
function classifyPair(
  factA: MemoryFact,
  factB: MemoryFact,
  contradictionFindings: ContradictionFinding[],
  supersessionNotes: SupersessionNote[]
): void {
  const cmp = compareDates(factA.timestamp, factB.timestamp);

  if (factA.timestamp !== undefined && factB.timestamp !== undefined && cmp !== 0) {
    // One supersedes the other — record as supersession, not contradiction.
    const [superseded, superseding] = cmp < 0
      ? [factA, factB]  // factA is older → superseded
      : [factB, factA]; // factB is older → superseded
    supersessionNotes.push({
      kind: "supersession",
      supersededFactId: superseded.id,
      supersedingFactId: superseding.id,
      note:
        `Fact "${superseded.id}" (${superseded.timestamp!.toISOString()}) ` +
        `superseded by "${superseding.id}" (${superseding.timestamp!.toISOString()}) ` +
        `on topic covered by: "${superseded.text.slice(0, 60)}"`,
    });
    return;
  }

  // Contradiction check: topic-related, not a supersession, and texts differ.
  if (factA.text !== factB.text) {
    // Evidence gate (contract §1 condition 4): emit only when both facts
    // parse to assertions with equal non-empty normalized subject keys and
    // differing values; ambiguous pairs fail closed with no finding (§3).
    if (evidenceGateHolds(factA.text, factB.text)) {
      contradictionFindings.push({
        kind: "contradiction",
        factAId: factA.id,
        factBId: factB.id,
        factASource: factA.source,
        factBSource: factB.source,
        factAText: factA.text,
        factBText: factB.text,
        rubricCitation: RUBRIC_CITATION,
      });
    }
  }
}

// ---------------------------------------------------------------------------
// T006 — ContradictionLinter
// ---------------------------------------------------------------------------

export class ContradictionLinter {
  /**
   * Lint two parsed fact arrays for contradictions and supersessions.
   *
   * Returns a partial LintReport containing only contradictionFindings and
   * supersessionNotes. A caller (WP05) merges these with stalenessFindings
   * to produce the full LintReport.
   *
   * Pair generation:
   *   - MEMORY × USER (cross-file)
   *   - MEMORY × MEMORY (intra-file)
   *   USER × USER pairs are NOT generated (rubric: USER.md does not self-contradict).
   *
   * Supersession rule (FR-010):
   *   - If both facts in a pair have timestamps and one is strictly newer,
   *     emit SupersessionNote (not ContradictionFinding).
   *   - Otherwise, if the facts assert contradictory values for the same topic,
   *     emit ContradictionFinding.
   *
   * NFR-001: findings are sorted by factAId → factBId in UTF-16 code-unit order
   * before return; algorithm is deterministic.
   */
  lint(
    memoryFacts: MemoryFact[],
    userFacts: MemoryFact[]
  ): Pick<LintReport, "contradictionFindings" | "supersessionNotes"> {
    const contradictionFindings: ContradictionFinding[] = [];
    const supersessionNotes: SupersessionNote[] = [];

    const pairs = buildPairs(memoryFacts, userFacts);

    for (const [factA, factB] of pairs) {
      if (!topicRelated(factA, factB)) continue;
      classifyPair(factA, factB, contradictionFindings, supersessionNotes);
    }

    // NFR-001: sort findings deterministically by factAId → factBId (UTF-16
    // code-unit order). No localeCompare.
    contradictionFindings.sort((a, b) => {
      const byA = utf16Compare(a.factAId, b.factAId);
      if (byA !== 0) return byA;
      return utf16Compare(a.factBId, b.factBId);
    });

    return { contradictionFindings, supersessionNotes };
  }
}
