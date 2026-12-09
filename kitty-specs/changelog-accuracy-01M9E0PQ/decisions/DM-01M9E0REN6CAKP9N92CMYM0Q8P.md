# Decision Moment `01M9E0REN6CAKP9N92CMYM0Q8P`

- **Mission:** `changelog-accuracy-01M9E0PQ`
- **Origin flow:** `specify`
- **Slot key:** `specify.history.unpublished-range`
- **Input key:** `unpublished_range`
- **Status:** `resolved`
- **Created:** `2026-12-09T18:23:55.046567+00:00`
- **Resolved:** `2026-12-09T18:26:42.416775+00:00`
- **Opened by:** `cli`
- **Other answer:** `false`

## Question

The OQ-1 decision says v1.0.1-v1.4.0 were tagged but never published, but npm and GitHub Releases show 1.0.1-1.3.0 published and only v1.4.0 unpublished. How should the CHANGELOG state the version history?

## Options

- State the true range (only v1.4.0 unpublished); 2.0.0 covers all changes since 1.3.0
- Amend OQ-1: backfill published 1.0.1-1.3.0 sections plus fold v1.4.0 into 2.0.0
- Follow the issue text literally (v1.0.1-v1.4.0 unpublished)
- Other

## Final answer

State the true range: 1.0.1-1.3.0 were published; only v1.4.0 was tagged and never published (#143); 2.0.0 covers all changes since 1.3.0 incl. the v1.4.0 tag content, with the scope rename as BREAKING. Correction to be posted on #207.

## Rationale

_(none)_

## Change log

- `2026-12-09T18:23:55.046567+00:00` — opened
- `2026-12-09T18:26:42.416775+00:00` — resolved (final_answer="State the true range: 1.0.1-1.3.0 were published; only v1.4.0 was tagged and never published (#143); 2.0.0 covers all changes since 1.3.0 incl. the v1.4.0 tag content, with the scope rename as BREAKING. Correction to be posted on #207.")
