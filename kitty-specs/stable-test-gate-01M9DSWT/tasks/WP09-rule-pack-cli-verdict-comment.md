---
work_package_id: WP09
title: "rule-pack-cli verdict comment (site 7)"
dependencies: []
requirement_refs:
- FR-002
- NFR-003
- C-003
tracker_refs:
- "#205"
planning_base_branch: feat/stable-test-gate
merge_target_branch: kitty/mission-stable-test-gate-01M9DSWT
branch_strategy: "Planning artifacts for this mission were generated on feat/stable-test-gate. During /spec-kitty.implement this WP branches from a dependency-specific base; its completed changes merge into the mission branch kitty/mission-stable-test-gate-01M9DSWT (lanes.json mission_branch), and spec-kitty's mission merge lands the mission branch into feat/stable-test-gate (the PR branch) unless the human explicitly redirects the landing branch."
subtasks:
- T032
- T033
- T034
phase: "Phase 3 - Staging migration & redesigns"
model: sonnet
execution_mode: code_change
owned_files:
- tests/report/rule-pack-cli.test.ts
authoritative_surface: tests/report/rule-pack-cli.test.ts
agent: "omp"
shell_pid: "126497"
history:
- "Created by the orchestrator (ocelle-design tasks phase) for mission stable-test-gate-01M9DSWT"
---

# WP09 — rule-pack-cli verdict comment (site 7)

## Objective

IC-04 for `tests/report/rule-pack-cli.test.ts`: **comment-only**. Record the OD-002 keep verdict
at the `:22` staging site so no future engineer "migrates" it and reopens OD-002
(plan-squad R2-06). No behaviour change of any kind.

## Site facts (spec site table row 7)

- Staging: `mkdtemp(join(process.cwd(), ".rule-pack-cli-"))` at `:22`; command exercised:
  `check --adapter markdown --rule-pack`.
- **Verdict: keep under cwd (OD-002).** `prepareRulePackCheck` (`src/cli/rule-pack.ts:26-29`)
  requires project-relative input against `io.repo?.root ?? io.cwd`
  (`src/cli/index.ts:523`; `io.cwd` is pinned to `process.cwd()` at `:3417`); `MUSTER_SOUL_ROOT`
  does not move this resolution — it is the trusted-root confinement for soul inputs, not a rule-pack
  seam. `RunCliOptions` (`src/cli/index.ts:207-222`) has no cwd seam.
- Tests 1/2/5 (`:61-69`, `:112-120`, `:203-210`) stage writable custom-byte inputs that no repo
  fixture can replace; test 3 (`:169`) uses a repo fixture and survives regardless.

## Procedure

### T032 — OD-002 keep-verdict comment

Add a comment at the `:22` staging region documenting: project-relative constraint
(`prepareRulePackCheck` → `io.repo?.root ?? io.cwd`), `MUSTER_SOUL_ROOT` does not move it, no
`RunCliOptions` cwd seam exists, and the writable-custom-byte-input reason the fixtures cannot
replace staging. Cite OD-002 and the spec site table.

### T033 — Comment-only diff verified

- `git diff` shows comment lines only — no code change of any kind.
- The file's tests pass unchanged (`pnpm vitest run tests/report/rule-pack-cli.test.ts`).

### T034 — Typecheck

- `pnpm typecheck:tests` green.
- Hand back: diff, run output, typecheck output.

## Constraints

- Own only `tests/report/rule-pack-cli.test.ts`. Comment-only (NFR-003); no `src/` changes; no
  stub introduced (OD-002 — the site does not migrate); no new dependencies; C-004 guard untouched.

## Activity Log

