# Decision Moment `01M9QH6ES5TJP6N8MQKZC9RRAG`

- **Mission:** `cli-output-accuracy-01M9PG3J`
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

DQ-4: the issue's option 1 made a distinct `[CONTROL-HELD]` summary word available "on owner override" — no flag/env/config mechanism for summary-word variants exists anywhere in the CLI. Drop it, or keep it and mechanize it?

## Options

- (a) drop it — the per-adapter controls-count vocabulary ("(1 control held)") + guide docs are enough
- (b) keep it and mechanize it (new flag/env — design in plan)

## Final answer

(a) drop it — the per-adapter controls-count vocabulary ("(1 control held)") + guide docs are enough

## Rationale

The owner override is exercised by this answer: the controls-count vocabulary plus documentation satisfies SC-005 without a new mechanism or flag surface. FR-005's doc surface (help texts + one docs page) remains a plan task.

## Change log

- `2026-12-13T11:04:20.000000+00:00` — opened
- `2026-12-13T11:04:20.000000+00:00` — resolved (final_answer="(a) drop it — the per-adapter controls-count vocabulary + guide docs are enough")