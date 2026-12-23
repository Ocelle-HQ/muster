---
work_package_id: WP06
title: Documentation, help line and mission gate (IC-04 docs part)
dependencies:
- WP03
- WP04
- WP05
requirement_refs:
- FR-009
- FR-011
planning_base_branch: fix/236-skprofile-input-diagnostics
merge_target_branch: fix/236-skprofile-input-diagnostics
branch_strategy: Planning artifacts for this mission were generated on fix/236-skprofile-input-diagnostics. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into fix/236-skprofile-input-diagnostics unless the human explicitly redirects the landing branch.
subtasks:
- T027
- T028
- T029
- T030
- T031
history: []
agent_profile: implementer-ivan
role: implementer
agent: claude
model: sonnet
authoritative_surface: CHANGELOG.md
execution_mode: code_change
owned_files:
- CHANGELOG.md
- site/src/content/docs/guides/spec-kitty-conformance.md
- docs/guides/spec-kitty-conformance.md
tags: []
---

## ⚡ Do This First: Load Agent Profile

Before reading anything else, load your assigned profile with `/ad-hoc-profile-load implementer-ivan`, then continue.

# WP06 — Documentation, help and the mission gate

## Objective

Keep docs, `--help` and CHANGELOG in sync with the new behaviour (charter directive 2), then run the **mission gate**: the full offline suite on Linux, both typechecks, the site build, and the packaged-CLI repro. WP06 also edits one string in `src/cli/index.ts` (the `--help` text) under the shared-file protocol in `tasks.md`: WP04 owns that file's `doSkProfileRun` region, WP06 only the help string.

## Context

- `plan.md` PD-10 (documentation), IC-04 (docs part), Traceability rows SC-003/SC-004; `quickstart.md` §1 (before/after repro) and §2 (test runs).
- Spec: FR-009, FR-011, C-003, C-004, C-005, SC-003, SC-004.
- Precedent for the bullet style: `CHANGELOG.md:27-41` (Keep a Changelog, `### Fixed`).

## Hard rules

1. Edit only `CHANGELOG.md`, the two guide pages, and the `--help` exit-code description in `src/cli/index.ts` (the two string pieces of exit-code line 2, L3360-3361 at the base; identify them by content, because WP04 shifts the line numbers). Nothing else in that file. `src/cli/index.ts` is not in this WP's `owned_files`: the orchestrator commits it under the recorded allowance in `tasks.md` (Hand-back point 1), and only if the diff of that file is that one string.
2. No legal or AI Act claims (C-004).
3. Heavy builds and tests run through `bash ~/.claude/skills/ocelle-implement/scripts/heavy.sh`. Delete scratch copies and build caches when each run ends. Agents never commit.

## Subtasks

### T027 — CHANGELOG [P]

Under `## Unreleased` add one `### Fixed` bullet: skprofile manifest input diagnostics for `doctrineRoot`, `profilesDir`, `schemaPath` and non-mapping documents (clear field-named stderr line, exit 2, no raw `TypeError`), no absolute path in these messages, and the **two intentional exit changes** (blank `doctrineRoot`: exit 1 → 2; blank `profilesDir`: exit 0 → 2), referencing #236.

### T028 — Guides [P]

Extend the skprofile exit sentence in `site/src/content/docs/guides/spec-kitty-conformance.md` (:83) and `docs/guides/spec-kitty-conformance.md` (:187): a missing, invalid or unavailable `profilesDir`/`schemaPath`/`doctrineRoot` yields exit 2 with a field-named stderr line. Leave site :111-114 (digest) as is.

### T029 — `--help` [P]

Replace the final clause of exit-code line 2 (`src/cli/index.ts` L3360-3361 at the base, the two pieces beginning `"  2  manifest (or projectionManifestPath)` and `"is declared but structurally missing"`; identify them by content, not line number, and leave the exit-code-1 line above them alone) so that the two string pieces read exactly `"  2  manifest (or projectionManifestPath) could not be read/parsed, or a required path field " + "(profilesDir, schemaPath, doctrineRoot) is missing, invalid or unavailable"`. This keeps PD-10's added meaning and drops the stale "declared but structurally missing" clause (plan PD-10 erratum). In T031 run `node dist/cli/index.js skprofile run --help` and paste the exit-code block into the WP log. `tests/skprofile/cli.test.ts:204-209` only checks `/exit-code contract/i`, so it stays green.

