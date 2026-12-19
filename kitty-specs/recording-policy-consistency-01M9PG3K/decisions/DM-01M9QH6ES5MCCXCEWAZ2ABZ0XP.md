# Decision Moment `01M9QH6ES5MCCXCEWAZ2ABZ0XP`

- **Mission:** `recording-policy-consistency-01M9PG3K`
- **Origin flow:** `specify`
- **Slot key:** `bd-003`
- **Input key:** `bd-003`
- **Status:** `resolved`
- **Created:** `2026-12-13T11:04:20.000000+00:00`
- **Resolved:** `2026-12-13T11:04:20.000000+00:00`
- **Resolved by:** `operator (Jeroen) via orchestrator ask`
- **Opened by:** `cli`
- **Other answer:** `false`

## Question

D-01 (sev4): beyond the two guards the issue names, `rule-survival.ts:368-374` (runBaseline) also refuses on a missing key env var on the cassette-less live path (pinned `rule-survival.test.ts:833-861`). Its comment reads NFR-005 as credential presence; the issue reads it as credential source. Extend FR-001's drop list to it, or re-scope SC-001/done-when line 2 to the two named guards?

## Options

- (a) extend FR-001's drop list to the third guard + deliberately update the test pin
- (b) re-scope SC-001/done-when line 2 to the two named guards; rule-survival's configuration guard stays on the live path

## Final answer

(a) extend FR-001's drop list to the third guard + deliberately update the test pin

## Rationale

Matches the issue's alignment intent ("same rule everywhere" for the credential axis). The test update is a deliberate contract change of the same class as FR-002, recorded in the PR — not a test fix. E-8's residual-risk claim holds once the guard is dropped.

## Change log

- `2026-12-13T11:04:20.000000+00:00` — opened
- `2026-12-13T11:04:20.000000+00:00` — resolved (final_answer="(a) extend FR-001's drop list to the third guard + deliberately update the test pin")