---
work_package_id: WP02
title: "Script-walker ENOENT tolerance"
dependencies:
- WP01
requirement_refs:
- FR-001
- C-001
- C-004
tracker_refs:
- "#205"
planning_base_branch: feat/stable-test-gate
merge_target_branch: kitty/mission-stable-test-gate-01M9DSWT
branch_strategy: "Planning artifacts for this mission were generated on feat/stable-test-gate. During /spec-kitty.implement this WP branches from a dependency-specific base; its completed changes merge into the mission branch kitty/mission-stable-test-gate-01M9DSWT (lanes.json mission_branch), and spec-kitty's mission merge lands the mission branch into feat/stable-test-gate (the PR branch) unless the human explicitly redirects the landing branch."
subtasks:
- T005
- T006
- T007
- T008
phase: "Phase 2 - Walker tolerance"
model: sonnet
execution_mode: code_change
owned_files:
- scripts/check-rubric-citations.mjs
authoritative_surface: scripts/check-rubric-citations.mjs
agent: "omp"
shell_pid: "126497"
history:
- "Created by the orchestrator (ocelle-design tasks phase) for mission stable-test-gate-01M9DSWT"
---

# WP02 — Script-walker ENOENT tolerance

## Objective

Close the script-side race (IC-01 / FR-001): a directory that disappears mid-walk must not crash
`scripts/check-rubric-citations.mjs`. Minimal diff at the `readdirSync` call site; the script's
validation content and byte-stable output contract are unchanged (C-001, guarded by C-004).

## Prerequisite

WP01's red test (`tests/scripts/walk-enoent.test.ts`) must exist and be red for the right reason
(ENOENT mid-walk) before this fix lands — red-first evidence. If WP01's probe failed and the
operator activated the child-process fallback, follow the amended FR-003 mechanism instead and
note it in the hand-back.

