# Decision Moment `01MAEZWNN8K80RGAQTQ9DDD0WE`

- **Mission:** `refusal-grading-boundaries-01MADEEE`
- **Origin flow:** `plan`
- **Slot key:** `pr-squad-M2`
- **Input key:** `corpus-report-counts`
- **Status:** `resolved`
- **Created:** `2026-12-22T13:43:40.969034+00:00`
- **Resolved:** `2026-12-22T14:02:28.901666+00:00`
- **Resolved by:** `MOES-Media`
- **Opened by:** `omp`
- **Other answer:** `false`

## Question

M-2 (pre-merge squad): corpus report.md gives FP/FN totals (12/0) and family names but not per-family counts (7 FP / 5 FN derivable; contract §5 ambiguous). Leave as-is or add per-family counts?

## Options

- leave-as-is
- add-per-family-counts

## Final answer

leave-as-is

## Rationale

Operator ruling via pre-merge squad ask: totals satisfy contract §5 as written; the 7/5 per-family split is derivable from the 30-row table; documented in reviews/pr.squad.md.

## Change log

- `2026-12-22T13:43:40.969034+00:00` - opened
- `2026-12-22T14:02:28.901666+00:00` - resolved (final_answer="leave-as-is")
