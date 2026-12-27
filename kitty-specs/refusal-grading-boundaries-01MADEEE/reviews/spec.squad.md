# Spec squad record — refusal-grading-boundaries-01MADEEE (issue #251)

Point-cut: post-spec. Target: kitty-specs/refusal-grading-boundaries-01MADEEE/spec.md.
State: FINAL — R6 PASS (2026-12-22).

## Lens roster (R1)

| Lens | Profile | Model | Source file | Verdict | Rows |
|---|---|---|---|---|---|
| Feasibility / current-state | reviewer-renata | task/spark (high) | /tmp/rgb-spec-squad/R1-L1.md | current-state has ERRORS; behavioural core SOUND | 6 (1×sev2-citation ×3, 1×sev3, 2×sev4 nits) |
| Blast radius | paula-patterns | task/spark (high) | /tmp/rgb-spec-squad/R1-L2.md | INCOMPLETE (spec fixes named) | 7 (1×sev2, 2×sev3, 2×sev4, 2×sev5) |
| Traceability | lexical-larry | task/spark (high) | /tmp/rgb-spec-squad/R1-L3.md | SOUND | 5 (1×sev3, 2×sev4, 2×sev5) |

Profiles loaded via `spec-kitty agent profile show` per doctrine; lexical-larry and paula-patterns
not activated in this charter (fields applied at profile level, noted honestly in the R1 headers).

## R2 (synthesizer seat)

18 R1 rows → **17 unique** after 1 merge (A1: L1-F3 + L3-F2 → R2-03, spec.md:182 range-overshoot;
severity disagreement adjudicated from source to unified sev3). **FIX 12 / DECISION 1 / REJ 4.**
CONFIRMED 16, PARTIAL 1 (R2-09), OVERTURNED 0. Scale normalized to higher=worse (all lenses were
locally lower=worse); no row reached unified sev4–5. Key adjudications: A2 (R2-09 dc-cassette
significance overturned — dc suite never invokes the refusal grader); A3 (gate is symbol-presence
only → stale ranges stay GREEN; strengthens R2-08). Ledger: /tmp/rgb-spec-squad/R2-merged.md.

## R3 (refuters)

- Seat A (R2-07/09/12/13/17 — DECISION+REJ rows): **5/5 SURVIVE** as labelled; corrections: R2-13
  "~7 entries indirectly pinned by behavioural rows" (sharpened option b); R2-17 ref count is four,
  not two; R2-07 attribution nits. New findings: none.
- Seat B (12 FIX rows): **12/12 SURVIVE**; corrections: R2-10 evidence (18 judged-lift probes + 1
  cap-of-zero, not "2×18"; no ordinal/run key in the recording); R2-11 fix narrowed (rubric:87
  duplicate is shift-safe and accurate — no edit; only index.md:31 prose); R2-16 relabel wording
  ("normative content preserved", not "verbatim"). New finding: **N-1 (sev1)** — index.md:31
  mislabels :165/:183 as docstring citations. Folded into R2-11's edit.

## R4 (phase author applies surviving FIXes)

All 12 FIX rows + N-1 applied to spec.md; BD-5 (R2-13 DECISION → operator: unit-test) recorded and
encoded in FR-002; OQ-D marked CLOSED with jq-verified facts; four fixed rows pinned verbatim in a
table under Measurable Outcomes; REJ rows R2-07 (list carried into (e)/FR-005), R2-09, R2-12
(→ plan), R2-17 dispositioned as no-ops. Disposition log: /tmp/rgb-spec-squad/R4-dispositions.md
(17/17 dispositioned, none dropped). No errata needed (no research.md yet at post-spec).

## R5 (anchored verify, reviewer-renata seat)

**17/17 rows VERIFIED** — 0 PARTIAL, 0 REGRESSED; every fix located at its post-edit line with
spec quotes; repo-side facts re-checked at HEAD (client.ts:274, per-suite manifest names,
TOPIC_BLOCKED fixture lines, rubric prose lines, gate script/test, 55-entry inventory, DM file).
Fresh sweep **CLEAN**: fixed-rows table byte-identical to the Mission Source quote rows; all
cross-refs resolve; no citation staled by the edits. Report: /tmp/rgb-spec-squad/R5-rN.md.

## R6 gate

**PASS** — no residual above sev3 (highest surviving unified sev is sev3, all VERIFIED); no
anchored item partial or regressed at sev4+. Confirmed by orchestrator (2026-12-22).

## Deviations and rulings

- Model routing: ground rules name Sonnet (R1 lenses) / Opus (R2, R4, R5) seats; this harness's
  task agents run on the available pool (spark/Qwen4-35B-A3B:high). synthesizer-sam profile
  unavailable. R4 seat = orchestrator as phase author. Deviation recorded per ground rules (same
  precedent as M52); tasks.md Rulings carries it forward.
- BD-4 cap (≤4 concurrent subagents): R1 ran 3 lenses — within squad.md's 3–5 band; no departure
  needed beyond the cap itself (recorded in Rulings at tasks time).
- Operator decisions: BD-1..BD-4 (triage DMs) + BD-5 (squad DECISION R2-13, DM
  `01MADJ3SRDB56AX16D4441JPHH`). OQ-18 bound as C-003/BD-2 per the issue's own preference.

## Round summary

R1: 18 rows (3 lenses) → R2: 17 unique, FIX 12 / DECISION 1 / REJ 4 → R3: 17/17 survive + 3 fix
corrections + 1 new (N-1) → R4: 17/17 dispositioned, 13 applied → R5: 17/17 verified, sweep clean
→ R6 PASS. One operator DECISION arose (R2-13) and was answered (unit-test guard).

## Carried to next phase

1. **12-citation shift list** (rubric canonical citations targeting rule-survival.ts lines ≥270) —
   bound into spec (e)/FR-005; the plan's WP checklist must carry the exact list and refresh every
   citation in the same change (gate is symbol-presence only — gate-green ≠ refreshed).
2. **Greenfield rows**: the durable-artifact flip surface is empty (OQ-D closed); every SC-001/SC-002
   regression row is a greenfield red-first addition — no re-pins of existing tables.
3. **OQ-A/OQ-B/OQ-C/OQ-E remain open** for plan (boundary-rule character set; corpus home +
   labelling ownership + fixed-response selection; live Spark endpoint feasibility with FR-004's
   stop condition; exact marker forms incl. curly-apostrophe decision).
4. **BD-5 guard test** lands inside FR-002's surface (inventory lower bound, ASCII-lowercase shape,
   no fixture-specific token; red-first).
