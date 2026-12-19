# Decision Moment `01MA8AN176YJHRRG4H6ETKSK9G`

- **Mission:** `skprofile-input-diagnostics-01MA6XKS`
- **Origin flow:** `plan`
- **Slot key:** `plan.premerge.optional-field-leak`
- **Input key:** `optional_field_leak`
- **Status:** `resolved`
- **Created:** `2026-12-19T23:37:03.974820+00:00`
- **Resolved:** `2026-12-19T23:37:07.224023+00:00`
- **Opened by:** `cli`
- **Other answer:** `false`

## Question

Pre-merge squad: optional projectionManifestPath/activationConfigPath missing-file messages still print the resolved absolute path (pre-existing). Fix in this PR?

## Options

- Document and defer
- Redact the fallback now
- Typed errors for optional fields

## Final answer

Document and defer: name it in C-001, the follow-up issue and the PR body; no code change (BD-1: optional fields unchanged).

## Rationale

_(none)_

## Change log

- `2026-12-19T23:37:03.974820+00:00` — opened
- `2026-12-19T23:37:07.224023+00:00` — resolved (final_answer="Document and defer: name it in C-001, the follow-up issue and the PR body; no code change (BD-1: optional fields unchanged).")