- 2026-12-11T18:58:39Z – omp – shell_pid=126497 – Assigned agent via action command
- 2026-12-11T19:08:15Z – omp (WP09 implementer, lane-i) – T032/T033/T034 complete; comment-only, no hand-back needed (all claims verified)
  - **Files changed**: `tests/report/rule-pack-cli.test.ts` (owned) — 9 comment lines inserted above the
    `:22` staging line (now `:31`); diff is `1 file changed, 9 insertions(+)`, comment lines only.
    No out-of-map files; no `src/` changes; C-004 guard (`tests/scripts/check-rubric-citations.test.ts`)
    byte-untouched (diff touches only the owned file).
  - **Claim verification** (all against lane-i base 03420e0; no claim empirically wrong):
    1. `prepareRulePackCheck` project-relative requirement — verified at src/cli/rule-pack.ts:26-29
       (`relative(projectRoot, input)`; throws "Rule pack check requires a project-relative Markdown file.").
    2. projectRoot resolution `io.repo?.root ?? io.cwd` — verified at exactly src/cli/index.ts:523 (in `doCheck`).
    3. `io.cwd` pinned to `process.cwd()` — verified at exactly src/cli/index.ts:3417.
    4. `RunCliOptions` has no cwd seam — verified: interface spans exactly src/cli/index.ts:207-222 with
       fields repo/out/err/clientFactory/toolsFetcher/skillsTriggerClientFactory only.
    5. `MUSTER_SOUL_ROOT` does not move this resolution — verified: src/cli/soul-input.ts:15 uses it solely
       for `makeSoulInput`'s trusted root; `doCheck`'s projectRoot resolution never consults it.
    6. Test line refs — verified in the current file: test 1 `:61` (writes custom `# Notes\r\n` bytes),
       test 2 `:112` (copies the committed fixture to the staging root as checked source, writes custom
       pack/waivers/baseline), test 3 `:169` (checks the committed fixture directly — survives regardless),
       test 5 `:203` (writes custom `# Workspace\n` + citation-bearing pack). Tests 1/2/5 all stage writable
       inputs under the staging root; the checked input must resolve project-relative to cwd in every case.
  - **Gates** (lane-i, after `pnpm install`):
    - `pnpm vitest run tests/report/rule-pack-cli.test.ts` — run 1: Test Files 1 passed (1), Tests 5 passed (5),
      Duration 1.30s; run 2 (consecutive): Test Files 1 passed (1), Tests 5 passed (5), Duration 555ms.
    - `pnpm typecheck` (tsc --noEmit) — exit 0.
    - `pnpm typecheck:tests` (tsc --noEmit -p tsconfig.tests.json) — exit 0.
  - **Verbatim grep output** — `rg -n "mkdtemp\(join\((mode|process)" tests/report/rule-pack-cli.test.ts`:
    ```
    31:  root = await mkdtemp(join(process.cwd(), ".rule-pack-cli-"));
    ```
    Exactly one match — the site-7 staging line; the comment adds no match (it avoids the literal
    `mkdtemp(join(...` sequence per the site-5 precedent). Cross-check vs site table: site 7 kept under
    cwd per OD-002 ✓. Note: the staging line shifted `:22` → `:31` because the comment sits directly
    above it; the site table's `:22` citation is the original (dev@6ac978a) line number.
  - **Interpretations**: (a) test 2's checked source is a copy of the committed fixture, but the test also
    stages writable custom pack/waivers/baseline bytes under the staging root and the checked input must
    resolve project-relative regardless — the keep-verdict holds; recorded, not a deviation. (b) The
    site-5 precedent comment was read from the lane-h worktree (WP08 commit f2f645c, in_review, not yet
    merged into 03420e0) for style only; no content dependency. (c) Observation: mission tip 03420e0 is
    the lane-f (WP06) merge — WP08 content is not in this base, contrary to the dispatch note; WP09 has no
    dependencies and its file is untouched by other WPs, so this does not affect the change.
  - **Red-first evidence**: N/A — comment-only WP; no new check or fix (the file's tests pass unchanged,
    which is the T033 evidence).
- 2026-12-11T19:10:42Z – omp – shell_pid=126497 – WP09 site-7 OD-002 keep-verdict comment added (comment-only; 6/6 claims verified against source); 5/5 x2; typecheck x2 green; grep 1 match (site-7 line, comment adds none)
- 2026-12-11T19:10:44Z – omp – shell_pid=126497 – Started review via action command
- 2026-12-11T19:18:10Z – user – shell_pid=126497 – Review passed: comment-only diff (9 lines, tests/report/rule-pack-cli.test.ts only) verified against all six OD-002 claims at source (rule-pack.ts:26-29 project-relative throw; index.ts:523 io.repo?.root ?? io.cwd; :3417 cwd pinned; RunCliOptions :207-222 no cwd seam; MUSTER_SOUL_ROOT confined to soul-input.ts:15; test bodies 1/2/5 stage writable inputs). Gates re-run: vitest 5/5 x2, typecheck + typecheck:tests exit 0; grep pattern 1 match (site-7 line :31, comment adds none); C-004 guard byte-untouched; scope/key-confinement/frozen-surface clean. Interpretations (a)(b)(c) all judged sound. --force used because the concurrent WP08 merge (1404669, privacy.test.ts only) tripped the staleness guard; WP09 surface provably unaffected. Non-blocking note: Activity Log test line refs (:61/:112/:169/:203) are base-file numbers, not post-comment current-file numbers (:70/:121/:178/:212); comment itself cites no line refs, no risk.
