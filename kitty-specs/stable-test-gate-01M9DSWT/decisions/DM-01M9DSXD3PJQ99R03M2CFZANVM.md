# Decision Moment `01M9DSXD3PJQ99R03M2CFZANVM`

- **Mission:** `stable-test-gate-01M9DSWT`
- **Origin flow:** `specify`
- **Slot key:** `od-001`
- **Input key:** `od-001`
- **Status:** `resolved`
- **Created:** `2026-12-09T16:24:17.270671+00:00`
- **Resolved:** `2026-12-09T16:24:17.979342+00:00`
- **Resolved by:** `operator`
- **Opened by:** `orchestrator`
- **Other answer:** `false`

## Question

The race has a second unguarded repo-root walker in tests/unit/invariants.test.ts:77 (module-load scan in every pnpm test). Extend the vanished-directory tolerance to it, or rely on the source removal alone?

## Options

- (a) extend tolerance to both walkers (recommended)
- (b) source removal only; leave invariants walker unguarded

## Final answer

(a) extend tolerance to both walkers

## Rationale

Operator decision 2026-12-09 via orchestrator ask: extend the vanished-directory tolerance to tests/unit/invariants.test.ts's walk() as well; closes the flake class at both walkers.

## Change log

- `2026-12-09T16:24:17.270671+00:00` — opened
- `2026-12-09T16:24:17.979342+00:00` — resolved (final_answer="(a) extend tolerance to both walkers")
