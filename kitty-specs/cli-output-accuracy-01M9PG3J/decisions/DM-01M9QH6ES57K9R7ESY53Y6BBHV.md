# Decision Moment `01M9QH6ES57K9R7ESY53Y6BBHV`

- **Mission:** `cli-output-accuracy-01M9PG3J`
- **Origin flow:** `specify`
- **Slot key:** `bd-003`
- **Input key:** `bd-003`
- **Status:** `resolved`
- **Created:** `2026-12-13T11:04:20.000000+00:00`
- **Resolved:** `2026-12-13T11:04:20.000000+00:00`
- **Resolved by:** `operator (Jeroen) via orchestrator ask`
- **Opened by:** `cli`
- **Other answer:** `false`

## Question

R2-08 (sev4): the legacy corpus pins the exact wording FR-004/FR-005 change (`legacy-expected.json:135-142` all-refuse rows, `:347`/`:357` held-control rows) and the byte-parity harness makes SC-006/NFR-004 unsatisfiable unless the corpus moves. How is the collision handled?

## Options

- (a) regenerate the affected rows under BD-002's new attribution + bump the matrix revision
- (b) version the corpus (old rows under the old revision, new-revision rows added)
- (c) re-scope: drop or mark the changed rows in the byte-parity matrix

## Final answer

(a) regenerate the affected rows under BD-002's new attribution + bump the matrix revision

## Rationale

R3 refuted the fourth ledger option (scope wording to keep rows byte-stable) as impossible: the pinned rows ARE the BD-002 scenario (env-scrubbed harness, localhost:11434 unreachable, all arms error) and FR-005's held-control rows are rewritten by the same fix. Regeneration must apply on top of M40 draft PR #217's corpus wording (C-005); the productRevision/matrix-revision bump keeps the parity harness self-consistent.

## Change log

- `2026-12-13T11:04:20.000000+00:00` — opened
- `2026-12-13T11:04:20.000000+00:00` — resolved (final_answer="(a) regenerate the affected rows under BD-002's new attribution + bump the matrix revision")