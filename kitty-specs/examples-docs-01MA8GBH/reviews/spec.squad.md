# Post-spec squad record — examples-docs (#213)

Point-cut: post-spec. Target: `spec.md` at `1655fa8` (+ fold `fad9ecf`).
R1 lenses only; no sev1/sev2. All sev3 folded outside the squad.

## Roster

| Seat | Lens | Model | Source |
|---|---|---|---|
| S213Trace | traceability / acceptance mapping | task agent (spark) | reviewer profile |
| S213Correct | correctness vs shipped surface | task agent (spark) | reviewer profile |
| S213Blast | blast radius / neighbour collisions | task agent (spark) | reviewer profile |

## Round summary

| Lens | sev1 | sev2 | sev3 |
|---|---|---|---|
| S213Trace | 0 | 0 | 2 (E4 citation :56→:52; C-001 #154 WP3 description) |
| S213Correct | 0 | 0 | 2 (same E4 citation; E3 --explain missing field argument) |
| S213Blast | 0 | 0 | 0 |

## Operator decisions

- OQ-8 examples live-case policy: **(a) docs-only, WP1+WP2** — DM `01MA8HF9J6ZAS79H847C8DTYDB`, resolved at specify per the issue's delegation, confirmed 2026-12-20 (BD-001).
- FR-004 docs-accuracy pin test: **IN** (planner default confirmed 2026-12-20).

## Orchestrator rulings (folded into spec.md at fad9ecf)

1. E4 citation corrected to `tests/repo/dispatch.test.ts:52`.
2. E3 resolve-field-provenance command carries the required `--explain voice.verbosity` argument.
3. C-001 neighbour description restated to match #154 WP3's actual surface (boundary conclusion unchanged).

## Carried to next phase

Nothing above sev3. Plan stage: WP slicing for examples/README.md rewrite + FR-004 pin test; C-001..C-004 as constraints.