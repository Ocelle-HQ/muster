# Post-spec squad record — memory-contradiction-precision (#235)

Point-cut: post-spec. Target: `spec.md` at `35f66b3` (+ fold `6a680e1`).
R1 lenses only; no sev1. All sev2/sev3 folded outside the squad.

## Roster

| Seat | Lens | Model | Source |
|---|---|---|---|
| S235Correct | correctness (citations, reproduction, pin inventory) | task agent (spark) | reviewer profile |
| S235Trace | traceability / scope-widening scan | task agent (spark) | reviewer profile |
| S235Blast | blast radius (consumers, goldens, M55 collision) | task agent (spark) | reviewer profile |

## Round summary

| Lens | sev1 | sev2 | sev3 |
|---|---|---|---|
| S235Correct | 0 | 1 (SC-002 no-op label) | 4 (stopword count, budget pins, test inventory, duplicates SC) |
| S235Trace | 0 | 0 | 4 (stopword count, phantom BRIEF anchor + org host, budget pins, SC-002 label) |
| S235Blast | 0 | 1 (stale M55 in-flight premise) | 2 (BRIEF anchor, budget pins) |

## Operator decisions

- OQ-16 rubric surface: **(a) create the BRIEF.md memory-layer section** as RUBRIC_CITATION's anchor target — DM `01MA9A4N1ZTPNBBNQ9706WF5Y8`, resolved 2026-12-20 (BD-4).
- OQ-17 fixture placement: **(a) mission-owned fixtures under tests/fixtures/memory/**, no M55 coordination (M55 merged and disjoint) — DM `01MA9A4Z7AARYK0GKDP0HF59TY`, resolved 2026-12-20 (BD-5).

## Orchestrator rulings (folded into spec.md at 6a680e1)

1. SC-002 relabeled no-op passable yes (pure ratchet); non-vacuity lives in SC-001.
2. M55 premise removed; C-003 retitled Fixture ownership: must not alter `tests/fixtures/memory/consistent` or `fixtures/cassettes/memory` (copied by path in budget.test.ts); no size pins exist.
3. STOP_WORDS count corrected 48 → 58.
4. E4 enumerates exactly nine tests; SC-005 phrasing fixed.
5. SC-001 extended with the identical-text duplicate exclusion (`contradiction.ts:170`).
6. OQ-16/OQ-17 resolved and recorded; garrison-hq vs Ocelle-HQ host mismatch carried as observation.

## Carried to next phase

OQ-15 (deterministic conflict-evidence patterns; ambiguous-pair treatment; no global overlap threshold without regression evidence) goes to plan as directed by the issue.