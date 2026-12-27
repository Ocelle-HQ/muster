---
work_package_id: WP03
title: Repo-mode pin — characterise muster run before the CLI change (IC-04 pin part)
dependencies: []
requirement_refs:
- FR-011
planning_base_branch: fix/236-skprofile-input-diagnostics
merge_target_branch: fix/236-skprofile-input-diagnostics
branch_strategy: Planning artifacts for this mission were generated on fix/236-skprofile-input-diagnostics. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into fix/236-skprofile-input-diagnostics unless the human explicitly redirects the landing branch.
subtasks:
- T014
- T015
- T016
- T017
history: []
agent_profile: implementer-ivan
role: implementer
agent: claude
model: sonnet
authoritative_surface: tests/repo/
execution_mode: code_change
owned_files:
- tests/repo/run.test.ts
create_intent: []
tags: []
---

## ⚡ Do This First: Load Agent Profile

Before reading anything else, load your assigned profile with `/ad-hoc-profile-load implementer-ivan`, then continue.

# WP03 — Repo-mode pin (SC-006)

## Objective

Repo mode (`muster run`) has its own `skprofile.*` input guard (`src/cli/repo-inputs.ts:193-200`) and must stay **byte-stable** (FR-011). This WP adds two characterisation tests that are **green on the base**, so they prove, once the CLI changes in WP04, that repo mode did not move. No source file changes.

## Context

- `plan.md` PD-7 (probed outcomes) and the IC-04 block; research.md R1 (probe record).
- Existing patterns: `tests/repo/run.test.ts` (the `invoke()` harness collects **every** stderr write, so use `toContain`, never `toBe` on all of stderr); skprofile cases near :227; `tests/repo/dispatch.test.ts` (the `skprofile` row at :58).
- Spec: FR-011, SC-006.

## Hard rules

1. Edit only `tests/repo/run.test.ts`, append-only. No `src/` change.
2. A test that is green on the base proves nothing until its failure mode is shown (T017). Do not commit the temporary break.
3. Agents never commit; delete any scratch copy when done.

## Subtasks

### T014 — Baseline

Before editing, run `npx vitest run tests/repo/run.test.ts tests/repo/dispatch.test.ts` through `heavy.sh` and record the pass counts in the WP log. On Windows some baseline path tests fail (about 67 repo-wide); note which, so the post-change comparison is like for like. Prefer the Linux/WSL recipe if available.

### T015 — Absent `skprofile.doctrineRoot`

Append a case in the existing skprofile config style (run.test.ts:228-229): `setup({ skprofile: "profile/manifest.yaml", … })`, `cp(fixture("fixtures/skprofile"), join(root, "profile"), { recursive: true })`, then rewrite `profile/manifest.yaml` through a YAML parse with `doctrineRoot` deleted, so that `schemaPath` and `profilesDir` pass and the `doctrineRoot` check is reached. T016 uses the same copy with `doctrineRoot: "  "`. The anchors below are fixed: if the line differs, stop and report; do not weaken them. Assert exit 2 and `stderr` `toContain` the full line `muster: skprofile: Repository input "skprofile.doctrineRoot" requires a local relative path.`

### T016 — Whitespace-only `doctrineRoot`

`doctrineRoot: "  "`: capture fails first (PD-7). Assert exit 2 and two `toContain` anchors: `Repository input "profile/  "` and `is missing or inaccessible`.

### T017 — Guard the guard

Temporarily change one expected string locally, confirm the test goes red for that reason, revert, and record it in the WP log. The orchestrator checks the working tree shows only the two appended tests.

## Definition of Done

- [ ] Both pins green on the base; baseline and post-edit counts in the WP log.
- [ ] Guard-the-guard evidence recorded; the break reverted.
- [ ] `tests/repo/dispatch.test.ts` and the existing `run.test.ts` skprofile cases still green.
- [ ] Only `tests/repo/run.test.ts` changed, append-only.

## Reviewer guidance

Confirm no `src/` file changed, assertions use `toContain` (not whole-stderr `toBe`), and the whitespace pin does not depend on a platform-specific path spelling. Re-run T017 yourself: change one expected string in a new test, run it, confirm it goes red for that reason, change it back, and confirm that `git status` in the lane shows no change.

## Activity Log

- 2026-12-19 implementer-ivan (WP03, lane c): T014-T017 done; no commit, no status move.
  - Files changed: `tests/repo/run.test.ts` only (+26 lines, 0 deletions, LF). Two `it` pins plus one appended helper `skprofileWithDoctrineRoot`. No `src/` change.
  - Install: `pnpm install --frozen-lockfile` via heavy.sh, lockfile and package.json untouched.
  - T014 baseline (Windows, `vitest run tests/repo/run.test.ts tests/repo/dispatch.test.ts`): 40 passed, 3 failed (43). Known baseline Windows path failures: "refuses report output aliases...", "rejects output under an enumerated manifest directory...", "names the given absolute config path verbatim...".
  - Post-edit: 42 passed, 3 failed (45), same three failures; both new pins green, dispatch.test.ts green.
  - T015: manifest copied from fixtures/skprofile, rewritten via YAML parse with `doctrineRoot` deleted; asserts exit 2 and stderr contains the full line `muster: skprofile: Repository input "skprofile.doctrineRoot" requires a local relative path.` (with trailing newline).
  - T016: `doctrineRoot: "  "`; asserts exit 2, stderr contains `Repository input "profile/  "` and `is missing or inaccessible`.
  - T017 red evidence: temporarily changed the T015 string to `...relative pathX.` and the T016 anchor to `is missing or inaccessibleX`. Both pins went red, each on the expected-vs-received diff of exactly that string (Received held the real `...relative path.` / `Repository input "profile/  " is missing or inaccessible.`). Reverted from a saved copy; `git diff --stat` in the lane shows only `tests/repo/run.test.ts | 26 insertions`, no `X` remnants.
  - Interpretation: to keep the edit append-only I did not touch the import line; `parse` is imported dynamically (`await import("yaml")`) inside the helper. The reviewer may prefer a top-level `parse` import (one-line change to line 7).
  - Scratch: none left in the scratchpad.
