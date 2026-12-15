# Post-spec squad record — recording-policy-consistency-01M9PG3K (issue #212)

R6 gate: **PASS** (2026-12-13). Raw lens artifacts: `reviews/squad/` (brief, R1-L1…L4, R2-merged, R3-refuted, orchestrator-verify notes).

## Waves and verdicts

| Wave | Scope | Result |
|---|---|---|
| R1 | 4 lenses vs spec (planning commit `45e0a15` on dev@cbdfb18) | F-01…F-06 (L1), F-L2-01…10 (L2), F-L3-01…04 (L3), F-L4-01…05 (L4); orchestrator verify notes L1/L2/L3 |
| R2 | merge + adjudication | 22 merged entries: DECISION ×5 (D-01…D-05), FIND ×9 (F-01…F-09), ERATUM ×8 (E-1…E-8); REJ candidates ×0; contradictions ×0; factually wrong R1 findings ×0 |
| R3 | refutation over all 22 | **22/22 STAND**, 0 downgraded, 0 refuted; all four R3 remainders resolved (F-01 inventory complete; tsconfig has no unused flags; D-01 reachability confirmed; L4 claims re-anchored); new evidence NE-1 (fourth bare site — REFUTED, inventory exact), NE-2/NE-3 (inventory completeness) |
| R4 | errata against spec | applied: E-1…E-8 tracked in the baseline table; squad corrections folded into FR text; provenance F-09 into C-001; editorial insertions moved out of quotes |
| Owner | D-01…D-05 routed as multiple choice (orchestrator ask) | BD-003 (third guard joins the drop list), BD-004 (refusal set includes the suite index), BD-005 (firing scopes preserved), BD-006 (ExecutionError wrapping; cassette-specific class declined); D-03 rides to plan per the lens recommendation |
| R6 | gate | all findings adjudicated, decisions bound (BD-001…BD-006 in spec + `decisions/`), errata tracked, spec markers resolved (`7373f3b`) → PASS |

## Carried to plan

See `plan.md` → "Carried to plan" (D-01…D-05, F-01…F-09, E-1…E-8, NE-1…NE-3) — every entry dispositioned to an IC or bound by a BD.