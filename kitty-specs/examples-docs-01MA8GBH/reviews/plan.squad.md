# Post-plan squad record — examples-docs (#213)

Point-cut: post-plan. Target: `plan.md` + `contracts/examples-readme-pin.md` at `9791321`
(+ folds `8115887`, `5196ad8`, `dec17ab`). R1 lenses only; sev2s folded outside the squad.

## Roster

| Seat | Lens | Model | Source |
|---|---|---|---|
| P213Correct | correctness/feasibility (split, assertions, anchors) | task agent (spark) | reviewer profile |
| P213Blast | blast radius (discovery, inbound anchors, OQ-8 surfaces) | task agent (spark) | reviewer profile |
| P213Trace | traceability (FR/SC → PD/WP, fold conformance) | task agent (spark) | reviewer profile |

## Round summary

| Lens | sev1 | sev2 | sev3 |
|---|---|---|---|
| P213Correct | 0 | 2 (assertion 3 decidable; assertion 1 ratchet hole) | 1 (red-signature over-promise) |
| P213Blast | 0 | 1 (assertion 1 path-token, same as Correct F2) | 1 (tests/scripts/ precedent misquote) |
| P213Trace | 0 | 1 (path-token vs E3-verified skills-diff command) | 1 (FR-003 surfaces unverified) |

## Orchestrator rulings (folded into contract + plan)

1. Assertion 3 predicate pinned mechanically (forbidden sentence test + required memory-utilization exit-1 statement) (`8115887`).
2. Assertion 1 matching widened to the `examples/<dir>/` token anywhere in the row, command cell included — flow-based rows (skills-diff, rule-pack, baseline-and-waivers, repo-run) name the dir outside the command cell (`8115887`, `dec17ab`).
3. Red signature admits co-failing assertions 2–5; Failure-signature section consistent (`8115887`).
4. tests/scripts/ precedent stated honestly: pin is the first script-less resident, chosen for the docs-consistency class (`5196ad8`).
5. Verification 3 manual-read checklist extended to FR-003's file-layout block and Endpoint setup section (`dec17ab`).

## Carried to next phase

Nothing above sev3. Tasks stage: WP01 pin test red-first, WP02 README rewrite; C-001..C-004 as constraints.