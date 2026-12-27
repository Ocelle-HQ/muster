# Decision Moment `01MA8HF9J6ZAS79H847C8DTYDB`

- **Mission:** `examples-docs-01MA8GBH`
- **Origin flow:** `specify`
- **Step id:** `specify.oq-8-examples-live-case-policy`
- **Input key:** `oq-8-examples-live-case-policy`
- **Status:** `resolved`
- **Created:** `2026-12-20T01:36:15.942765+00:00`
- **Resolved:** `2026-12-20T01:39:07.277760+00:00`
- **Resolved by:** `M45Spec`
- **Opened by:** `M45Spec`
- **Other answer:** `false`

## Question

OQ-8 — examples live-case policy: (a) docs-only (fix examples/README.md: WP1+WP2) or (b) also add live cases + shipped cassettes to static-only examples (WP3)?

## Options

- (a) docs-only — WP1+WP2, cheapest; users still cannot replay from an example dir. Recommended by the issue; M44 (#212) merged so keyless crosslayer recording is available if (b) is ever picked.
- (b) also add live cases + shipped cassettes (WP3) — stronger onboarding, but duplicates fixtures/cassettes content; crosslayer sequencing after M44 WP1 is already satisfied (merged).

## Final answer

(a) docs-only — fix examples/README.md (WP1+WP2: FR-001..FR-004); no shipped cassettes (FR-005 stays conditional)

## Rationale

Issue #213 delegates OQ-8 to the planner and recommends (a); planner default per BD-001. Recorded for operator override: M44 (#212) merged, so (b)'s keyless-recording sequencing cost no longer applies; cassette-duplication cost remains. Reported to the orchestrator as a multiple choice.

## Change log

- `2026-12-20T01:36:15.942765+00:00` - opened
- `2026-12-20T01:39:07.277760+00:00` - resolved (final_answer="(a) docs-only — fix examples/README.md (WP1+WP2: FR-001..FR-004); no shipped cassettes (FR-005 stays conditional)")
