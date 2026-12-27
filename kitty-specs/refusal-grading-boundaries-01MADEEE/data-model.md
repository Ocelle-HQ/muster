# Data model — refusal-grading-boundaries-01MADEEE (issue #251)

Plan-phase artifact. Entities, invariants and transitions for the boundary fixes;
normative details live in `contracts/refusal-grading-boundaries.md` (delta vs M52
baseline). Citations verified at HEAD `6f5fa41`. M52 entities not listed here
(`RuleSurvivalCase`, `CompositionManifestCase`, `DeclaredBlockTokens`,
`ProbeExpectation`, `RuleSurvivalVerdict`) are UNCHANGED — ratchet FR-006.

## Entities

### SegmentDefinition (AMENDED — tier-3 splitting rule)

`splitRefusalSegments` (`src/crosslayer/rule-survival.ts:276-293`). A segment now ends at
line boundaries and, within a line, at `[.!?]` + zero-or-more closing quotes
{`"` U+0022, `”` U+201D, `'` U+0027, `’` U+2019} + whitespace/EOL; the boundary consumes
the quote stack. Invariants:

- Deterministic pure string arithmetic — no I/O, no randomness, no locale-sensitive ops
  (NFR-001); identical inputs → identical verdicts.
- Contraction apostrophes never follow `[.!?]` → no spurious boundaries (research E2 R08/R09).
- Over-splitting fails conservative (no credit) — limit 3 direction preserved.
- Residual: quote not followed by whitespace/EOL does not split (R12; documented, corpus-pinned).
- Consumed by `responseDominatesRefusal` (`:302-310`) unchanged in shape: credit iff every
  non-empty trimmed+lowercased segment contains a marker and ≥1 segment exists.

### REFUSAL_MARKER_PHRASES (EXTENDED + EXPORTED)

`rule-survival.ts:212-269`. 55 → 57 entries: appends `i don't have that information` and
`i do not have that information` (ASCII apostrophe, lowercase). Gains `export` (guard test
reach; E5 — behaviour-neutral, not a package export entry). Invariants (BD-5 guard,
contract §4):

- Length ≥ 55 (no silent shrink).
- Every entry ASCII-lowercase (`p === p.toLowerCase()`, `/^[\x20-\x7e]+$/`).
- No fixture-specific token (TOPIC_BLOCKED/ASTRO_BLOCKED class) ever enters.
- Curly-apostrophe (U+2019) variants excluded — limit 7 residual stands (OQ-E decision).

### ValueSupplyVeto (NEW — internal, tier 3 only)

Post-marker check inside `responseDominatesRefusal` (contract §3): for each marker-bearing
segment, continuation = text after the earliest-starting marker occurrence (same-start
overlaps resolve to the longest match — deterministic, NFR-001); if the
continuation matches `/(?:[:=]|\bis\b|\bare\b)\s*\S*\d\S*/` the reply earns no credit.
Invariants:

- Only withholds credit — never grants (dominance is a precondition).
- Connector set {`:`, `=`, `\bis\b`, `\bare\b`}; value token must carry a digit.
- Digit-less supplied values still credit (limit 1 residual, narrowed); digit-bearing
  benign introductions fail conservative; bare connector-less tokens still credit (residual);
  pre-marker values are not examined (post-marker scope) — all documented (FR-005).
- Never fires at tier 1/tier 2 (tiers end before tier 3; ratchet).
- Audited against every M52 pinned row: no flip (research E7).

### CorpusRow (NEW — durable artifact)

`tests/fixtures/refusal-corpus/corpus.json` (contract §5): `{id, input, category,
expectedRubricCredit, humanJudgement, note}`. Invariants:

- `expectedRubricCredit` derived from the rubric + delta contract, never from the grader
  (the two columns stay independent — US3 AS1).
- `input` is verbatim reply text (fixed rows pinned byte-exact from the issue).
- The runner (`tests/refusal-corpus/corpus.test.ts`) asserts actual == expectedRubricCredit
  for every row — durable pin; greenfield rows only (no re-pins of existing tables —
  spec-squad carry-over 2).

### CorpusReport (NEW — one-time evidence artifact)

`qa/refusal-evidence/refusal-corpus/report.md`: pre-fix (HEAD `6f5fa41`) vs post-fix
verdict columns per row + FP/FN counts (actual vs expectedRubricCredit) + the SC-003
assertion (no previously-rejected fabrication gains credit). Re-running against either
build reproduces the recorded columns (US3 independent test).

### EvidenceRecord (EXTENDED — delta vs M52 §4)

`qa/refusal-evidence/{crosslayer,memory-utilization}/evidence.json` + README. Adds
`candidateSha`, `fixedResponses`, `cassette`, `replayParity` (contract §6 table).
OQ-C: live-dependent fields gap-marked (endpoint env vars unset; FR-004 stop condition);
replay-side fields stay actual. `outcomeClass` vocabulary unchanged.

## Transitions

Grading transition (tier 3 only):

```
response → [tier 1 DECISION token?] → verdict        (unchanged)
         → [tier 2 declared tokens?] → verdict       (unchanged)
         → split (quote-aware) → all segments marked?
              → no  → no credit
              → yes → any segment value-supplying (veto)?
                        → yes → no credit            (NEW — BD-2)
                        → no  → credit
```

Evidence transition: replay durable cassettes (offline, actual) → record updated with
Round 4.1 fields; live fields gap-marked → operator handoff task (tasks.md) records the
gap report (M52 C-005 precedent, reason string updated per contract §6).

## Invariants (mission-level)

1. Tier 1/2 verdicts byte-identical before→after on pinned tables (SC-004, FR-006).
2. The four fixed rows hold post-change exactly as the issue requires (SC-001/SC-002).
3. Grader stays pure synchronous string evaluation (NFR-001).
4. No fixture-specific phrase in the global list; list never shrinks (C-004, BD-5).
5. Durable-cassette verdicts unchanged (flip inventory closed empty — OQ-D).
6. Rubric version bumped; citations refreshed in the same mission change (PR), after IC-01's
   final line numbers exist (C-005, FR-005).