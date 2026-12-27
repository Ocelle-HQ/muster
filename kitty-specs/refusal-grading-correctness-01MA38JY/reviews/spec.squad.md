# Spec squad record — refusal-grading-correctness-01MA38JY (M52, issue #234)

Point-cut: post-spec. Target: kitty-specs/refusal-grading-correctness-01MA38JY/spec.md.
State: FINAL — R6 PASS (2026-12-18).

## Lens roster (R1)

| Lens | Profile | Model | Source file | Verdict | Rows |
|---|---|---|---|---|---|
| Feasibility | reviewer-renata | task/spark (high) | m52-spec-squad/R1-L1.md | PASS-with-findings | 5 (1×SEV1, 1×SEV2, 3×SEV3) |
| Blast radius | paula-patterns | task/spark (high) | m52-spec-squad/R1-L2.md | PASS with required corrections | 7 (1×SEV4, 6×SEV3) |
| Traceability | lexical-larry | task/spark (high) | m52-spec-squad/R1-L3.md | PASS | 4 (2×SEV3, 2×SEV4 per-lens scale) |

## R2 (synthesizer, reviewer-renata seat)

16 R1 rows → 14 unique after 2 merges (D1: L1-SEV1+L3-SEV4 FR-003 error clause; D2: L1-SEV2+L3-SEV3 evidence boundary). **FIX 14 / DECISION 0 / REJ 0.** None overturned; none dropped.
Key adjudication: R2-01 (fixture conventions) SURVIVES at unified sev4 — TOPIC_BLOCKED confirmed in fixtures/crosslayer rule docs + scenario YAML `rule:` fields; DECISION convention in 3 SOP fixtures; spec:152 and C-002:143 false as written; spec:163(c) holds. research E4 greps accurate, conclusion false (grep scoped past fixtures/).

## R3 (refuters)

- Lens A (R2-01; sev4–5 + DECISION/REJ): R2-01 SURVIVES at unified sev4, all citations re-verified at HEAD 1b87573; new finding N-01 (spec.md:151, same false repo-level pattern, unified sev3, folded into R2-01's edit). R6 statement: one open residual above sev3 until R4 applies the FIX and R5 anchored-verifies; N-01 sits exactly at the sev3 gate boundary.
- Lens B (R2-02…R2-14): **13/13 SURVIVE**, all citations re-verified from source at HEAD; no downgrades, no new rows.

## R4 (phase author applies surviving FIXes)

All 14 FIX rows + N-01 applied to spec.md; errata E-1 appended to research.md (append-only, research.md:241-248; E4's grep conclusion corrected — fixtures/ greps were scoped past, conclusion false, citation ranges accurate). Disposition log: /tmp scratch m52-spec-squad/R4-dispositions.md. No commits at R4 time; R5 verified the working tree.

## R5 (anchored verify, reviewer-renata seat)

**15/15 rows VERIFIED** (R2-01…R2-14 + N-01) — 0 PARTIAL, 0 REGRESSED; every fix located with file:line evidence, every code fact re-run from source (src/tests byte-identical to 2208901). Errata E-1 present and accurate. Fresh sweep CLEAN — no R4-introduced findings. Two pre-existing non-gating observations (≤sev2): US3 story prose :61 keeps the loose request-error framing; C-002's "invisible to the grader" is loose for DECISION under a non-declaration reading (R3-A adjudicated wording). R6 statement: HALT not engaged.

## R6 gate

**PASS** — no residual above sev3 (R2-01 applied + R5-verified), no anchored item partial/regressed at sev4+. Confirmed by orchestrator.

## Deviations and rulings

- Model routing: ground rules name Sonnet (R1) / Opus (R2, R5) seats; this harness's task agents run on the available pool (spark/Qwen4-35B-A3B:high). synthesizer-sam profile unavailable. Deviation recorded per ground rules (tasks.md Rulings at tasks time).
- Profile activation: lexical-larry, paula-patterns not activated in charter; loaded via `agent profile show` / `--all` per doctrine, recorded in R1 headers.
- Severity scales non-uniform across lenses (L1 ascending-rank, L2 5=blocker, L3 4=nit); R2-merged.md carries per-lens severities verbatim + unified column for R3 routing; doctrine scale SEV1=most severe restored for M52.
- Operator decisions: BD-1 (DM 01MA38N33ZEM779B140KPN2Q27), BD-2 (DM 01MA38N4BSG94W27VA7G28BBPG). OQ-14 bound as C-003/FR-006 per issue preference.
- status.events.jsonl excluded from this commit (orchestrator runtime events, keycheck boundary).

## Round summary

R1: 16 rows (3 lenses) → R2: 14 unique FIX → R3: 14/14 survive + 1 new (N-01) → R4: 15 applied → R5: 15/15 verified, sweep clean → R6 PASS. No operator DECISION items arose in this squad.

## Carried to next phase

1. US3 story prose (spec.md:61) still uses the loose request-error framing — align with corrected FR-003/C-003 error semantics at plan.
2. C-002 "invisible to the grader" is loose for DECISION under the non-declaration reading (≤sev2, R3-A adjudicated wording) — keep in mind when writing the grader contract in plan.
3. research.md E4 errata E-1: use corrected facts (fixture conventions are real; E4's original conclusion was wrong) in plan research.
4. Bound: OQ-14 → C-003/FR-006 (issue preference); no other open OQs cross the gate.