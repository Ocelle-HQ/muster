# Decision Moment `01M8PD35F3GJXQFSCT4BAF29SW`

- **Mission:** `unified-report-envelope-01M8PCZ0`
- **Origin flow:** `specify`
- **Slot key:** `report_cross_field_validation`
- **Input key:** `report_cross_field_validation`
- **Status:** `resolved`
- **Created:** `2026-11-30T14:17:42.627316+00:00`
- **Resolved:** `2026-11-30T14:33:44.954355+00:00`
- **Opened by:** `cli`
- **Other answer:** `false`

## Question

How should report-v1 enforce case totals and rule references?

## Options

- Portable schema + semantic validator
- Custom schema vocabulary

## Final answer

Use standard JSON Schema plus a shipped semantic validator. The portable schema validates structure; the shipped validator enforces totals and rule references.

## Rationale

_(none)_

## Change log

- `2026-11-30T14:17:42.627316+00:00` — opened
- `2026-11-30T14:33:44.954355+00:00` — resolved (final_answer="Use standard JSON Schema plus a shipped semantic validator. The portable schema validates structure; the shipped validator enforces totals and rule references.")
