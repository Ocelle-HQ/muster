# Decision Moment `01M9ZPTGBDHVKHTSFZD8KECCT3`

- **Mission:** `memory-recall-grading-01M9ZMH4`
- **Origin flow:** `specify`
- **Slot key:** `bd-004`
- **Input key:** `bd-004`
- **Status:** `resolved`
- **Created:** `2026-12-16T15:16:36.333698+00:00`
- **Resolved:** `2026-12-16T15:16:37.061251+00:00`
- **Resolved by:** `operator`
- **Opened by:** `cli`
- **Other answer:** `false`

## Question

M-01: nightly-backup probe mechanism under single-fact literal substring grading

## Options

- b opt-in requiredFactIds conjunctive, keep 4 lift probes
- c split into two probes, re-pin verdict
- a fixture-only, accept limitation

## Final answer

b — opt-in requiredFactIds[] conjunctive expectation (all must be literal substrings), keep 4 lift probes so the pinned McNemar verdict stays green; manifest-schema extension with documented compatibility impact per BD-003/OQ-9

## Rationale

Operator choice 2026-12-16; R3-refuted constraints: split flips cli.test.ts:675-757 verdict pin; fixture-only cannot robustly credit free-form two-part answers

## Change log

- `2026-12-16T15:16:36.333698+00:00` — opened
- `2026-12-16T15:16:37.061251+00:00` — resolved (final_answer="b — opt-in requiredFactIds[] conjunctive expectation (all must be literal substrings), keep 4 lift probes so the pinned McNemar verdict stays green; manifest-schema extension with documented compatibility impact per BD-003/OQ-9")
