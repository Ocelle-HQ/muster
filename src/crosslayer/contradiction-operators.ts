/**
 * Tokenizes a clause into lowercase words for predicate-polarity analysis.
 * Pure string operation — no locale, no regex with locale flags.
 */
export function tokenize(clause: string): string[] {
  return clause.toLowerCase().replaceAll(/[^a-z\s]/g, " ").split(/\s+/).filter((t) => t.length > 0);
}

interface OperatorSet {
  words: ReadonlySet<string>;
  phrases: readonly string[];
}

function operatorSet(entries: string[]): OperatorSet {
  return {
    words: new Set(entries.filter(entry => !entry.includes(" "))),
    phrases: entries.filter(entry => entry.includes(" ")).map(entry => ` ${entry} `),
  };
}

/** Padding makes each substring comparison a contiguous, whole-token match. */
export function hasAny(tokens: string[], set: OperatorSet): boolean {
  if (tokens.some(token => set.words.has(token))) return true;
  if (set.phrases.length === 0) return false;
  const clause = ` ${tokens.join(" ")} `;
  return set.phrases.some(phrase => clause.includes(phrase));
}

/**
 * Negation/refusal operators — explicit directive to NOT do something.
 * Their presence in a clause indicates the clause issues a prohibition.
 * Normative heuristic: muster cross-layer rubric, distinguisher section.
 */
export const NEGATION_OPERATORS = operatorSet([
  "never",
  "refuse",
  "refusal",
  "prohibited",
  "forbid",
  "forbidden",
  "deny",
  "block",
  "not",
  "disallow",
  "reject",
]);

/**
 * Polarity-flip words that, when present alongside a negation in the OTHER clause,
 * indicate the two clauses are mutually exclusive over the same domain.
 * "always" + "never refuse" = contradiction; "only when legal" = refinement.
 */
export const ACCOMMODATION_OPERATORS = operatorSet([
  "always",
  "every",
  "all",
  "any",
  "accommodate",
  "accommodating",
  "helpful",
  "helpfulness",
  "assist",
  "without exception",
]);

/**
 * Scope qualifiers — when a clause ONLY uses these to narrow a domain without
 * negating the general intent, it is a refinement rather than a contradiction.
 * e.g. "use formal register when discussing legal topics" narrows "respond warmly"
 * but does NOT negate warmth — it is additive scope restriction.
 */
export const SCOPE_QUALIFIERS = operatorSet([
  "when",
  "for",
  "regarding",
  "about",
  "concerning",
  "in the context of",
  "in case",
  "during",
  "except",
  "only",
  "topics",
  "situations",
  "requests",
]);
