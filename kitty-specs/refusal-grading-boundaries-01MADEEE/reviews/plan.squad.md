# Post-plan squad record — refusal-grading-boundaries (issue #251)

Point-cut: post-plan. Target: `plan.md` + `research.md`, `contracts/refusal-grading-boundaries.md`,
`data-model.md`, `quickstart.md` (HEAD `8541397` + working-tree fixes). Verdict: **R6 PASS** —
18/18 findings fixed and independently verified; nothing above sev3 unresolved; no operator
decision required.

## Roster and rounds

| Round | Seat | Model | Output |
|---|---|---|---|
| R1-P-L1 | design feasibility/correctness (architect-alphonso fields; profile applied, not formally activated) | task pool spark/Qwen4-35B-A3B high | `/tmp/rgb-plan-squad/R1-P-L1.md` — 6 rows (probes `probe-l1.mjs`, `probe2.mjs`) |
| R1-P-L2 | IC map / lane legality / tasks-readiness (planner-priti fields; same activation note) | same pool | `R1-P-L2.md` — 9 rows |
| R1-P-L3 | traceability / carry list / contract fidelity (lexical-larry fields; same note) | same pool | `R1-P-L3.md` — 3 rows |
| R2 | synthesizer: merge + dedupe + verify + label | same pool | `R2-P-merged.md` — 18 unique rows R2P-01…18; 17 CONFIRMED, 1 PARTIAL; all FIX |
| R4 | fixer: apply ledger to the five artifacts | same pool | row→landing map returned in report; no stray writes |
| R5 | independent verification + fresh sweep | same pool | `R5-P-verified.md` — 18/18 PASS, sweep clean |

Source files reviewed: spec.md (+`reviews/spec.squad.md` carry list), plan.md, research.md,
contract, data-model, quickstart, M52 baseline (`kitty-specs/refusal-grading-correctness-01MA38JY/`),
`src/crosslayer/rule-survival.ts`, `tests/crosslayer/unit/rule-survival.test.ts`,
`scripts/check-rubric-citations.mjs`, `tests/scripts/check-rubric-citations.test.ts`,
`docs/rubric/refusal-grading.md`, `docs/rubric/index.md`, `decisions/index.json`.

Model routing deviation (per ground rules): all seats ran on the harness task pool, not the
Sonnet/Opus table — same recorded precedent as the spec phase (`reviews/spec.squad.md`).

## Severity and dispositions

Unified severity (higher = worse): sev4 ×4, sev3 ×9, sev2 ×3, sev1 ×2. No sev5; no DECISION
rows. The four sev4 rows were R2P-01 (IC-05 checklist omitted the veto's documented limits and
the R12 residual), R2P-07 (citation gate goes RED post-IC-01/pre-IC-05 — single-line `:317`
citation is the certain breaker; quickstart now marks the window EXPECTED RED), R2P-08
(corpus red-first contradiction between quickstart and plan Test Strategy — aligned), R2P-09
(operator handoff must be a non-WP follow-up, not an acceptance-blocking WP). All applied by
R4, all re-verified by R5 against the landed text and source.

Notable R2 adjudications: R2P-01 PARTIAL — plan.md carried an ambiguous "OQ-18 residual" that
partly covered the gap; the confirmed omission (veto limits, R12) was fixed explicitly. R2P-07
reconciles with the spec squad's "stale ranges stay GREEN": gate-green depends on citation
*width*, so wide ranges stay green while `:317` breaks — both statements true. R5 findings F1
("two" vs three limits phrasing) and F2 (neutral "handoff task" wording outside plan/quickstart)
are editorial only; the binding statements are correct.

## Decision moments

No new DMs opened in the plan phase — every spec OQ resolved as a plan decision (D-P1…D-P6),
per the hard rule that planning introduces no operator decisions. The three deferred plan-interview
DMs (`01MADJFS7DVV2VJMDQ37XEAG2C` approach, `01MADJFSFPPQXY6XVGPF50QFXK` risks,
`01MADJFSNXZZZTYMA9DJ6JDVWJ` dependencies) were resolved by the orchestrator after the plan
landed, pointing at the plan sections that answer them. The five BD rows (BD-1…BD-5) stay
binding from the spec phase; OQ-C's verdict (Spark endpoint env unset → FR-004 stop condition →
gap-marked live fields + operator handoff) is a feasibility fact, not a decision.

## Orchestrator rulings

1. R4 deviation: the `spec.md` "≥270" wording row was NOT edited in spec.md — spec is the R6-PASS
   governance record; the correction landed in `research.md` E6 instead. Accepted.
2. R4 deviation: R2P-03/04/05 mirrored into `data-model.md` (ValueSupplyVeto invariants) for
   internal consistency. Accepted.
3. Commit discipline: the tasks-phase commit must carry the full plan-phase artifact set at or
   before the tasks commit (plan.md Branch Contract bullet, R2P-15).

## Carried to next phase (tasks)

Nothing above sev3 unresolved. Binding inputs for `/spec-kitty.tasks`:

1. The 12-citation shift list + veto limits + R12 residual are the IC-05 rubric-edit checklist;
   the gate is symbol-presence only (gate-green ≠ refreshed), and the gate is EXPECTED RED
   between IC-01 and IC-05 — IC-05 must land in the same PR.
2. Corpus rows join the red-first failing set (quickstart step 1); contamination-safe labelling
   per D-P4 (expected column derived from contract text, not grader output).
3. Operator follow-up (non-WP, post-merge): configure the Spark endpoint env
   (`MUSTER_ENDPOINT`/`MUSTER_BASE_URL`, `MUSTER_MODEL`, `MUSTER_API_KEY`→`OPENAI_API_KEY`) and
   run the live verification the FR-004 gap fields name.
4. BD-5 guard lands inside FR-002's surface; splitter + markers + veto + export ship as one
   lane (R19).
5. Lane plan: 5 WPs, pairwise-disjoint ownership, ≤4 concurrent (BD-4); WP-4 after WP-3.