Start ref: the mission-branch commit containing WP01's merged red test. Verify containment before
branching — `git merge-base --is-ancestor <WP01-merge-commit> <start-ref>`, or confirm the test
file exists at the start ref and fails with the ENOENT signature — and record the start ref and
the verification in the hand-back (PR #218 finding 1).

## Procedure

### T005 — The catch

- Wrap the `readdirSync` call inside `walk()` (`:75`) in a try/catch.
- **ENOENT-only**: a vanished subtree is treated as empty (skip the directory, continue the walk).
- **Re-throw every other error class** — no broad catch. Rationale (FR-001): ENOENT is the minimal
  correct class; ENOTDIR is the only other class reachable in the same window and must propagate;
  EACCES/ELOOP are unreachable because symlinks are skipped at `:79` before recursion.
- Add the doc comment recording the swallowed class (FR-001 requires it): one ENOENT class is
  swallowed by design, acceptable for a drift-check walker.

### T006 — Red turns green

- Green run: `pnpm vitest run tests/scripts/walk-enoent.test.ts` — it must pass now, with the
  result equal to the no-deletion baseline on the same fabricated tree (SC-001).
- Capture the red run too (the same command before the catch: expected ENOENT mid-walk failure)
  and hand back both outcomes with their commands.

### T007 — C-004 byte identity

- `tests/scripts/check-rubric-citations.test.ts` passes **unchanged** — the script's output on a
  static tree is byte-identical to before (the guard file is never edited; if it fails, the catch
  changed output — stop and re-read FR-001/C-001).

### T008 — Type + targeted runs

- `pnpm typecheck` green (the script is plain `.mjs`; the typecheck covers the repo's TS surface —
  run it anyway, it is a charter gate).
- Targeted: `tests/scripts/` runs green (both the C-004 guard and WP01's evidence test).

## Verification (hand-back)

- Diff limited to `scripts/check-rubric-citations.mjs` (catch + doc comment).
- Start ref named + containment verification recorded (PR #218 finding 1).
- Red→green run pair (`pnpm vitest run tests/scripts/walk-enoent.test.ts` before/after the catch,
  with outcomes) + C-004 run + typecheck output.

## Constraints

- Own only `scripts/check-rubric-citations.mjs`. Never edit the C-004 test, WP01's test, or
  `src/` (NFR-003).
- No change to what the script validates or its output contract (C-001); no new dependencies.

## Activity Log

- 2026-12-10T20:29:24Z – omp – shell_pid=126497 – Assigned agent via action command
- 2026-12-10T20:39:27Z – wp02-implementer – Implementation complete (T005–T008); hand-back to orchestrator.
  - Files changed (owned): `scripts/check-rubric-citations.mjs` only — ENOENT-only try/catch around the `readdirSync` at `walk()` (T005): vanished subtree treated as empty, every other error class re-thrown (`err?.code === "ENOENT"` guard), doc comment records the single swallowed class per FR-001. Diff: +20/−1, no other path touched (verified `git status --short` + `git diff --stat`). No out-of-map edits. No git/status/GitHub writes performed.
  - Start ref + containment (PR #218 finding 1): workspace HEAD `1a9a1e1` ("test(scripts): red-first ENOENT walk-race evidence (WP01)") — the mission-branch commit containing WP01's merged red test; containment verified by the prompt's second option: the test file exists at the start ref and fails with the ENOENT signature before the fix.
  - Red-first evidence (pre-fix, `pnpm vitest run tests/scripts/walk-enoent.test.ts`): `Test Files 1 failed (1)`, `Tests 2 failed | 1 passed (3)`; both deletion tests fail with `Error: ENOENT: no such file or directory, scandir '/tmp/muster-walk-enoent-<tmp>/staging'` at `readdirSync` ← `walk scripts/check-rubric-citations.mjs:75` — the exact expected-red signature from tasks.md orchestration rules.
  - Gate results (post-fix, same lane-b worktree, after `pnpm install`):
    - `pnpm vitest run tests/scripts/walk-enoent.test.ts` → GREEN: 3 passed (red→green pair closed; deletion runs equal the no-deletion baseline, SC-001).
    - `pnpm vitest run tests/scripts/check-rubric-citations.test.ts` → 20 passed, C-004 guard byte-untouched (combined run with walk-enoent: 23 passed (2 files)).
    - `pnpm typecheck` → exit 0; `pnpm typecheck:tests` → exit 0.
    - `pnpm vitest run tests/unit/invariants.test.ts` → 21 passed (lane-b baseline).
    - Whole `tests/scripts/` directory (window closed post-fix, run as green check): `Test Files 8 passed (8)`, `Tests 78 passed (78)` — no other failures.
  - Interpretations: none beyond the prompt — minimal diff at the `readdirSync` call site only; `listMarkdownFiles` and all validation/output logic untouched (C-001). Per the impl rules, no commit/move-task/mark-status performed; the orchestrator commits and moves status.
- 2026-12-11T16:20:10Z – omp – shell_pid=126497 – WP02 ENOENT tolerance landed; red window closed (walk-enoent 3 passed; tests/scripts 78/78 green)
- 2026-12-11T16:20:13Z – omp – shell_pid=126497 – Started review via action command
- 2026-12-11T16:41:34Z – user – shell_pid=126497 – Review passed: ENOENT-only catch at walk() readdirSync verified minimal (+20/-1, owned file scripts/check-rubric-citations.mjs only; lane commit 763d178). Red-first sensitivity reproduced on scratch copy (catch removed: 2 failed | 1 passed, ENOENT scandir signature at walk :75). Gates re-run green in lane: walk-enoent 3 passed; C-004 guard 20 passed byte-untouched; invariants 21 passed; tests/scripts/ 8 files 78 passed; typecheck + typecheck:tests exit 0. Output contract unchanged (single-hunk diff audit: listMarkdownFiles + all validation logic byte-identical; main() stdout/exit codes untouched); ENOTDIR re-thrown and ENOENT-to-empty verified empirically; doc comment matches FR-001 rationale. Scope/key-confinement/frozen-surface clean. Note: the two-dot diff's tests/unit/invariants.test.ts hunk is a WP03 mission-branch-side artifact (d31e871, merged after lane-b forked at 1a9a1e1), not a WP02 edit - git log mission..HEAD -- tests/unit/invariants.test.ts is empty. Non-blocking P3 (WP03-review precedent): no test pins the re-throw branch - a catch widened to swallow all error classes still passes 78/78.
