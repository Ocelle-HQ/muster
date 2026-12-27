# Decision Moment `01M9XEACTA2GK41TSMYE34MHSS`

- **Mission:** `cassette-integrity-01M9XE8E`
- **Origin flow:** `specify`
- **Slot key:** `oq6-integrity-model`
- **Input key:** `oq6-integrity-model`
- **Status:** `resolved`
- **Created:** `2026-12-15T18:09:30.954407+00:00`
- **Resolved:** `2026-12-15T18:10:55.914532+00:00`
- **Resolved by:** `operator`
- **Opened by:** `cli`
- **Other answer:** `false`

## Question

OQ-6: cassette integrity model (a) document only, (b) per-case response digests verified at load, (c) bind digests into reports via #144

## Options

- a
- b
- c
- b+c

## Final answer

b+c

## Rationale

Operator: (b) per-case response digests verified at load closes the demonstrated replay-time 1-of-3 silent-pass window; binding revision (#144/#176) already in dev so (c) is unblocked and additive; release held, so format-change migration cost is lowest pre-publication.

## Change log

- `2026-12-15T18:09:30.954407+00:00` - opened
- `2026-12-15T18:10:55.914532+00:00` - resolved (final_answer="b+c")
