# Plan squad record — tool-selection-abstention (M48, issue #227)

R6 gate: **PASS** (R5 anchored-verified all rows; N-3/N-4/N-5 applied, N-6 declined with HEAD evidence — plan cite already correct).
Deviations recorded: Opus seats unavailable in this harness (ran as omp/task agents). Sub-agent cap 4 per operator instruction.

## Lens roster

| Round | Seat | Model | Output |
|---|---|---|---|
| R1-L1 | feasibility | omp (deviation) | F-1..F-5 (two sev4 factual errors in plan) |
| R1-L2 | blast radius | omp (deviation) | F-1 sev4 three "unchanged" pins break; F-2..F-4 |
| R1-L3 | traceability | omp (deviation) | F-1..F-4 (mapping, counts, supersession) |
| R2 | orchestrator merge | — | 11 rows Q-01..Q-11 |
| R3-A | refuter (Q-01..Q-03, Q-11) | omp (deviation) | all SURVIVE; corrected anchors; N-2 obs |
| R3-B | refuter (Q-04..Q-10) | omp (deviation) | all SURVIVE; N-1/N-2 |
| R4 | fixer | task agent | Q-01..Q-10 + N-1/N-2 APPLIED |
| R5 | anchored verify | omp (deviation) | all VERIFIED; N-3..N-6 |
| R4' | fixer | task agent | N-3/N-4/N-5 APPLIED; N-6 DECLINED (R5 off-by-one; :440-462 correct at HEAD) |

## Round summary

- R1: three lenses; material defect F-1/F-2 ≡ Q-01 (three "re-verify only" test files broken by the plan's own blank-content classification; spec D7 names them; stop-condition would block mid-WP1).
- R2 merged 11 rows; R3 refuted nothing.
- R4 applied: three files → WP1 owned_files EDITED with nonblank-content disposition; static-projections double disposition (:122-153 fixture rework + :292-338 retention superseded); issue-WP→plan-WP mapping; probe failure modes + RequestBudgetExceededError rethrow; supersession line; BD-005 enumeration adopt/reject; counts 3+6+2; probe side-effect invariants; index row after tools-mcp-pinning; selection.test:419-438 passes unchanged; compare-outcome path qualified; E-3 ordering grade-then-flip.
- R5: all rows VERIFIED; N-3 (McNemar :73-77, discordance :125-130/:149-166) + N-4 (6 test files) + N-5 (call.type row) applied; N-6 declined.
- Swept clean: IC edges, owned_files disjoint WP1-WP4, five request-count pins, P2 arithmetic {min:6,max:8}.

## Carried to next phase

Nothing above sev3. Tasks phase must honour: WP1 owned_files includes the three breakage test files (nonblank-content disposition) + static-projections rework; request-budget + client-tools re-verify only; probe failure modes + rethrow in WP1 subtasks; red-first P1/P2 evidence.