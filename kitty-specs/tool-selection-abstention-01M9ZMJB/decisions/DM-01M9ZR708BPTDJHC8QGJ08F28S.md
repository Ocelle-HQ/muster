# Decision Moment `01M9ZR708BPTDJHC8QGJ08F28S`

- **Mission:** `tool-selection-abstention-01M9ZMJB`
- **Origin flow:** `specify`
- **Slot key:** `bd-005`
- **Input key:** `bd-005`
- **Status:** `resolved`
- **Created:** `2026-12-16T15:40:54.411675+00:00`
- **Resolved:** `2026-12-16T15:40:55.304346+00:00`
- **Resolved by:** `operator`
- **Opened by:** `cli`
- **Other answer:** `false`

## Question

X-05: tools-vs-skills wire-shape contract — align with docs/rubric/skills-compare.md:13 or diverge and document?

## Options

- align: null=abstention with nonblank content, finish_reason checked
- diverge: strict validity, document split

## Final answer

align — null = abstention when content nonblank; finish_reason enforced when supplied; three axes per R3 N-1

## Rationale

Operator choice 2026-12-16; keeps tools and skills adapters consistent on identical payloads; matches current parser behavior for tool_calls:null (selection.ts:211-215) and compare-outcome.ts:33-40

## Change log

- `2026-12-16T15:40:54.411675+00:00` — opened
- `2026-12-16T15:40:55.304346+00:00` — resolved (final_answer="align — null = abstention when content nonblank; finish_reason enforced when supplied; three axes per R3 N-1")
