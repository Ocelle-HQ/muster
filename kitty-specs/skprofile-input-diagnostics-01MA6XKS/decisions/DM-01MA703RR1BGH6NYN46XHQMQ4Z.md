# Decision Moment `01MA703RR1BGH6NYN46XHQMQ4Z`

- **Mission:** `skprofile-input-diagnostics-01MA6XKS`
- **Origin flow:** `specify`
- **Slot key:** `spec.scope`
- **Input key:** `scope-beyond-path-field-shape`
- **Status:** `resolved`
- **Created:** `2026-12-19T11:13:38.049949+00:00`
- **Resolved:** `2026-12-19T11:13:41.378997+00:00`
- **Resolved by:** `operator`
- **Opened by:** `cli`
- **Other answer:** `false`

## Question

How far does #236 reach beyond the shape of doctrineRoot/profilesDir/schemaPath?

## Options

- Same seam, rest deferred
- Literal BD-1
- Same seam plus manifest-read path
- Whole manifest

## Final answer

Same seam, rest deferred

## Rationale

In: non-mapping manifest root, unavailable-directory and path leaks for profilesDir/schemaPath/digest-mismatch. Deferred with one follow-up: cases/schemaSha and manifest-read path leak.

## Change log

- `2026-12-19T11:13:38.049949+00:00` — opened
- `2026-12-19T11:13:41.378997+00:00` — resolved (final_answer="Same seam, rest deferred")
