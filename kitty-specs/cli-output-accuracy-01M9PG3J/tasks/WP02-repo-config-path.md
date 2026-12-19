---
work_package_id: WP02
title: repo config path naming — name the given path quoted (IC-02)
dependencies: []
requirement_refs:
- FR-002
- SC-002
planning_base_branch: feat/cli-output-accuracy
merge_target_branch: feat/cli-output-accuracy
branch_strategy: Planning artifacts for this mission were generated on feat/cli-output-accuracy. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/cli-output-accuracy unless the human explicitly redirects the landing branch.
base_branch: kitty/mission-cli-output-accuracy-01M9PG3J
base_commit: 15040a232c3ee9a6754e12b4a34f71b31d241157
created_at: '2026-12-15T02:03:44.182373+00:00'
subtasks:
- T006
- T007
- T008
phase: Phase 1 - Implementation
history: []
agent_profile: node-norris
authoritative_surface: src/cli/repo-config.ts
create_intent: []
execution_mode: code_change
model: task:low
owned_files:
- src/cli/repo-config.ts
- src/cli/repo-inputs.ts
- tests/repo/config.test.ts
tags: []
tracker_refs:
- '#210'
---

# Work Package WP02 — repo config path naming (IC-02)

## Goal

`run --config <missing>` names the **given** path (quoted), not just the basename. The emitter
and the redactor are untouched.

## Read first

- `kitty-specs/cli-output-accuracy-01M9PG3J/plan.md` — IC-02 (emitter `repo-inputs.ts:12-14`,
  pins `config.test.ts:27/:32`, portability limitation).
- `kitty-specs/cli-output-accuracy-01M9PG3J/research.md` — d2 reproduction.

## Hard rules

- Edit **only** `owned_files`. The emitter `failure()` `src/cli/repo-inputs.ts:12-14`
  (`Repository input ${JSON.stringify(path)} ${reason}.`) stays as-is — the fix is the path form
  fed into it, not the emitter.
- Path form: name the **given** path as passed, quoted. A quoted relative path survives
  `safeDiagnostic`/`portableDiagnosticText` (`src/cli/report/static.ts:700-707`); a quoted absolute path is
  rewritten to `"[absolute path]"` per the portability model (`finding-policy.ts:113-117`) —
  intentional; document in the lane report for the PR body (hand-back), do not extend the
  redactor.
- `tests/repo/config.test.ts:27` (`"cts.yml"`) / `:32` (`"alias"`) pins go through the SAME
  emitter and must stay green — verify, don't rewrite (edit only if a pin genuinely contradicts
  the bound path form; record any such edit).
- No commits, pushes, merges, or GitHub writes.

## Subtasks

- [ ] T006 Red-first: `run --config <missing-relative>` names the given quoted path (currently
      basename-only); capture the red run.
- [ ] T007 `src/cli/repo-config.ts:58-62`: keep the read keyed on `root` + `basename(full)`; make
      the error carry the given path (display-path argument through `checkRepoPath`/`readRepoFile`/
      `inspect`, or re-emit at the `:61` call site) — emitter `failure()` text unchanged (R2-10).
- [ ] T008 Green: `tests/repo/config.test.ts` pins green; `pnpm typecheck && pnpm test` green;
      record the d2-style output.

## Done when

T006–T008 complete in the lane; red-first evidence captured; `owned_files` only; report to the
orchestrator.

## Activity Log

### 2026-12-15 — WP02 implemented in lane-b (M42ImplWP02)

- **Files changed (owned)**: `src/cli/repo-inputs.ts` (optional `display` param threaded through `inspect`/`checkRepoPath`/`readRepoFile`, defaulting to `path`; all seven `failure()` call sites name `display`; emitter `failure()` text at `:12-14` untouched); `src/cli/repo-config.ts:61` (read still keyed on `root` + `basename(full)`, given `configPath` passed as display path). **Out-of-map**: none. `tests/repo/config.test.ts` unchanged.
- **Baseline (pre-edit)**: `pnpm test` green — 183 files, 3267 passed | 4 skipped (3271).
- **Red-first (T006)**: `run --config nested/missing.yaml` (missing) before fix → `muster: Repository input "missing.yaml" is missing or inaccessible.` exit 2 — basename-only, wrong reason per IC-02 (evidence `/tmp/ocelle-implement/m42-wp02-red-rel.log`; absolute-path variant `m42-wp02-red-cli.log`).
- **Green (T008)**: same command after fix → `muster: Repository input "nested/missing.yaml" is missing or inaccessible.` exit 2 (`m42-wp02-green-rel.log`); `pnpm typecheck` clean; `pnpm vitest run tests/repo/config.test.ts` 23/23 green (pins `:27` `"cts.yml"` / `:32` `"alias"` untouched and green — they flow through the unchanged emitter with `display` defaulting to `path`); `pnpm test` green — 183 files, 3267 passed | 4 skipped (3271), identical to baseline (`m42-wp02-final-test.log`).
- **Portability limitation (for PR body, orchestrator)**: a quoted ABSOLUTE given path is rewritten by `portableDiagnosticText` to `Repository input "[absolute path]" is missing or inaccessible.` (`m42-wp02-abs.log`) — intentional per ruling; redactor not extended.
- **Regression coverage**: N/A — no assertion changed or removed; no new test added (WP binds existing pins stay green + recorded d2-style output).
- **Blockers**: none.