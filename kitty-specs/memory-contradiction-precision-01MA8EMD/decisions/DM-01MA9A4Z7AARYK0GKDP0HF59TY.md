# Decision Moment `01MA9A4Z7AARYK0GKDP0HF59TY`

- **Mission:** `memory-contradiction-precision-01MA8EMD`
- **Origin flow:** `specify`
- **Step id:** `specify.open_questions`
- **Input key:** `fixture_coordination`
- **Status:** `resolved`
- **Created:** `2026-12-20T08:47:32.074726+00:00`
- **Resolved:** `2026-12-20T08:47:43.281700+00:00`
- **Resolved by:** `M53Fold (spec fold)`
- **Opened by:** `cli`
- **Other answer:** `false`

## Question

OQ-17 — Fixture placement and M55 coordination: where does the labelled corpus live, and is M55 coordination needed? (Verified on f27e4b7: M55/memory-recall-grading is fully merged — PR #229, merge 6598f76 — and disjoint: merge-base with dev is branch tip 9b88d54, zero paths under tests/fixtures/memory/ or src/adapters/memory/.)

## Options

- (a) New mission-owned fixtures under tests/fixtures/memory/, no shared file, no M55 coordination
- (b) Extend the existing contradictory/consistent fixtures

## Final answer

(a) Mission-owned fixtures under tests/fixtures/memory/ with no shared file; no M55 coordination — M55 is fully merged (merge-base with dev = branch tip 9b88d54) and disjoint (zero paths under tests/fixtures/memory/ or src/adapters/memory/). tests/repo/budget.test.ts enforces request-admission budgets only (no size pins) and copies tests/fixtures/memory/consistent and fixtures/cassettes/memory by path; new fixtures must not alter those two copied paths.

## Rationale

Operator decision, post-spec R1 squad fold; the issue's coordinate-if-needed premise is moot because M55 is merged and disjoint — verified on f27e4b7.

## Change log

- `2026-12-20T08:47:32.074726+00:00` - opened
- `2026-12-20T08:47:43.281700+00:00` - resolved (final_answer="(a) Mission-owned fixtures under tests/fixtures/memory/ with no shared file; no M55 coordination — M55 is fully merged (merge-base with dev = branch tip 9b88d54) and disjoint (zero paths under tests/fixtures/memory/ or src/adapters/memory/). tests/repo/budget.test.ts enforces request-admission budgets only (no size pins) and copies tests/fixtures/memory/consistent and fixtures/cassettes/memory by path; new fixtures must not alter those two copied paths.")
