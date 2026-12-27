---
work_package_id: WP04
title: user-facing docs rewritten to the refusal + --force policy (IC-06)
dependencies:
- WP03
requirement_refs:
- FR-003
- SC-003
planning_base_branch: feat/recording-policy-consistency
merge_target_branch: feat/recording-policy-consistency
branch_strategy: Planning artifacts for this mission were generated on feat/recording-policy-consistency. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/recording-policy-consistency unless the human explicitly redirects the landing branch.
subtasks:
- T013
- T014
phase: Phase 1 - Implementation
history: []
agent_profile: node-norris
authoritative_surface: docs/guides/skills-heartbeat-cassettes.md
execution_mode: code_change
model: task:low
owned_files:
- docs/guides/skills-heartbeat-cassettes.md
- docs/sop-crosslayer-cassettes.md
- docs/memory-cassettes.md
- docs/guides/cassette-format.md
tags: []
tracker_refs:
- '#212'
---

# Work Package WP04 — user-facing docs (IC-06)

## Goal

Docs stop describing the pre-mission policy. The refusal message and the doc sentences are written
together (F-07's pairing rule) against WP03's landed wording.

## Read first

- `kitty-specs/recording-policy-consistency-01M9PG3K/plan.md` — IC-06 (exact surfaces, R2-05/
  R2-15 corrections).
- `kitty-specs/recording-policy-consistency-01M9PG3K/spec.md` — FR-003 docs clause, BD-004.

## Hard rules

- `docs/guides/skills-heartbeat-cassettes.md:17` — "exclusive publication … use a fresh
  destination" → refusal + `--force` policy.
- `docs/sop-crosslayer-cassettes.md:15-18` (R2-05) — "Use a fresh destination for each suite."
  goes stale under BD-004 refusal + `--force`; "Crosslayer requires the selected API-key variable
  during recording." goes false under FR-001/BD-003 — drop/reword BOTH sentences to the
  refuse-unless-`--force` policy, written together with the refusal message.
- `docs/memory-cassettes.md:17` (R2-15) — extend the recording paragraph with the
  refusal-set-includes-index + add-a-case-needs-`--force` sentence (BD-004: adding a case to an
  existing suite directory now needs `--force`).
- `docs/guides/cassette-format.md:95-99` — the note is promoted from optional; store-level
  overwrite semantics remain true post-mission (NFR-001 — the cassette format itself does not
  change).
- `--force` help text comes from WP01's shared constant — no new help wording here.
- No `src/` or `tests/` edits. No commits, pushes, merges, or GitHub writes.

## Subtasks

- [ ] T013 The four surfaces rewritten per the hard rules above, against WP03's landed refusal
      message.
- [ ] T014 `pnpm typecheck && pnpm test` green (docs-only — suite unchanged); record.

## Done when

T013–T014 complete in the lane; `owned_files` only; report to the orchestrator (scope + key
checks, commit, independent reviewer).

## Activity Log

### 2026-12-15 — implement (lane-c, agent M44ImplWP04)

- **Files changed (owned, lane-c worktree)**: `docs/guides/skills-heartbeat-cassettes.md:17`;
  `docs/sop-crosslayer-cassettes.md:17`; `docs/memory-cassettes.md:17`;
  `docs/guides/cassette-format.md:95-98` (note promoted; 4 lines → 7). Out-of-map: none.
  `git diff --stat`: 4 files, 10 insertions(+), 7 deletions(-); docs-only.
- **Gates (post-edit, lane-c)**: `pnpm typecheck` exit 0; `pnpm test` — Test Files 183 passed
  (183), Tests 3272 passed | 4 skipped (3276), exit 0. Baseline before first edit identical
  (typecheck exit 0; 183 files / 3272+4 skipped) — no red, lane stayed.
- **Red-first evidence**: N/A — docs-only WP; no new check or fix introduced; no test or
  assertion changed or removed (regression coverage N/A).
- **Interpretations**:
  - The assignment summary named two owned files; the card's `owned_files` + hard rules and
    plan IC-06 name four surfaces. Followed the card: all four are in `owned_files`
    (scopecheck-safe), and the two extra surfaces are required by R2-15 / NFR-001 rules.
  - Refusal wording quoted from shipped code (WP03 lineage, 440a6b7): message
    `Cassette target already exists: <name>` (`src/cli/cassette-publication.ts:22`); `--force`
    help `overwrite existing cassette targets` (`:8`); discipline line
    `--force is meaningful only with --record` (`:11`). Exit 2 verified via `runCli` catch
    (`src/cli/index.ts:3475-3482`).
  - Refusal set includes the suite index (BD-004): `recordTargets` names = case files +
    `_suite-index.json` (`src/cli/memory-cassette.ts:186-187`); uncapped behave pre-flight
    (`src/cli/index.ts:893-899`); skills/heartbeat non-replay gate
    (`src/cli/skill-heartbeat-cassette.ts:298`).
  - Crosslayer key sentence reworded per FR-001/BD-003: endpoint-only guard
    (`src/cli/sop-crosslayer-cassette.ts:91`) + stderr warning naming the unset variable,
    record-mode gated (`:92-94`).
  - `cassette-format.md` note promoted: CLI refusal precedes the write; store-level overwrite
    semantics unchanged (NFR-001 — cassette format byte-unchanged).
  - No new help wording (the `--force` help text comes from WP01's shared constant).