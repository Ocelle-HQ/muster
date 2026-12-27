# Post-plan squad record — memory-contradiction-precision (#235)

Point-cut: post-plan. Target: `plan.md` + research/data-model/quickstart/contract at `2be73fc`
(+ fold `410cd69`). R1 lenses only; sev2s folded outside the squad.

## Roster

| Seat | Lens | Model | Source |
|---|---|---|---|
| P235Correct | correctness/feasibility (PD-1 gate, probes) | task agent (spark) | reviewer profile |
| P235Blast | blast radius (owned_files, goldens, fixtures) | task agent (spark) | reviewer profile |
| P235Trace | traceability (FR/SC → PD/WP, folds) | task agent (spark) | reviewer profile |

## Round summary

| Lens | sev1 | sev2 | sev3 |
|---|---|---|---|
| P235Correct | 0 | 1 (corpus under-specified, 6 vs 8 sections) | 2 (length ≥ 3; copula precedence) |
| P235Blast | 0 | 0 | 0 |
| P235Trace | 0 | 1 (quickstart base commit cannot contain corpus) | 4 (length ≥ 3; section count; errorDirection enum; red-window signature) |

## Orchestrator rulings (folded into artifacts at 410cd69)

1. PD-2 pins the normative 8-section corpus layout and which texts are pinned where; P-5 counts re-derived at implementation; corpus texts authoritative.
2. Comparison run's base position named: post-WP-1/pre-WP-2 commit on dev (corpus present, gate absent).
3. contentWords filter stated as length ≥ 3 in plan and contract.
4. Contract §2 pins copula-first precedence over assignment.
5. data-model errorDirection gains `false-alarm-remaining` (must be empty).
6. Red-window signature states the 15 failing false-alarm assertions, QA3-001 pair named as one of them.

## Carried to next phase

Nothing above sev3. Tasks stage: 3 WPs (corpus, evidence gate, measurement+rubric), sonnet implement / opus review routing.