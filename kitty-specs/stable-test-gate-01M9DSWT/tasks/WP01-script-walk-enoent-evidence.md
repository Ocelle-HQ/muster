---
work_package_id: WP01
title: "Script-walk ENOENT red evidence (P1 probe)"
dependencies: []
requirement_refs:
- FR-003
tracker_refs:
- "#205"
planning_base_branch: feat/stable-test-gate
merge_target_branch: kitty/mission-stable-test-gate-01M9DSWT
branch_strategy: "Planning artifacts for this mission were generated on feat/stable-test-gate. During /spec-kitty.implement this WP branches from a dependency-specific base; its completed changes merge into the mission branch kitty/mission-stable-test-gate-01M9DSWT (lanes.json mission_branch), and spec-kitty's mission merge lands the mission branch into feat/stable-test-gate (the PR branch) unless the human explicitly redirects the landing branch."
subtasks:
- T001
- T002
- T003
- T004
phase: "Phase 1 - Probes & red-first evidence"
model: opus
execution_mode: code_change
owned_files:
- tests/scripts/walk-enoent.test.ts
create_intent:
- tests/scripts/walk-enoent.test.ts
authoritative_surface: tests/scripts/walk-enoent.test.ts
agent: "omp"
shell_pid: "126497"
history:
- "Created by the orchestrator (ocelle-design tasks phase) for mission stable-test-gate-01M9DSWT"
---

# WP01 — Script-walk ENOENT red evidence (P1 probe)

## Objective

