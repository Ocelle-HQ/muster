# Decision Moment `01MA4K92W4RHFCF093J5QEQZVT`

- **Mission:** `privacy-probe-validation-01MA38K0`
- **Origin flow:** `specify`
- **Slot key:** `spec.invalid-probe-shape`
- **Input key:** `spec.invalid-probe-shape`
- **Status:** `resolved`
- **Created:** `2026-12-18T12:50:51.908970+00:00`
- **Resolved:** `2026-12-18T12:50:53.181221+00:00`
- **Opened by:** `cli`
- **Other answer:** `true`

## Question

R2-02: invalid probe abort-vs-aggregate. Current shape aborts (exit 2, no report capture); issue bullet 3 leans aggregate but is not a mandate.

## Options

- abort
- aggregate

## Final answer

abort + diagnostics-only — exit 2 plus stderr diagnostic naming probe/field/reason; soften FR-004/FR-006/US-2 wording; no report-schema change.

## Rationale

Operator decision via ask, 2026-12-18 (squad DECISION item).

## Change log

- `2026-12-18T12:50:51.908970+00:00` - opened
- `2026-12-18T12:50:53.181221+00:00` - resolved (final_answer="abort + diagnostics-only — exit 2 plus stderr diagnostic naming probe/field/reason; soften FR-004/FR-006/US-2 wording; no report-schema change.")
