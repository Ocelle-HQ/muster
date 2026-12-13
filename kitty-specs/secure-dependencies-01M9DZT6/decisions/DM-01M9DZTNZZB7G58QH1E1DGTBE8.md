# Decision Moment `01M9DZTNZZB7G58QH1E1DGTBE8`

- **Mission:** `secure-dependencies-01M9DZT6`
- **Origin flow:** `specify`
- **Slot key:** `bd-001`
- **Input key:** `bd-001`
- **Status:** `resolved`
- **Created:** `2026-12-09T18:07:39.519099+00:00`
- **Resolved:** `2026-12-09T18:07:47.933535+00:00`
- **Resolved by:** `operator (Jeroen) via orchestrator ask`
- **Opened by:** `orchestrator`
- **Other answer:** `false`

## Question

OQ-A: how should the dev-side critical advisories (handlebars x2 via @semantic-release/commit-analyzer, cross-spawn via @cucumber/cucumber) be handled?

## Options

- (a) defer - dev-only exposure, not in the published tarball
- (b) bump dev dependencies now

## Final answer

(a) defer

## Rationale

Operator decision via orchestrator ask, 2026-12-09. Robbie's evidence: dev-only exposure, not in the published tarball (@cucumber/cucumber pinned exact 12.2.0 for the smoke pack); hygiene, not a release gate.

## Change log

- `2026-12-09T18:07:39.519099+00:00` — opened
- `2026-12-09T18:07:47.933535+00:00` — resolved (final_answer="(a) defer")
