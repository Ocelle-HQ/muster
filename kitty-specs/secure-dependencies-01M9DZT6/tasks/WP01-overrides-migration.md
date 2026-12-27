---
work_package_id: WP01
title: Migrate overrides to the settings file and keep the release gate green
dependencies: []
requirement_refs:
- BD-004
- BD-005
- BD-006
- C-001
- C-003
- C-005
- C-006
- FR-001
- FR-002
- FR-006
- NFR-001
- NFR-003
- SC-001
- SC-002
- SC-006
tracker_refs: ['#206']
planning_base_branch: feat/secure-dependencies
merge_target_branch: feat/secure-dependencies
branch_strategy: Planning artifacts for this mission were generated on feat/secure-dependencies. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/secure-dependencies unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
- T004
- T005
- T006
agent: "omp"
history: []
agent_profile: node-norris
authoritative_surface: pnpm-workspace.yaml
create_intent:
- pnpm-workspace.yaml
execution_mode: code_change
model: task:low
owned_files:
- package.json
- pnpm-workspace.yaml
- scripts/release-smoke.mjs
- scripts/prepare-image.mjs
tags: []
shell_pid: "2259726"
---

# Work Package WP01 — Migrate overrides to the settings file and keep the release gate green

## Goal

Move the esbuild/undici security pins out of the `package.json` `pnpm.overrides` field (ignored
by pnpm ≥11) into a settings-only `pnpm-workspace.yaml` (honoured by the pinned pnpm 10.27.0 and
read by pnpm ≥11), and keep the release-gate scripts green across the migration. This is the
plan's forced-consequence pair (IC-01 + IC-04): post-migration the frozen installs in
`release-smoke.mjs` / `prepare-image.mjs` hit `ERR_PNPM_LOCKFILE_CONFIG_MISMATCH` unless the
`--ignore-workspace` flag is dropped and the workspace yaml is copied into the closure — so the
script edits land **with** the migration or the mission PR's own rehearsal gate goes red.

## Read first

- `kitty-specs/secure-dependencies-01M9DZT6/spec.md` — FR-001/FR-002/FR-006, SC-001/SC-002/SC-006,
  C-001/C-003/C-005/C-006, NFR-001/NFR-003, BD-004/BD-005/BD-006.
- `kitty-specs/secure-dependencies-01M9DZT6/plan.md` — IC-01, IC-04.
- `kitty-specs/secure-dependencies-01M9DZT6/research.md` — surfaces 1–3 (settings-only yaml
  acceptance on 10.27.0; the frozen-lockfile config check enforces the recorded match), surface 6
  (the A/B probe legs) and surface 11 (in-lane store mechanics).
- `kitty-specs/secure-dependencies-01M9DZT6/tasks.md` — WP01 subtasks T001–T006 (exact anchors, the
  shared-install-array constraint, the A/B probe spec) + the implement-phase orchestration rules.
- The implement rules file in the session scratchpad.

## Hard rules

- Edit **only** `owned_files`. `pnpm-lock.yaml` belongs to WP02 — do not touch it (FR-002: the
  existing lockfile must be accepted unchanged). If a frozen check wants to rewrite the lockfile,
  that is a red flag: stop and report.
- Never run `pnpm update` (disqualified by probe — `research.md` surface 4).
- `packageManager` stays `pnpm@10.27.0` (NFR-003/BD-006); the only `package.json` edit is removing
  the `pnpm` field (NFR-001).
- The overrides block is byte-identical in selectors and targets to the current `pnpm.overrides`
  (C-005): `esbuild@>=0.17.0 <0.28.1` → `0.28.1`; `undici@>=7.0.0 <7.28.0` → `7.28.0`;
  `undici@>=6.0.0 <6.27.0` → `6.27.0`. Settings-only — **no** `packages:` key.
- The `pnpm-workspace.yaml` is settings-only: an `overrides:` block with the three entries above,
  written the way the lockfile writes them (unquoted selectors/targets). `site/pnpm-workspace.yaml`
  is a *shape* precedent only — do not copy its quoted selector or its `allowBuilds:` placeholder.
  The full verbatim target file (byte-identical to the lockfile's recorded `overrides:` at
  `pnpm-lock.yaml:7-10`):

  ```yaml
  overrides:
    esbuild@>=0.17.0 <0.28.1: 0.28.1
    undici@>=7.0.0 <7.28.0: 7.28.0
    undici@>=6.0.0 <6.27.0: 6.27.0
  ```
- Do not commit, push, merge or write to GitHub. Work in the lane, capture evidence, stop and
  report at the hand-back point.

## Evidence (red-first)

- SC-006 A/B probe, run in the post-migration lane tree on the pinned pnpm 10.27.0 — red leg:
  `pnpm install --frozen-lockfile --ignore-workspace` fails with
  `ERR_PNPM_LOCKFILE_CONFIG_MISMATCH`; green leg: `pnpm install --frozen-lockfile` passes and the
  lockfile stays byte-identical (`git diff --exit-code pnpm-lock.yaml` empty). Capture both legs
  (command + exit code + the error string). The unflagged leg may run online (the flagged leg's
  config check fires before any store access); the `--offline` shape is `research.md` surface 11.
- Synthetic-closure dry run (SC-006 container leg, FR-006b): copy the post-migration `package.json`
  + `pnpm-lock.yaml` + `pnpm-workspace.yaml` into a temp dir and run the post-edit release-smoke
  install array with cwd=closure — expect exit 0 + a byte-identical lockfile. This exercises the
  `prepare-image.mjs` closure edit before any container-release run.
