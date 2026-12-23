---
work_package_id: WP04
title: Offline aggregation regression — fixtures + packaged-CLI standalone/mixed manifests (FR-002, FR-003, FR-004)
dependencies:
- WP01
- WP02
- WP03
requirement_refs:
- FR-002
- FR-003
- FR-004
planning_base_branch: kitty/mission-a2a-card-parse-validation-01MA38JW
merge_target_branch: dev
branch_strategy: Planning artifacts for this mission were generated on kitty/mission-a2a-card-parse-validation-01MA38JW. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into kitty/mission-a2a-card-parse-validation-01MA38JW unless the human explicitly redirects the landing branch; the mission branch reaches its merge target dev by pull request (plan branch contract).
subtasks:
- T015
- T016
- T017
- T018
history:
- at: "2026-12-18T18:05:45Z"
  actor: system
  action: "Prompt generated via /spec-kitty.tasks"
agent_profile: implementer-ivan
role: implementer
agent: omp
model: sonnet
execution_mode: code_change
owned_files:
- tests/fixtures/a2a/cards/empty.json
- tests/fixtures/a2a/cards/truncated.json
- tests/fixtures/a2a/cards/null.json
- tests/fixtures/a2a/cards/array.json
- tests/fixtures/a2a/cards/scalar.json
- tests/fixtures/a2a/manifest.invalid-card.json
- tests/fixtures/a2a/manifest.mixed-invalid.json
- tests/a2a/aggregation-invalid-card.test.ts
authoritative_surface: tests/fixtures/a2a/
create_intent:
- tests/fixtures/a2a/cards/empty.json
- tests/fixtures/a2a/cards/truncated.json
- tests/fixtures/a2a/cards/null.json
- tests/fixtures/a2a/cards/array.json
- tests/fixtures/a2a/cards/scalar.json
- tests/fixtures/a2a/manifest.invalid-card.json
- tests/fixtures/a2a/manifest.mixed-invalid.json
- tests/a2a/aggregation-invalid-card.test.ts
---

# WP04 — Offline aggregation regression (FR-002, FR-003, FR-004)

## ⚡ Do This First: Load Agent Profile

Use the `/spk-charter-profile-load` skill to load the agent profile specified in the frontmatter (or any user-defined profile), and behave according to its guidance before parsing the rest of this prompt.

- **Profile**: `implementer-ivan`
- **Role**: `implementer`
- **Agent/tool**: `omp`

If no profile is specified, run `spec-kitty agent profile list` and select the best match for this work package's `task_type` and `authoritative_surface`.

## Objective

IC-04 (plan.md): the offline regression that closes the issue's WP-3 aggregation half (PD-6; SC-001/003/005; C-001) — new card fixtures for the three failure classes, a standalone invalid-input manifest and a mixed manifest, and a packaged-CLI aggregation test proving human output, structured results and exit status agree in both shapes, with zero endpoint calls and every existing pin untouched. This WP also runs the mission gate (last code WP).

## Context & Constraints (read first)

- `plan.md` PD-6, IC-04 row + cross-cutting acceptance; `spec.md` acceptance criteria (1)–(5), SC-001/003/005, C-001; `quickstart.md` steps 3–6 (the exact reproduction commands) and step 8 (zero-endpoint guarantee).
- PD-6 hard rule: existing `tests/fixtures/a2a/manifest.json` and `manifest.controls.json` are NOT modified — their pins (`tests/a2a/manifest.test.ts:78-86` totalCases identity, `:111-121` `failed:0` → exit 0, `:133-146` skipped-never-failed; `tests/a2a/control-errored.test.ts:113-118` errored-control behavior) stay green untouched. `cards/valid.json` is reused by the mixed manifest, never edited.
- Case shape: follow `tests/fixtures/a2a/manifest.json` (`id`/`description`/`cardSource`/`gradingClass: "static-lint"`; `cardSource` is relative to the manifest dir). Invalid cases carry NO `expectation` field — the a2a grader/projection never consume it (verified: zero hits in `src/adapters/a2a/index.ts`); the loader defaults a missing field to `{}` (`types.ts:246-248`), so expectation-less cases are schema-safe (verify at the WP02 parse site while implementing). No live/behavioral grading classes, no endpoint fields.
- Packaged-CLI spawn: no in-repo precedent spawns `node dist/cli/index.js` (the `release-guard`/`release-tarball-plugin` tests mention it only inside package.json fixtures) — an explicitly new pattern; requires `pnpm build` first. Real precedents: script-spawn `execFileSync("node", [scriptPath, ...])` (`tests/scripts/check-rubric-citations.test.ts:28-30`); in-process `runCli` (`tests/a2a/behavioral-cli.test.ts:31,108`). Env hygiene precedent: `tests/a2a/manifest.test.ts` `afterEach` deletes `MUSTER_A2A_ENDPOINT`/`MUSTER_A2A_TOKEN`.
- Dependency note: this WP is claimed only after WP01–WP03 are approved (the frontmatter dependencies are the claim gate) — the guard, grader change and formatter extension must be in the lane base.

## Subtasks

### T015 — New card fixtures

- **Purpose**: the three PD-3 failure classes as shipped fixtures (issue acceptance (1)/(2); US-2 shapes).
- **Steps**: create under `tests/fixtures/a2a/cards/` (new files only):
  - `empty.json` — zero bytes (`empty-file` class);
  - `truncated.json` — `'{"name": "trunc'` (the QA3-003 reproduction shape from quickstart step 1; `malformed-json` class);
  - `null.json` — `null` (top level);
  - `array.json` — `[1, 2, 3]`;
  - `scalar.json` — `42` (the three non-object top levels are the `non-object-top-level` class).
