---
work_package_id: WP04
title: Guidance — --record help texts, five doc surfaces, CHANGELOG entry (FR-004)
dependencies:
- WP03
requirement_refs:
- FR-004
planning_base_branch: feat/cli-recording-diagnostics
merge_target_branch: feat/cli-recording-diagnostics
branch_strategy: Planning artifacts for this mission were generated on feat/cli-recording-diagnostics. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/cli-recording-diagnostics unless the human explicitly redirects the landing branch.
created_at: '2026-12-16T00:00:00Z'
subtasks:
- T001
- T002
- T003
- T004
history: []
agent_profile: designer-dagmar
model: sonnet
authoritative_surface: docs/
create_intent: []
execution_mode: code_change
owned_files:
- src/cli/skill-heartbeat-cassette.ts
- src/cli/memory-cassette.ts
- src/cli/index.ts
- docs/guides/skills-heartbeat-cassettes.md
- docs/memory-cassettes.md
- docs/sop-crosslayer-cassettes.md
- docs/guides/cassette-format.md
- docs/guides/cassette-migration.md
- CHANGELOG.md
tags: []
tracker_refs: []
---

# WP04 — Guidance surfaces (FR-004)

## Objective

CLI help, docs and CHANGELOG explain the chosen no-eligible-cases behaviour (BD-003 diagnostic, BD-004 skip) on the surfaces named in FR-004/E-7. Help edits ADD guidance only — `forceDiscipline` (`cassette-publication.ts:11`, R2-12-pinned) is never reworded and `forceDescription` (`:8`) stays the single help source (C-004); #212/#211 surfaces and strings untouched. The wording must document the behaviour WP03 landed, so this WP depends on WP03.

## Red first

No failing-signature red phase: evidence is that `--record` help text shows the new guidance after the edit and `tests/unit/cli.test.ts:1486-1505` (R2-12 + F-06/SC-003 help pins) stays green without edit.

## Subtasks

- **T001** — `--record` option descriptions: `src/cli/skill-heartbeat-cassette.ts:28`, `src/cli/memory-cassette.ts:30` (region only — shared-region protocol with WP03), behave `src/cli/index.ts:2994-3004` (region only — shared-region protocol with WP03).
- **T002** — Docs, five surfaces: `docs/guides/skills-heartbeat-cassettes.md:17`; `docs/memory-cassettes.md:17/:21`; `docs/sop-crosslayer-cassettes.md:17-21` (PLURAL filename); `docs/guides/cassette-format.md:13/:95-98/:194-205/:295`; `docs/guides/cassette-migration.md:37`.
- **T003** — `CHANGELOG.md`: new entry under the EMPTY `## Unreleased` (`:11`; `:13` is `## 2.0.0`) — there are no current Unreleased bullets; `:77-98` (2.0.0 `### Added`) and `:189-198` (1.3.0 `### Added`) are style precedent only.
- **T004** — Verification: `npx vitest run tests/unit/cli.test.ts` green (`:1486-1505` pins unedited); then the MISSION GATE (this is the last code WP): full offline suite `pnpm test` + `pnpm typecheck` + `pnpm typecheck:tests` green (NFR-001/SC-005), untouched-pin set green: `config.test.ts:36-37`, `run.test.ts:335` (+ `:262-269`), `dispatch.test.ts:133`, `cli.test.ts:1486-1505`, `skills.test.ts:223-234`, `crosslayer.test.ts:82-83`, `legacy-expected.json:158/:163`, `cassette-publication.ts:8/:11`, `skill-heartbeat-cassette.ts:353`.

## Acceptance

SC-004 green: mixed/live recording unchanged; #212 refusal and #211 digest checks verified by existing and updated tests; help and guidance explain the no-eligible behaviour on all named surfaces. SC-005 green: full offline suite passes on the mission branch.

## Rules

- Agents never commit/merge/push — the orchestrator commits after scope + key checks.
- Edits confined to `owned_files` and to the shared regions named above (`memory-cassette.ts:30`, `index.ts:2994-3004`); nothing else in the tree may change.
- No network in the offline suite.
- Stop on any pin drift outside the deliberate-update sets named in the plan — any break beyond the E-6 list is a stop condition; re-open before proceeding.
