# Decision Moment `01M9PGH0N37FKF36AQ67PVCRC5`

- **Mission:** `cli-output-accuracy-01M9PG3J`
- **Origin flow:** `specify`
- **Slot key:** `bd-001`
- **Input key:** `bd-001`
- **Status:** `resolved`
- **Created:** `2026-12-13T01:33:24.003759+00:00`
- **Resolved:** `2026-12-13T01:33:42.359690+00:00`
- **Resolved by:** `operator (Jeroen) via chat instruction`
- **Opened by:** `cli`
- **Other answer:** `false`

## Question

M42 is wave 2 of programme #204 - the issue brief says post-release and not gating PR #203. Start the mission now so the fixed CLI output can ship in 2.0.0?

## Options

- (a) start now - known bugs must not ship (operator instruction 2026-12-12)
- (b) wait until after 2.0.0 publishes

## Final answer

(a) start now - known bugs must not ship

## Rationale

Operator instruction 2026-12-12: start #210 and #212; wave 2 runs before the release gate. Whether M42 gates the 2.0.0 merge (PR #203) or fast-follows is a landing-time decision, not decided here.

## Change log

- `2026-12-13T01:33:24.003759+00:00` — opened
- `2026-12-13T01:33:42.359690+00:00` — resolved (final_answer="(a) start now - known bugs must not ship")
