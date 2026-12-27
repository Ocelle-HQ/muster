# Decision Moment `01MADJ3SRDB56AX16D4441JPHH`

- **Mission:** `refusal-grading-boundaries-01MADEEE`
- **Origin flow:** `specify`
- **Slot key:** `tier3.marker-inventory-guard`
- **Input key:** `tier3.marker-inventory-guard`
- **Status:** `resolved`
- **Created:** `2026-12-22T00:23:40.046024+00:00`
- **Resolved:** `2026-12-22T00:23:50.732931+00:00`
- **Opened by:** `cli`
- **Other answer:** `false`

## Question

R2-13: the tier-3 marker inventory (REFUSAL_MARKER_PHRASES, module-private, 55 entries) has no mechanical guard - C-004's no-shrink rule is prose+review only. Add an inventory-guard unit test, or accept prose enforcement?

## Options

- unit-test
- prose

## Final answer

unit-test

## Rationale

Operator answer to the squad DECISION: add a small inventory-guard unit test (lower bound on inventory size, ASCII-lowercase shape, no fixture-specific token), red-first, inside the existing tests surface (in scope per C-001). R3-A correction carried: ~7 entries are already indirectly pinned by behavioural unit rows; the guard covers the unpinned majority.

## Change log

- `2026-12-22T00:23:40.046024+00:00` - opened
- `2026-12-22T00:23:50.732931+00:00` - resolved (final_answer="unit-test")
