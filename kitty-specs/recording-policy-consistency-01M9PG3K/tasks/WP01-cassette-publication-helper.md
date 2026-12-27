---
work_package_id: WP01
title: publication-policy helper module — assertCassetteTargets + shared --force vocabulary (IC-02)
dependencies: []
requirement_refs:
- FR-004
- NFR-002
planning_base_branch: feat/recording-policy-consistency
merge_target_branch: feat/recording-policy-consistency
branch_strategy: Planning artifacts for this mission were generated on feat/recording-policy-consistency. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/recording-policy-consistency unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
phase: Phase 1 - Implementation
history: []
agent_profile: node-norris
authoritative_surface: src/cli/cassette-publication.ts
create_intent:
- src/cli/cassette-publication.ts
execution_mode: code_change
model: task:low
owned_files:
- src/cli/cassette-publication.ts
tags: []
tracker_refs:
- '#212'
---

# Work Package WP01 — publication-policy helper (IC-02)

## Goal

One new `src/cli/` module owns the refuse-or-force logic and the `--force` help vocabulary, ready
to be consumed by both cassette modules and `index.ts` (wiring is WP03's — this WP changes no
behavior). D-03's bound shape, pinned by the post-plan squad (R6 PASS).

## Read first

- `kitty-specs/recording-policy-consistency-01M9PG3K/plan.md` — IC-02 (exact API, constant text,
  placement rationale), Phase 0 probes P1.
- `kitty-specs/recording-policy-consistency-01M9PG3K/spec.md` — FR-004, NFR-002, BD-002.

## Hard rules

- Create `src/cli/cassette-publication.ts` ONLY — no other file is touched; no wiring (WP03).
  Placement is pinned: NOT `index.ts` (circular import — `index.ts:177/:180` import both cassette
  modules), NOT `src/core/cassette/` (barrel charter "spec-agnostic core" + M43 WP1 surface).
- `assertCassetteTargets(directory, names, force)` throws a **plain** `Error` containing
  "already exists" (keeps `tests/cassette/skills.test.ts:272` green when WP03 wires it — plain
  Error required; `filesystemOperation` `memory-cassette.ts:240-246` and the `SkillHeartbeatCassette`
  constructor `skill-heartbeat-cassette.ts:303-306` rewrite code-bearing errors).
- The single `--force` description constant (one source for all three registration surfaces,
  NFR-002) and the discipline-line constant: exact text `--force is meaningful only with --record`
  (R2-12 pinned; consumed as a NEW identical validator line by WP03 — pinned messages are never
  reworded).
- `fileName`/`indexName` canonical definitions live here (duplicated today at
  `memory-cassette.ts:45-46` / `skill-heartbeat-cassette.ts:45-46`; the rewiring of those
  duplicates is WP03's edit, within D-03's delegated helper-shape authority — R2-16 REJ upheld).
- No commits, pushes, merges, or GitHub writes.

## Subtasks

- [ ] T001 Create the module per the hard rules above.
- [ ] T002 `pnpm typecheck && pnpm test` green (module is unwired — the suite is unchanged);
      record the green run.

## Done when

T001–T002 complete in the lane; build green; `owned_files` only; report to the orchestrator
(scope + key checks, commit, independent reviewer).

## Activity Log

### 2026-12-15 — implementer (lane-a, M44ImplWP01b)

- **Files changed**: `src/cli/cassette-publication.ts` (NEW, owned — sole change; `git status --porcelain` shows only `?? src/cli/cassette-publication.ts`). No wiring, no other files.
- **Baseline (before first edit)**: `pnpm typecheck` exit 0; `pnpm test` → Test Files 183 passed (183), Tests 3267 passed | 4 skipped (3271). No red baseline.
- **Red-first evidence**: pre-creation import check `node --experimental-strip-types -e "await import('./src/cli/cassette-publication.ts')"` → `ERR_MODULE_NOT_FOUND` (exit 1). Post-creation: same import green + behavioral smoke (`node --experimental-strip-types`, scratch dir under /tmp): `assertCassetteTargets(dir, names, false)` throws plain `Error: Cassette target already exists: case-1.json` (matches `tests/cassette/skills.test.ts:272` `stringContaining("already exists")`); missing target and `force=true` do not throw; `fileName("case 1")==="case_1.json"`, `indexName==="_suite-index.json"`, `forceDiscipline==="--force is meaningful only with --record"`.
- **Gates (T002, after creation)**: `pnpm typecheck` green (exit 0); `pnpm test` → Test Files 183 passed (183), Tests 3267 passed | 4 skipped (3271) — identical to baseline; module is unwired, suite unchanged as specified.
- **Regression-coverage evidence**: N/A — no assertion changed, removed, or migrated (no behavior change; owned_files only).
- **Interpretations**: the `--force` description constant text is not pinned by the plan; exported as `forceDescription = "overwrite existing cassette targets"` (concise, matches existing help-text register). Discipline line exported as `forceDiscipline` (exact R2-12 text; WP03 prefixes the behave variant per its convention). `assertCassetteTargets` message mirrors the P1 probe spike (`"Cassette target already exists: <name>"`); existence via `lstatSync` (`throwIfNoEntry:false`), same as the existing `checkTargets`.
- **Blockers**: none. Hand-back: orchestrator to commit `src/cli/cassette-publication.ts` and run scope/key checks + independent review. No move-task/mark-status run.