# Decision Moment `01MA4K90A5282QRTZZMQ5AKEFQ`

- **Mission:** `privacy-probe-validation-01MA38K0`
- **Origin flow:** `specify`
- **Slot key:** `spec.runsk-scope`
- **Input key:** `spec.runsk-scope`
- **Status:** `resolved`
- **Created:** `2026-12-18T12:50:49.285233+00:00`
- **Resolved:** `2026-12-18T12:50:50.625332+00:00`
- **Opened by:** `cli`
- **Other answer:** `true`

## Question

R2-01: runsK:0 on direct/CLI-live paths is an uncovered vacuous-pass (privacy.ts:191-193,238); only the captured path checks positive(runsK). Cover or exclude?

## Options

- cover
- exclude

## Final answer

cover — add runsK >= 1 to the FR-001/SC-001 invalid matrix (same defect class the mission exists to prevent).

## Rationale

Operator decision via ask, 2026-12-18 (squad DECISION item).

## Change log

- `2026-12-18T12:50:49.285233+00:00` - opened
- `2026-12-18T12:50:50.625332+00:00` - resolved (final_answer="cover — add runsK >= 1 to the FR-001/SC-001 invalid matrix (same defect class the mission exists to prevent).")
