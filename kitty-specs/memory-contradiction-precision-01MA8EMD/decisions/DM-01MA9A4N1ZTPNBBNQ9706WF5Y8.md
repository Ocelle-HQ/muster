# Decision Moment `01MA9A4N1ZTPNBBNQ9706WF5Y8`

- **Mission:** `memory-contradiction-precision-01MA8EMD`
- **Origin flow:** `specify`
- **Step id:** `specify.open_questions`
- **Input key:** `rubric_surface`
- **Status:** `resolved`
- **Created:** `2026-12-20T08:47:21.663168+00:00`
- **Resolved:** `2026-12-20T08:47:41.957637+00:00`
- **Resolved by:** `M53Fold (spec fold)`
- **Opened by:** `cli`
- **Other answer:** `false`

## Question

OQ-16 — Which rubric surface does WP-3 update? (Corrected premise: BRIEF.md has no memory-layer heading today, so option (a) requires creating it; RUBRIC_CITATION's URL host is garrison-hq/muster while origin is Ocelle-HQ/muster.)

## Options

- (a) Create the memory-layer section in BRIEF.md as the RUBRIC_CITATION anchor target (no RUBRIC_CITATION redeclaration; C-002 holds)
- (b) Publish a new docs/rubric/memory-contradiction.md registered in docs/rubric/index.md
- (c) Update the in-code RUBRIC_CITATION constant documentation only

## Final answer

(a) Create the memory-layer section in BRIEF.md as the anchor target of RUBRIC_CITATION's existing #memory-layer anchor; no redeclaration of RUBRIC_CITATION (C-002 holds). Carried observations (recorded, not fixed in this mission): the constant's URL host is garrison-hq/muster while the repo origin is Ocelle-HQ/muster, and BRIEF.md has no memory-layer heading today.

## Rationale

Operator decision, post-spec R1 squad fold; option (a) with the corrected premise (the section must be created, not extended) — verified on f27e4b7.

## Change log

- `2026-12-20T08:47:21.663168+00:00` - opened
- `2026-12-20T08:47:41.957637+00:00` - resolved (final_answer="(a) Create the memory-layer section in BRIEF.md as the anchor target of RUBRIC_CITATION's existing #memory-layer anchor; no redeclaration of RUBRIC_CITATION (C-002 holds). Carried observations (recorded, not fixed in this mission): the constant's URL host is garrison-hq/muster while the repo origin is Ocelle-HQ/muster, and BRIEF.md has no memory-layer heading today.")
