# Decision Moment `01M9QH6ES56VD3VRZJWV5JYPTV`

- **Mission:** `recording-policy-consistency-01M9PG3K`
- **Origin flow:** `specify`
- **Slot key:** `bd-004`
- **Input key:** `bd-004`
- **Status:** `resolved`
- **Created:** `2026-12-13T11:04:20.000000+00:00`
- **Resolved:** `2026-12-13T11:04:20.000000+00:00`
- **Resolved by:** `operator (Jeroen) via orchestrator ask`
- **Opened by:** `cli`
- **Other answer:** `false`

## Question

D-02: does "existing cassette target" in the uniform-refusal rule include `_suite-index.json`? Both current call sites (`memory-cassette.ts:186`, `skill-heartbeat-cassette.ts:302`) and the shipped guide (`docs/guides/skills-heartbeat-cassettes.md:17`) treat it as part of the target.

## Options

- (i) include the suite index (lens rec)
- (ii) case files only (keeps add-a-case flag-free; diverges from current behavior + docs)

## Final answer

(i) include the suite index

## Rationale

Matches both code sites and the docs. Consequence recorded: adding a new case id to an existing same-suite directory now requires `--force` — documented in the guide update that rides with FR-003/FR-004.

## Change log

- `2026-12-13T11:04:20.000000+00:00` — opened
- `2026-12-13T11:04:20.000000+00:00` — resolved (final_answer="(i) include the suite index")