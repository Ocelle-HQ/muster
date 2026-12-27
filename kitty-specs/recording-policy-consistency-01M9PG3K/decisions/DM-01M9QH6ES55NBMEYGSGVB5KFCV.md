# Decision Moment `01M9QH6ES55NBMEYGSGVB5KFCV`

- **Mission:** `recording-policy-consistency-01M9PG3K`
- **Origin flow:** `specify`
- **Slot key:** `bd-006`
- **Input key:** `bd-006`
- **Status:** `resolved`
- **Created:** `2026-12-13T11:04:20.000000+00:00`
- **Resolved:** `2026-12-13T11:04:20.000000+00:00`
- **Resolved by:** `operator (Jeroen) via orchestrator ask`
- **Opened by:** `cli`
- **Other answer:** `false`

## Question

D-05: FR-005's wrap convention — exactly three sites surface bare `muster: unexpected error:` (memory `index.ts:1046`, memory-utilization `:1396-1399`, behave capped `:887-889`); the other four commands already wrap `<layer> manifest run failed:`. Standardise on ExecutionError wrapping, or introduce a cassette-specific error class?

## Options

- (i) ExecutionError wrapping at the three bare sites (lens rec)
- (ii) cassette-specific error class (touches all seven commands' error surface + collides with M43 #211 WP1)

## Final answer

(i) ExecutionError wrapping at the three bare sites

## Rationale

Minimal diff (three sites vs seven); four of seven commands already wrap; keeps `src/core/cassette/` byte-unchanged (NFR-001/C-002 clean); no collision with M43 WP1 ("Invalid cassette JSON as a proper cassette error … regardless of OQ-6", throw site `memory-cassette.ts:56`). Option (ii) declined.

## Change log

- `2026-12-13T11:04:20.000000+00:00` — opened
- `2026-12-13T11:04:20.000000+00:00` — resolved (final_answer="(i) ExecutionError wrapping at the three bare sites")