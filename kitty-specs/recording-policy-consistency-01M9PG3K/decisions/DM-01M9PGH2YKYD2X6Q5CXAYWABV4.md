# Decision Moment `01M9PGH2YKYD2X6Q5CXAYWABV4`

- **Mission:** `recording-policy-consistency-01M9PG3K`
- **Origin flow:** `specify`
- **Slot key:** `bd-002`
- **Input key:** `bd-002`
- **Status:** `resolved`
- **Created:** `2026-12-13T01:33:26.355952+00:00`
- **Resolved:** `2026-12-13T01:33:44.614178+00:00`
- **Resolved by:** `operator (Jeroen) via orchestrator ask`
- **Opened by:** `cli`
- **Other answer:** `false`

## Question

OQ-7 (issue #212): does the uniform refuse-unless---force rule also cover same-suite re-record (the suite-ownership guard allows it today)?

## Options

- (a) uniform refusal including same-suite re-record - ownership check subsumed (operator rule: same rule everywhere)
- (b) conservative - keep same-suite replacement; refusal + --force only for foreign targets and behave
- (c) docs-only - leaves the silent-fixture-destruction surprise

## Final answer

(a) uniform refusal including same-suite re-record

## Rationale

Operator decision via orchestrator ask 2026-12-12; matches the operator rule recorded in issue #212: same rule everywhere - refuse unless --force. The suite-ownership check becomes redundant (subsumed by refusal).

## Change log

- `2026-12-13T01:33:26.355952+00:00` — opened
- `2026-12-13T01:33:44.614178+00:00` — resolved (final_answer="(a) uniform refusal including same-suite re-record")
