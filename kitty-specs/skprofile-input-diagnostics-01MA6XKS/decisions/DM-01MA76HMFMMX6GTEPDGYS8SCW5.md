# Decision Moment `01MA76HMFMMX6GTEPDGYS8SCW5`

- **Mission:** `skprofile-input-diagnostics-01MA6XKS`
- **Origin flow:** `plan`
- **Slot key:** `plan.redaction.quote-bypass`
- **Input key:** `quote_bypass_of_absolute_fold`
- **Status:** `resolved`
- **Created:** `2026-12-19T13:06:03.892163+00:00`
- **Resolved:** `2026-12-19T13:06:07.252973+00:00`
- **Resolved by:** `operator`
- **Opened by:** `cli`
- **Other answer:** `false`

## Question

How does the plan close the quote-character bypass of the absolute-path fold?

## Options

- Prefix check first
- Neutralise quotes
- Accept the residual

## Final answer

Prefix check first

## Rationale

Own absoluteness predicate in displayManifestPath returns the literal [absolute path]; the #210 helper stays untouched and relative values are echoed as written.

## Change log

- `2026-12-19T13:06:03.892163+00:00` — opened
- `2026-12-19T13:06:07.252973+00:00` — resolved (final_answer="Prefix check first")