### T030 — Mission gate

Through `heavy.sh`: `pnpm build`, `pnpm typecheck`, `pnpm typecheck:tests`, then the **full suite on Linux/WSL**, then `cd site && pnpm install && pnpm build` (AGENTS.md; a fresh lane worktree has no `site/node_modules`). Record counts and any **pre-existing** baseline failure separately from new ones; a new red is a stop.

Linux run (quickstart.md §3). The branch is not pushed, so never clone the remote. First write the uncommitted WP06 edits to a patch in the scratchpad: `git -C <lane-f worktree> diff HEAD > <scratch>/wp06.patch`. Write the Linux steps to a script file in the scratchpad, `<scratch>/linux-gate.sh` (an inline `wsl bash -c '…'` from Git Bash loses `$(…)` variables, and Git Bash rewrites `/mnt/c/…` arguments). Run it in ONE `heavy.sh` call as `MSYS_NO_PATHCONV=1 bash heavy.sh wsl bash /mnt/c/<scratch-path>/linux-gate.sh '<repo>' '<scratch>/wp06.patch'` (the variable goes before the wrapper, because `heavy.sh` runs its arguments as `OC_HEAVY=1 "$@"`; or use `heavy.sh env MSYS_NO_PATHCONV=1 wsl …`, or call `wsl` from PowerShell), passing the main clone and the patch as Windows paths that the script converts with `wslpath -u`. The script uses `set -euo pipefail` and:
(a) downloads Node 22.12 with its SHA-256 checked and installs pnpm 10.27.0 with `npm install -g --prefix` (WSL has no Node; its `/tmp` is cleared between `wsl` calls);
(b) clones the **local** lane branch into a fresh directory on the WSL filesystem: `git clone --no-local --branch kitty/mission-skprofile-input-diagnostics-01MA6XKS-lane-f "$(wslpath -u "$1")" "$D"`; `cd "$D"`, `git apply "$(wslpath -u "$2")"`, and print `git rev-parse HEAD`, which must equal the lane-f worktree HEAD;
(c) runs `pnpm install --frozen-lockfile && pnpm build && pnpm typecheck && pnpm typecheck:tests && pnpm test:coverage` (`test:coverage` is the full suite plus the `text` coverage table, the same command as the CI sonar job);
(d) removes `$D` and the Node download in a `trap … EXIT`.
Delete the script and the patch from the scratchpad afterwards. Record the HEAD sha, the pass/fail counts and, from the coverage table, line and branch coverage for `src/adapters/spec-kitty-profile/{input-errors,manifest,schema,profile,references}.ts` and `src/cli/skprofile-diagnostics.ts`. SonarCloud gates the PR on new-code coverage (`sonar.qualitygate.wait=true`, `tests/**` excluded, and subprocess tests add none). If new or changed lines are under 80 percent, list the uncovered lines and stop for a decision: add a test in the owning WP, or remove the dead branch. If `check-rubric-citations` fails, re-run it alone before calling it new. Write `<repo>`, `<tmp>` or `[absolute path]` in the log, never a personal path.

### T031 — Packaged CLI and Windows run

Run `node <lane-f worktree>/dist/cli/index.js skprofile run <copy>/manifest.yaml` (absolute path to the built CLI) from a directory outside the repo for: untouched example (PASS, exit 0), `doctrineRoot` omitted, `""`, `./nope`, an absolute missing path (`"[absolute path]"`) — exactly as `quickstart.md` §1. Record stdout, stderr and exit codes in the WP log, with every personal path replaced by `<repo>`, `<tmp>` or `[absolute path]` (the key check refuses them; tasks.md Hand-back point 2). Then run `pnpm vitest run tests/skprofile` on Windows and compare it with WP01's T001 baseline list: a failing name not on that list is new and a stop (a manual step, not a CI gate).

## Definition of Done