Prove — before any production change — that the repo's red-first evidence mechanism can reach the
`.mjs` script's module graph, then pin the test that fails against the current walker for the
right reason. Spec: FR-003 (mechanism), with SC-001's acceptance shape and the C-004 byte-identity
guard as context. Plan: IC-02 (this WP = probe + test, one concern per the IC's ownership hint).

## Why the probe exists (R2-10 contingency, pinned)

No in-repo precedent proves `vi.mock("node:fs")` interception reaches a **`.mjs` importer**: the
three precedents (`tests/integration/capped-record.test.ts:11-21`, `tests/cassette/memory.test.ts:14`,
`tests/cassette/skills.test.ts:16`) all have `.ts` importers, and the one in-process `.mjs`-importing
test (`tests/scripts/check-rubric-citations.test.ts:16-21`) has no `vi.mock` at all.
`vitest.config.ts` carries only `include` + `coverage` — nothing in-repo settles the question.
P1 is the probe that settles it.

## Procedure

### T001 — P1 probe

1. Fabricate the fixture tree (parent dir + subdirectory; the script's `walk()` exports at
   `scripts/check-rubric-citations.mjs:73` / `checkRubricCorpus` at `:223` are the entry points).
2. Build the hoisted-flag-gated wrapper per the repo convention (`capped-record.test.ts:11-21`:
   `vi.hoisted` mutable gate + `vi.mock("node:fs", async importOriginal => …)` spreading the
   original module, `readdirSync` wrapper deletes the fixture subdirectory **after** the parent
   listing is served).
3. Run against the exported `walk()`/`checkRubricCorpus`; confirm the deletion trigger fires and
   the module graph is undisturbed (the script's other exports still resolve).
4. Capture evidence for hand-back (research.md is orchestrator-recorded — hand the raw output, do
   not edit research.md): command, exit code, failure reason (or success), vitest version.

### T002 — Probe gate (STOP rule)

- **If** interception works (wrapper fires, graph undisturbed): continue to T003.
- **If** interception does **not** reach the `.mjs` module graph: **STOP**. Hand back the probe
  evidence. The pinned fallback (plan-squad R2-10): the child-process `NODE_OPTIONS=--import`
  preload patch (env-gated `readdirSync` wrapper, same deletion trigger; precedent
  `scripts/release-smoke.mjs:253`) becomes the pinned FR-003 evidence mechanism and the in-process
  test is dropped, not kept red. Activating it amends FR-003/SC-001's "in-process" wording by spec
  erratum — an **operator decision**; do not proceed past this gate without it.

### T003 — Red-first test (`tests/scripts/walk-enoent.test.ts`, new)

- In-process test in `tests/scripts/` calling the exported `walk()` / `checkRubricCorpus`.
- Deletion trigger: fixture subdirectory vanishes after the parent listing (mid-walk ENOENT at
  `:75`'s `readdirSync`).
- Baseline: the no-deletion run on the same fabricated tree — the corpus check's result with the
  deletion must equal the no-deletion baseline result once the fix lands (SC-001); record both.
- Red requirement: the test **fails against the current walker** with ENOENT mid-walk, for the
  right reason (assert the failure mode in the hand-back evidence, not a red herring).
- The test stays red until WP02 lands the fix — do not touch the script in this WP.

### T004 — Coexistence checks

- C-004 byte-identity guard (`tests/scripts/check-rubric-citations.test.ts`) passes unchanged — run
  it as its own explicit green check: `pnpm vitest run tests/scripts/check-rubric-citations.test.ts`;
  the guard file itself is never edited.
- Run the new red test as a separate command: `pnpm vitest run tests/scripts/walk-enoent.test.ts` —
  it must fail with ENOENT mid-walk. Never run the whole `tests/scripts/` directory as a green
  check during the WP01→WP02 window: it selects this deliberately red test (PR #218 finding 2).
- `pnpm typecheck:tests` green.

## Verification

- Red run captured: `pnpm vitest run tests/scripts/walk-enoent.test.ts` — exit code, ENOENT
  failure reason (`ENOENT ... scandir <staged-subdir>` from the `readdirSync` in `walk()`),
  vitest version (hand-back).
- C-004 guard run green as a separate explicit command (hand-back).
- `pnpm typecheck:tests` green (hand-back).

## Constraints

- Own only `tests/scripts/walk-enoent.test.ts` (new). Never edit `scripts/check-rubric-citations.mjs`
  (WP02), the C-004 test, or anything under `src/` (NFR-003).
- No new dependencies; no runner-config changes (C-002).
- Staging: if the probe needs a temp tree, stage it outside the repo root (`tmpdir()`) — this
  mission's premise is that the repo root stays quiet during the walk (FR-002).

## Activity Log

- 2026-12-10T18:50:06Z – omp – shell_pid=126497 – Started implementation via action command
- 2026-12-10T19:38:04Z – omp – wp01-implementer – WP01 implementation complete. P1 probe gate PASSED (in-process interception reaches the .mjs module graph); red-first evidence pinned; stopping and reporting per the implementation rules — no commit, no status write (orchestrator-only).

  Files changed (lane-a worktree, branch `kitty/mission-stable-test-gate-01M9DSWT-lane-a`, base `6ac978a`; left uncommitted for the orchestrator):

  - NEW `tests/scripts/walk-enoent.test.ts` (144 lines) — the sole change (the WP's owned file). `git status` shows only this untracked file; `git diff` empty. C-004 guard, `scripts/check-rubric-citations.mjs`, `src/`, runner config: untouched. Key-confinement pattern check on the new file: ok.

  T001/T002 — probe gate: PASS (continue; no R2-10 fallback needed). In-process `vi.mock("node:fs", importOriginal)` interception reaches the `.mjs` module graph: the deletion trigger fired (the fixture subdirectory can only vanish via the wrapper's `rmSync`, and the wrapper only fires on the walk root's listing — made inside the script's `walk()`), and the module graph is undisturbed (`walk`, `checkRubricCorpus`, `BASE_EXCLUDES` all resolve; the baseline test uses all three and is green). A trigger-never-fired outcome is coded as a distinct assertion failure ("deletion trigger never fired — … P1 probe failure"), so the probe's two outcomes are unambiguously distinguishable; that branch did not occur.

  T003 — red-first test pinned (3 `it()`s over one fabricated tree shape): the no-deletion baseline (green before and after WP02; records the baseline `walk()` listing and the clean corpus result); the `walk()` deletion (red); the `checkRubricCorpus` deletion with the SC-001 baseline equivalence on the same fabricated tree shape (red). Staging under `tmpdir()` (FR-002 premise: the repo root stays quiet during the walk). Deletion trigger per the FR-003 convention (`tests/integration/capped-record.test.ts:11-21`): `vi.hoisted` mutable gate + spreading `readdirSync` wrapper that deletes the fixture subdirectory after the parent listing is served.

  T004 — gates (lane-a after `pnpm install`; Node v22.22.2, pnpm 10.27.0, vitest v5.1.2):

  - `pnpm typecheck:tests` — exit 0 (green; the new test file type-checks; production code untouched).
  - `pnpm vitest run tests/scripts/walk-enoent.test.ts` — exit 1 (RED as required): Test Files 1 failed (1); Tests 2 failed | 1 passed (3).
  - `pnpm vitest run tests/scripts/check-rubric-citations.test.ts` — exit 0 (green; C-004 guard byte-untouched): Test Files 1 passed (1); Tests 20 passed (20).
  - `pnpm vitest run tests/unit/invariants.test.ts` — exit 0 (green; interim-window guard per tasks.md hand-back 4): Test Files 1 passed (1); Tests 21 passed (21).
  - The whole `tests/scripts/` directory was never run as a green check during this window (tasks.md orchestration rules; PR #218 finding 2).

  Red-first evidence (verbatim; command `pnpm vitest run tests/scripts/walk-enoent.test.ts`, exit code 1; a rerun confirmed the identical failure signature; the worktree path in the RUN banner is redacted per key confinement):

  ```
 RUN  v5.1.2 <lane-a worktree>

 ❯ tests/scripts/walk-enoent.test.ts (3 tests | 2 failed) 11ms
   ❯ check-rubric-citations walk() ENOENT red evidence (FR-003, issue #205) (3)
     × deletion: walk() skips a subdirectory that vanishes after the parent listing instead of throwing ENOENT mid-walk 4ms
     × deletion: the corpus check under the same race equals the no-deletion baseline (SC-001) 2ms

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/scripts/walk-enoent.test.ts > check-rubric-citations walk() ENOENT red evidence (FR-003, issue #205) > deletion: walk() skips a subdirectory that vanishes after the parent listing instead of throwing ENOENT mid-walk
Error: ENOENT: no such file or directory, scandir '/tmp/muster-walk-enoent-o50Ykv/staging'
 ❯ readdirSync tests/scripts/walk-enoent.test.ts:49:22
     47|     ...fs,
     48|     readdirSync: (target: string, ...rest: unknown[]): unknown => {
     49|       const listed = realReaddirSync(target, ...rest);
       |                      ^
     50|       if (race.armed && target === race.walkRoot) {
     51|         race.armed = false;
 ❯ walk scripts/check-rubric-citations.mjs:75:30
 ❯ Module.walk scripts/check-rubric-citations.mjs:84:21
 ❯ tests/scripts/walk-enoent.test.ts:119:19

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯

 FAIL  tests/scripts/walk-enoent.test.ts > check-rubric-citations walk() ENOENT red evidence (FR-003, issue #205) > deletion: the corpus check under the same race equals the no-deletion baseline (SC-001)
Error: ENOENT: no such file or directory, scandir '/tmp/muster-walk-enoent-2U0fWK/staging'
 ❯ readdirSync tests/scripts/walk-enoent.test.ts:49:22
     47|     ...fs,
     48|     readdirSync: (target: string, ...rest: unknown[]): unknown => {
     49|       const listed = realReaddirSync(target, ...rest);
       |                      ^
     50|       if (race.armed && target === race.walkRoot) {
     51|         race.armed = false;
 ❯ walk scripts/check-rubric-citations.mjs:75:30
 ❯ walk scripts/check-rubric-citations.mjs:84:21
 ❯ resolveCitation scripts/check-rubric-citations.mjs:152:20
 ❯ Module.checkRubricCorpus scripts/check-rubric-citations.mjs:231:26
 ❯ tests/scripts/walk-enoent.test.ts:137:20

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯


 Test Files  1 failed (1)
      Tests  2 failed | 1 passed (3)
   Start at  20:28:15
   Duration  216ms (transform 68%, import 16%, tests 12%, worker 4%)

  ```

  Interpretations recorded:

  - T003's "calling the exported `walk()` / `checkRubricCorpus`" is read as covering both entry points: the deletion tests exercise `walk()` directly and `checkRubricCorpus` (SC-001's "corpus check" surface) — the latter races through `resolveCitation` → `walk()` (`:152` → `:75`; stacks captured above).
  - The red tests assert the post-fix contract (FR-001 vanished-subtree-skipped + SC-001 baseline equivalence), so against the current walker they fail with the raw ENOENT thrown from `walk()`'s `readdirSync` (`:75`, recursion at `:84`) — the tasks.md expected-red signature `ENOENT ... scandir <staged-subdir>` — not a wrapped assertion failure: the failure mode is the race itself, not a red herring.
  - `importOriginal<typeof import("node:fs")>()` kept in the exact `capped-record.test.ts:13` form FR-003/R2-03 pins as the convention.
  - WP02 start ref (tasks.md hand-back 4): the mission commit containing this red test — lane-a base `6ac978a` plus the uncommitted new test in the lane worktree; the orchestrator commits it (orchestrator-only commits).
- 2026-12-10T19:46:29Z – omp – shell_pid=126497 – WP01 red-first ENOENT evidence complete; expected red until WP02 lands the walker tolerance
- 2026-12-10T19:46:31Z – omp – shell_pid=126497 – Started review via action command
- 2026-12-10T20:27:47Z – user – shell_pid=126497 – APPROVE (reviewer wp01-reviewer; orchestrator-recorded): red-first evidence re-verified (red 2 failed|1 passed, pinned ENOENT scandir signature); weakening experiments E1-E4 confirm the plants catch regressions; scope/key confinement clean; all four interpretations sound; no blocking findings.
