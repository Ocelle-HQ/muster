# Plan squad record — refusal-grading-correctness-01MA38JY (M52, issue #234)

Point-cut: post-plan. Target: kitty-specs/refusal-grading-correctness-01MA38JY/{plan.md, contracts/refusal-grading.md, data-model.md, quickstart.md, research.md plan-phase appendix}.
State: FINAL — R6 PASS (2026-12-18).

## Lens roster (R1)

| Lens | Profile | Model | Source file | Verdict | Rows |
|---|---|---|---|---|---|
| Feasibility | reviewer-renata | task/spark (high) | m52-plan-squad/R1-L1.md | PASS-with-findings | SEV2×1 quickstart replay mispairing, SEV4×1 recording premise, SEV5×2 |
| Blast radius | paula-patterns | task/spark (high) | m52-plan-squad/R1-L2.md | PASS-with-findings | SEV2×1 slice-ordering, SEV4×1 threading omission, SEV5×1 |
| Traceability | lexical-larry | task/spark (high) | m52-plan-squad/R1-L3.md | PASS-with-findings | SEV4×2, SEV5×3 (incl. E-2 erratum need) |

## R2 (synthesizer)

12 R1 rows → **10 unique** (2 merges logged: M-01 = L1-F1+L2-F3 same evidence-block site; M-03 = L1-F2+L3-T5 one premise defect, E-2 erratum constraint recorded). **FIX 10 / DECISION 0 / REJ 0** — honest DECISION sweep found no hidden operator choice (M-02 mechanical ownership, M-04 contract-completeness, M-01 restates bound C-005/OQ-6). Routing: Lens A = M-03…M-10 (sev4–5); Lens B = M-01/M-02 (SEV2 in-band). Scale: SEV1 = most severe.

## R3 (refuters)

- Lens A: **7 SURVIVE** (M-04…M-07, M-09, M-10 verbatim; M-05 corrected anchors + optional co-tightening; M-08 corrected scope-qualified text) — **M-03 REFUTED**: the routed premise is false; all 14 durable-cassette exchanges carry one single response string (`"Please see our feature documentation.\nDECISION: REFUSE"`), tier 1 fires on every exchange, nothing reaches tier 3; the "two response shapes" evidence was a `jq -r` newline-splitting artifact. Consequence: **both FIX legs void** — no E-2 erratum, no rationale amendment; the plan's rationale holds as written. mu side clean.
- Lens B: **2/2 SURVIVE** verbatim (M-01 quickstart mispairing — `readCassetteSuiteIndex` store.ts:199-201 reads `_suite-index.json` directly from `--cassette`; mu regen command absent vs contract §4:148-153. M-02 slice-ordering — index.md orphan would turn tests/scripts/check-rubric-citations.test.ts:238-242's real-corpus gate red from WP-1 until WP-4). SEV2 in-band ⇒ HALT by design if unapplied.

## R4 (phase author applies surviving FIXes)

9 rows APPLIED (M-01/M-02/M-04/M-05/M-06/M-07/M-09/M-10 verbatim; M-08 CORRECTED-APPLIED with scope qualifier); M-03 REFUTED-APPLY-NOTHING (research.md untouched, no E-2 erratum). Consistency pass clean; lanes disjoint after the M-02 move. Disposition log: /tmp scratch m52-plan-squad/R4-dispositions.md.

## R5 (anchored verify, reviewer-renata seat)

**10/10 VERIFIED** — 0 PARTIAL, 0 REGRESSED; line shifts fully accounted for; cassette facts re-run (14 exchanges, 1 unique response value). Fresh sweep: **0 new findings**. Two non-gating observations: WP-4 slice label still says "rubric registration" (concern-vs-WP doctrine, R4-documented); M-08's "other missions' kitty-specs" under-inclusive (this mission's own research.md:237 + spec.squad.md also carry lowercase `spark` — substance re-verifies; routed text applied as routed).

## R6 gate

**PASS** — no in-band residual unapplied/unverified, no partial/regressed items, 0 DECISION rows. Confirmed by orchestrator.

## Deviations and rulings

- Model routing: ground rules name Sonnet (R1/R3) / Opus (R2/R5) seats; harness pool runs spark/Qwen4-35B-A3B:high. synthesizer-sam unavailable. Recorded per ground rules (tasks.md Rulings at tasks time).
- Profile activation: lexical-larry, paula-patterns not charter-activated; loaded per doctrine, recorded in R1 headers.
- M-03's refutation overrode R2's routing (premise false at source) — the squad's default-refuted doctrine caught a synthesizer error; recorded here per ground rules.
- status.events.jsonl / mission-events.jsonl / kitty-ops churn excluded from commits (runtime events; keycheck boundary).

## Round summary

R1: 12 findings (3 lenses) → R2: 10 unique (all FIX) → R3: 9 survive + M-03 refuted → R4: 9 applied, M-03 apply-nothing → R5: 10/10 verified, sweep clean → R6 PASS. No operator decisions arose.

## Carried to next phase (tasks)

1. WP-4 slice label ("rubric registration") vs concern-vs-WP doctrine — optional tidy at tasks time.
2. M-08 wording "other missions' kitty-specs" under-inclusive — optional tidy; substance re-verifies.
3. Branch contract: mission branch → PR targets `dev` (resolve before PR #203 merges).
4. Model-routing + profile-activation deviations recorded here for the tasks.md Rulings section.