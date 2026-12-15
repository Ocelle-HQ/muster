# Decision Moment `01M9PGH1BWDGHXY7W4TZ35GAS8`

- **Mission:** `cli-output-accuracy-01M9PG3J`
- **Origin flow:** `specify`
- **Slot key:** `bd-002`
- **Input key:** `bd-002`
- **Status:** `resolved`
- **Created:** `2026-12-13T01:33:24.732680+00:00`
- **Resolved:** `2026-12-13T01:33:43.099861+00:00`
- **Resolved by:** `operator (Jeroen) via orchestrator ask`
- **Opened by:** `cli`
- **Other answer:** `false`

## Question

OQ-5 (issue #210): how should memory-utilization attribute a run when no endpoint is configured?

## Options

- (a) sop-style preflight - fail up front with a configuration error; changes FR-009-documented behavior
- (b) keep running, fix the attribution - mark errored with an explicit no-reachable-endpoint reason
- (c) docs-only - leaves the CLI output misleading

## Final answer

(b) keep running, fix the attribution

## Rationale

Operator decision via orchestrator ask 2026-12-12; planner recommendation (b) per Robbie's evidence: surgical, resolves the misattribution without a design change; FR-009 behavior unchanged.

## Change log

- `2026-12-13T01:33:24.732680+00:00` — opened
- `2026-12-13T01:33:43.099861+00:00` — resolved (final_answer="(b) keep running, fix the attribution")
