# Decision Moment `01M9PGH25ZRGMVCF41GHFR73HT`

- **Mission:** `recording-policy-consistency-01M9PG3K`
- **Origin flow:** `specify`
- **Slot key:** `bd-001`
- **Input key:** `bd-001`
- **Status:** `resolved`
- **Created:** `2026-12-13T01:33:25.567658+00:00`
- **Resolved:** `2026-12-13T01:33:43.868259+00:00`
- **Resolved by:** `operator (Jeroen) via chat instruction`
- **Opened by:** `cli`
- **Other answer:** `false`

## Question

M44 is wave 2 of programme #204 - the issue brief says post-release and not gating PR #203. Start the mission now so the recording-policy fixes can ship in 2.0.0?

## Options

- (a) start now - known bugs must not ship (operator instruction 2026-12-12)
- (b) wait until after 2.0.0 publishes

## Final answer

(a) start now - known bugs must not ship

## Rationale

Operator instruction 2026-12-12: start #210 and #212; wave 2 runs before the release gate. Whether M44 gates the 2.0.0 merge (PR #203) or fast-follows is a landing-time decision, not decided here.

## Change log

- `2026-12-13T01:33:25.567658+00:00` — opened
- `2026-12-13T01:33:43.868259+00:00` — resolved (final_answer="(a) start now - known bugs must not ship")