- T003: `pnpm install --frozen-lockfile` green on 10.27.0 with the lockfile accepted unchanged
  (SC-001/SC-002); the recorded `overrides:` section matches the new settings source.

## Done when

T001–T006 complete in the lane; the A/B pair and the frozen-install green are captured as probe
output; `owned_files` only; report to the orchestrator (who runs the scope + key checks, commits,
and dispatches the independent reviewer).

## Activity Log
- 2026-12-12T11:50:40Z – omp – shell_pid=126486 – Assigned agent via action command
- 2026-12-12T12:05:00Z – omp (M38WP01Implementer) – T001–T006 complete in lane-a. Files changed (owned_files only): package.json (removed the `pnpm` field, lines 80-86; nothing else touched, `packageManager` pin intact); pnpm-workspace.yaml (NEW, settings-only `overrides:` block, byte-identical selectors/targets to the old `pnpm.overrides` and to the lockfile's recorded `overrides:` at pnpm-lock.yaml:7-10, no `packages:` key); scripts/release-smoke.mjs:74 (dropped `--ignore-workspace` from the shared install array — the array stays shared with the consumer install at :96); scripts/prepare-image.mjs (added `copyFile` of `pnpm-workspace.yaml` into the closure after the lockfile copy at :43, and dropped `--ignore-workspace` from the install args; the :50 removal list already covers `node_modules/.pnpm-workspace-state-v1.json`, no extra cleanup added). Gates (all via `heavy`, pnpm 10.27.0, Node 22.22.2): T003 `pnpm install --frozen-lockfile` exit 0, `git diff --exit-code pnpm-lock.yaml` exit 0 (lockfile accepted unchanged, recorded overrides match the new settings source). T006 A/B probe in the post-migration lane tree — red leg `pnpm install --frozen-lockfile --ignore-workspace` exit 1 with `ERR_PNPM_LOCKFILE_CONFIG_MISMATCH Cannot proceed with the frozen installation. The current "overrides" configuration doesn't match the value found in the lockfile`; green leg `pnpm install --frozen-lockfile` exit 0 with `git diff --exit-code pnpm-lock.yaml` exit 0. Synthetic-closure dry run (FR-006b): post-migration package.json + pnpm-lock.yaml + pnpm-workspace.yaml copied to a temp dir, synthetic store filled non-offline then the post-edit release-smoke install array (`pnpm install --offline --frozen-lockfile --ignore-scripts --store-dir <synthetic>`) run with cwd=closure — exit 0, lockfile byte-identical. Red-first: the red A/B leg is the pre-script-fix failure mode for the right reason (workspace config ignored → overrides mismatch); evidence logs under /tmp/m38-WP01-*.log. Interpretations: none beyond the prompt — `pnpm-lock.yaml` untouched (WP02 owns it); no git/GitHub writes performed; hand-back to orchestrator for scope+key checks and commit.
- 2026-12-12T12:43:54Z – omp – shell_pid=126486 – WP01: pnpm.overrides migrated from the package.json pnpm field to a new settings-only pnpm-workspace.yaml overrides block (byte-identical selectors/targets to the old field and the lockfile, no packages: key); packageManager pnpm@10.27.0 pin untouched; --ignore-workspace dropped from the release-smoke.mjs install array and prepare-image.mjs; pnpm-workspace.yaml copied into the release closure; pnpm-lock.yaml untouched (WP02-owned, FR-002 held). Gates via heavy (pnpm 10.27.0, Node 22): frozen-lockfile exit 0 + lockfile diff empty; red A/B probe (--ignore-workspace -> ERR_PNPM_LOCKFILE_CONFIG_MISMATCH exit 1; frozen -> exit 0, diff empty); synthetic-closure dry run exit 0 + lockfile byte-identical. Red-first evidence + logs captured.
- 2026-12-12T12:43:56Z – omp – shell_pid=2259726 – Started review via action command
- 2026-12-12T13:08:46Z – user – shell_pid=2259726 – Independent review passed. All four owned files match the WP: settings-only pnpm-workspace.yaml with the three pins byte-identical to the old pnpm.overrides and to pnpm-lock.yaml:7-10 (unquoted, no packages: key); pnpm field removed from package.json with the pnpm@10.27.0 pin untouched; --ignore-workspace dropped from the shared release-smoke install array (still shared with the consumer install at :96) and from prepare-image.mjs, with pnpm-workspace.yaml copied into the closure after the lockfile copy; pnpm-lock.yaml unchanged (FR-002 held). Gates re-run by the reviewer via heavy on scratch copies (pnpm 10.27.0, Node 22.22.2): (1) pnpm install --frozen-lockfile exit 0 with the lockfile byte-identical; (2) red A/B leg --ignore-workspace exit 1 with ERR_PNPM_LOCKFILE_CONFIG_MISMATCH, green leg exit 0; (3) synthetic-closure dry run with the post-edit release-smoke install array exit 0, lockfile byte-identical. Weakening plants all caught: tampered yaml target -> mismatch on the unflagged leg; closure without the yaml -> mismatch (copyFile is load-bearing); pre-migration tree with the flag -> exit 0 (probe discriminates; IC-04 coupling confirmed). Scope: only owned_files changed in range (substantive patch 087078c identical to the range diff); frozen surfaces clean (lockfile/site/.github/src/test/qa log empty; files whitelist untouched, yaml+lock not published); key confinement clean (no /home paths, emails or keys in the diff). Anti-pattern checklist: no FAIL items (dead code, synthetic fixtures, silent returns, fragility N/A - config/script edits only). Activity-log interpretations verified (:50 removal list pre-existing; shared array claim true).
