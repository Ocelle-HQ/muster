# Post-spec squad record — cli-output-accuracy-01M9PG3J (issue #210)

R6 gate: **PASS** (2026-12-13). Raw lens artifacts: `reviews/squad/` (brief, R1-L1…L4, R2-merged, R3-refuted, orchestrator-verify notes, probes d1–d4).

## Waves and verdicts

| Wave | Scope | Result |
|---|---|---|
| R1 | 4 lenses vs spec @ `9051f33` (dev@cbdfb18 + planning commits) | findings F-01… consolidated; orchestrator verify notes L1/L2/L3 |
| R2 | merge + adjudication | 20 merged entries: FIND ×15, DECISION ×1 (R2-08, sev4), ERATUM-ALREADY-TRACKED ×4; REJ candidates ×0; §0 adjudication: FR-002 error DOES pass through `safeDiagnostic` (L4-F1 right; verify-L2 item 5 wrong) |
| R3 | refutation over all 20 | **20/20 STAND**, 0 downgraded, 0 refuted, 0 label-changed; 3 anchor corrections (N3); new evidence N1 (endpoint-fatal exit-2 precedent ×2, corpus-pinned), N2 (rubric versioning), N3 |
| R4 | errata against spec | applied: R2-17…R2-20 + squad corrections folded into FR text; editorial insertions moved out of the Mission-source quotes; commit `0697d91` |
| Owner | R2-08 + DQ-1…DQ-4 routed as multiple choice (orchestrator ask) | BD-003 (corpus regeneration + revision bump on top of #217), BD-004 (connection-class only), BD-005 (`[CONTROL-HELD]` dropped); DQ-1/DQ-2 + FR-002 path form ride to plan per ledger recommendations |
| R6 | gate | all findings adjudicated, decisions bound (BD-001…BD-005 in spec + `decisions/`), errata committed, spec markers resolved (`0771f0b`) → PASS |

## Note corrections carried forward (do not propagate)

1. verify-R1-L2 item 5 ("never passes through safeDiagnostic") — wrong mechanism; R2 §0 is correct.
2. verify-R1-L1 item 3 ("cli.test.ts:211/687/718 does not exist") — wrong; all three lines exist with the cited content (R2-10).
3. R1-L1 F6 ("docs/guides has only three pages") — wrong; 13 pages (R2-12 conclusion stands).

## Carried to plan

See `plan.md` → "Carried to plan" (DQ-1, R2-01, DQ-2, R2-08, R2-09/C-005, DQ-3+N1/N2, DQ-4, R2-10, R2-15, R2-16, errata, anchor corrections) — every entry dispositioned to an IC or bound by a BD.