- **Files**: the five listed fixture paths.
- **Validation**: `git status` shows exactly the new files; no existing fixture touched.

### T016 — New manifests

- **Purpose**: the standalone + mixed aggregation targets (US-4 scenarios 1–2).
- **Steps**: create `tests/fixtures/a2a/manifest.invalid-card.json` — one case per failure class (`static-empty-card`, `static-truncated-card`, `static-null-card`, `static-array-card`, `static-scalar-card`), all `gradingClass: "static-lint"`, `cardSource` pointing at the T015 fixtures, no `expectation`, no endpoint/live classes; and `tests/fixtures/a2a/manifest.mixed-invalid.json` — one invalid-input case (`truncated.json`) + one valid sibling reusing `cards/valid.json` with `expectation: { ok: true }` (shape of the `static-discovery-ok` case in `manifest.json`).
- **Files**: the two manifest paths.
- **Validation**: manifests load (`runManifest` parses them); existing manifests byte-identical.

### T017 — `tests/a2a/aggregation-invalid-card.test.ts`

- **Purpose**: prove all three verdict surfaces agree, standalone and mixed, offline (FR-004/SC-001/SC-003/SC-005).
- **Steps** (spawn the packaged CLI; `pnpm build` first):
  1. standalone `a2a run manifest.invalid-card.json` → exit 1; summary `failed` = 5, `passed` = 0, `skipped` = 0 (no invalid case is passed or skipped — SC-001); human output shows `FAIL <id>: … — <diagnostic>` per case;
  2. `--json` variant of the same run → every case carries `errored: true` and the same `detail.error` string as the human line (surfaces agree);
  3. mixed `a2a run manifest.mixed-invalid.json` → exit 1; the invalid case failed/errored; the valid sibling keeps its passing verdict (sibling cannot conceal, SC-003);
  4. zero endpoint calls — structural guarantee: `MUSTER_A2A_ENDPOINT`/`MUSTER_A2A_TOKEN` deleted in `afterEach` + every case `gradingClass: "static-lint"` = zero endpoint reads on the static path (`gradeStaticLintCase`, `src/adapters/a2a/index.ts:112-169`, reads no endpoint config; live classes skip when the endpoint is unset, `index.ts:403-410`); the parent-process `globalThis.fetch` stub cannot observe a spawned CLI child and is dropped from the spawn cases (quickstart §8 already words the guarantee correctly); optional active tripwire if wanted: one in-process assertion via the `runCase`/`runManifest` pattern (`tests/a2a/control-errored.test.ts:75-82`) with an in-process fetch stub (precedents: `tests/a2a/transport-multiturn.test.ts:173-185`, `tests/behavioral/runner.test.ts:675+`), keeping spawns for exit-code/stdout agreement only;
  5. untouched-pin re-verification inside the scoped run: `tests/a2a/manifest.test.ts` + `tests/a2a/control-errored.test.ts` green with no edits.
- **Files**: `tests/a2a/aggregation-invalid-card.test.ts` (new).
- **Validation**: all groups green; **stop condition** — any existing-manifest pin failing means a fixture was added to a pinned manifest — fix the fixture placement, never re-pin.

### T018 — Quickstart reproduction + mission-gate dry run

- **Purpose**: the plan's cross-cutting acceptance, executed once at the last code WP (no parallel duplicate runs).
- **Steps**: `pnpm build`; quickstart steps 4 (both manifests + `--json`/jq checks), 5 (single-file over `cards/empty.json` + `cards/truncated.json` — exit 1 + diagnostic) and 6 (ratchet: `cards/valid.json` exit 0; `manifest.json` exit 0); then the mission gate: `pnpm typecheck`, `pnpm typecheck:tests`, `pnpm test` (full offline suite 100% green — SC-002), `node scripts/check-rubric-citations.mjs`. Record every gate count + the quickstart outputs via `spec-kitty agent tasks add-history WP04 --note "..."` and the Activity Log.
- **Files**: none (validation only).
- **Validation**: all gates green; SonarCloud new-code coverage ≥ 80% runs as the existing CI gate on the PR (not local).

## Test Strategy

- Vitest for T017 (packaged-CLI spawn); quickstart CLI checks as manual evidence in the Activity Log; `pnpm test` full suite once at T018.

## Definition of Done

- Five card fixtures + two manifests created; existing fixtures byte-identical.
- Aggregation test green: standalone + mixed, all surfaces agree, zero endpoint calls; untouched-pin set green.
- Mission gate green and recorded; edits confined to `owned_files`.

## Risks & Mitigations

- Pin breakage from fixture placement → new manifests only (PD-6); T017 stop condition.
- Endpoint creep → env deletion + all-static class shape; static path reads no endpoint configuration.
- WP-order drift (claimed before dependencies approved) → the dependency claim gate refuses; never hand-pick a base.

## Rules

- Agents never commit, merge, rebase, check out, stash, reset or push — the orchestrator commits after scope + key checks.
- Edits confined to `owned_files`; nothing else in the tree may change.
- No network access in the offline suite.
- Any pin drift outside the deliberate-update sets named above is a stop, not a re-pin.