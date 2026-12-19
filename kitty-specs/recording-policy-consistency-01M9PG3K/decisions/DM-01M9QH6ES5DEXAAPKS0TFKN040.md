# Decision Moment `01M9QH6ES5DEXAAPKS0TFKN040`

- **Mission:** `recording-policy-consistency-01M9PG3K`
- **Origin flow:** `specify`
- **Slot key:** `bd-005`
- **Input key:** `bd-005`
- **Status:** `resolved`
- **Created:** `2026-12-13T11:04:20.000000+00:00`
- **Resolved:** `2026-12-13T11:04:20.000000+00:00`
- **Resolved by:** `operator (Jeroen) via orchestrator ask`
- **Opened by:** `cli`
- **Other answer:** `false`

## Question

D-04: firing-scope asymmetry — heartbeat/skills refuse an existing target on any non-replay construction (`skill-heartbeat-cassette.ts:302`), the memory family only in record mode (`memory-cassette.ts:489-497`). Which scope survives the helper swap?

## Options

- (i) preserve each call site's current scope (lens rec)
- (ii) unify to record-only (silently removes an existing guard from two commands' live runs)
- (iii) unify to non-replay (adds refusal to memory-family live runs — new behavior nobody mandated)

## Final answer

(i) preserve each call site's current scope

## Rationale

The uniformity claim (BD-002) is about the recording policy, not about live runs; unifying either way changes behavior nobody mandated or removes an existing guard. The uncapped behave path gets a record-only pre-flight gate (D-03). FR-003/FR-004 state the scope explicitly.

## Change log

- `2026-12-13T11:04:20.000000+00:00` — opened
- `2026-12-13T11:04:20.000000+00:00` — resolved (final_answer="(i) preserve each call site's current scope")