- [ ] CHANGELOG, both guides and the help line updated; `site` build green.
- [ ] Full Linux suite, both typechecks green; baseline failures (if any) listed as pre-existing.
- [ ] Quickstart §1 transcript matches `contracts/diagnostics.md`; Windows `tests/skprofile` result recorded.
- [ ] Only the four named files changed; the `index.ts` diff is the help string alone.

## Reviewer guidance

Diff `src/cli/index.ts` and confirm one string changed. Re-run the Linux suite and the quickstart repro, and check the CHANGELOG states both exit changes.

## Activity Log

- WP06 implementer (claude/sonnet), lane-f at base HEAD 5a1f424 plus uncommitted edits.
- Files changed: CHANGELOG.md (one `### Fixed` bullet under Unreleased, names both exit changes, #236), site/src/content/docs/guides/spec-kitty-conformance.md and docs/guides/spec-kitty-conformance.md (exit sentence extended). Allowance: src/cli/index.ts, exactly one hunk, `@@ -3375,2 +3375,2 @@`: removed `"...or a required manifest path " +` / `"is declared but structurally missing"`; added `"  2  manifest (or projectionManifestPath) could not be read/parsed, or a required path field " +` / `"(profilesDir, schemaPath, doctrineRoot) is missing, invalid or unavailable"`. LF endings.
- Gates (Windows): build ok, typecheck ok, typecheck:tests ok, site `pnpm install && pnpm build` ok (22 pages). `vitest run tests/skprofile`: 16 files, 338 passed, 2 skipped, 0 failed (T001 baseline: none).
- T031 repro (built CLI, copy of example in <tmp>): untouched example PASS exit 0; doctrineRoot omitted exit 2 (also `--json`: stdout empty) `muster: spec-kitty-profile manifest: field "doctrineRoot" must be a non-empty path string (found: missing)`; `""` exit 2 `(found: blank string)`; `./nope` exit 2 `field "doctrineRoot" path "./nope" is unavailable: does not exist`; absolute missing exit 2 `path "[absolute path]" is unavailable: does not exist`; profilesDir `""` exit 2 `field "profilesDir" ... (found: blank string)`; profilesDir pointing at a file exit 2 `path "./manifest.yaml" is unavailable: is not a directory`. All match contracts/diagnostics.md. `--help` exit block: `2  manifest (or projectionManifestPath) could not be read/parsed, or a required path field (profilesDir, schemaPath, doctrineRoot) is missing, invalid or unavailable`.
- Gate (Linux/WSL, Node 22.12.0 sha-checked, pnpm 10.27.0, local clone of lane-f HEAD 5a1f424 + wp06 patch; `git apply` clean): install, build, typecheck, typecheck:tests ok. `test:coverage`: 196 files passed, 2 failed; 3598 passed, 4 failed, 4 skipped (3606). Includes both WP03 repo-mode pins (passed). **4 NEW reds (STOP)**: tests/scripts/check-register-schema.test.ts (2: "exits ok against the real, complete 12-entry register", "exits 0 against the real register") and tests/scripts/check-rubric-citations.test.ts (2: "exits 0 against the real docs/rubric/ corpus", "produces byte-identical stdout across repeated runs ..."). Not flaky: reproduced alone, and on lane-f without the WP06 patch. Same 4 tests PASS (32/32) on the planning base fix/236-skprofile-input-diagnostics (75b7dc1). Cause: docs/rubric/recorded-gaps.md (RG-007 line 88, RG-010 line 118) cite src/cli/index.ts lines 1010-1018, 1918-1922, 2479, 2620, 2106; WP04's +15 lines in doSkProfileRun shifted them (e.g. `return ok ? 0 : 1` was at 2479 on base). WP06 does not change the line count of src/cli/index.ts. Fix needs the cited line numbers in docs/rubric/recorded-gaps.md updated (outside WP06 owned files): orchestrator decision.
- Coverage (Linux, full suite, lines/branches): spec-kitty-profile input-errors.ts 100/100, manifest.ts 100/96.49 (uncovered 72-78 branch), profile.ts 100/88.88, references.ts 100/93.02, schema.ts 100/78.57; src/cli/skprofile-diagnostics.ts 100/100. Lines all well above 80 percent.
- Scratch cleanup: WSL clones and Node download removed by trap; scripts, patch and logs deleted from the scratchpad.
