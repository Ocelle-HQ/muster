# Post-tasks squad record — examples-docs (#213)

Point-cut: post-tasks. Target: `tasks.md` + WP prompts at `b079c3c` (+ fold `c87372a`).
R1 lenses only; sev2 folded outside the squad.

## Roster

| Seat | Lens | Model | Source |
|---|---|---|---|
| T213Rigour | anti-laziness/rigour + handoff | task agent (spark) | reviewer profile |
| T213Correct | correctness of WP prompts vs code | task agent (spark) | reviewer profile |
| T213Blast | blast radius (red-window confinement, concurrency) | task agent (spark) | reviewer profile |

## Round summary

| Lens | sev1 | sev2 | sev3 |
|---|---|---|---|
| T213Rigour | 0 | 1 (assertion 2 green-side predicate unpinned) | 2 (lane count prose; off-by-one citations) |
| T213Correct | 0 | 0 | 0 |
| T213Blast | 0 | 0 | 0 |

## Orchestrator rulings (folded into artifacts at c87372a)

1. Assertion 2 predicate pinned to the live/static column (assertion 4's column), not the retained Mode cell; T005 states which cell carries the corrected classification.
2. tasks.md lane prose corrected to "1 lane (≤ the 26-lane cap)" / "at most 2 lanes" to match lanes.json.
3. Citations corrected: check-rubric-citations.test.ts pattern at :23, convention header at :1-9.

## Carried to next phase

Nothing above sev3. Analyze gate next; then WP01 (pin, red-first, confined to the mission PR branch) → WP02 (README rewrite) on one sequential lane.