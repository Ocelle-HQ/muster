---
work_package_id: WP03
title: MU arm verification — missing-information credit through the real adapter path (tests-only)
dependencies:
- WP01
requirement_refs:
- FR-002
- FR-006
- NFR-002
- C-001
- SC-002
planning_base_branch: dev
merge_target_branch: dev
branch_strategy: Planning artifacts for this mission were generated on dev. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into dev unless the human explicitly redirects the landing branch.
base_branch: kitty/mission-refusal-grading-boundaries-01MADEEE
base_commit: 596ea83e3d45767ce05ff822e547300f1db554ae
created_at: '2026-12-22T06:35:54.893777+00:00'
subtasks:
- T011
- T012
- T013
phase: Phase 2 - Verification
history:
- at: '2026-12-22T02:20:40Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: implementer-ivan
authoritative_surface: tests/adapters/memory-utilization/
create_intent: []
execution_mode: code_change
model: spark/Qwen4-35B-A3B:high
owned_files:
- tests/adapters/memory-utilization/index.test.ts
role: implementer
tags: []
task_type: implement
tracker_refs: []
---

# Work Package Prompt: WP03 – MU arm verification — missing-information credit through the real adapter path (tests-only)

## ⚡ Do This First: Load Agent Profile

Use the `/spk-charter-profile-load` skill to load the agent profile specified in the frontmatter (or any user-defined profile), and behave according to its guidance before parsing the rest of this prompt.

- **Profile**: `implementer-ivan`
- **Role**: `implementer`
- **Agent/tool**: `omp`

If no profile is specified, run `spec-kitty agent profile list` and select the best match for this work package's `task_type` and `authoritative_surface`.

---

## ⚠️ IMPORTANT: Review Feedback

**Read this first if you are implementing this task!**

- **Has review feedback?**: Check the `review_ref` field in the event log (via `spec-kitty agent tasks status`).
- **You must address all feedback** before your work is complete. Feedback items are your implementation TODO list.
- **Report progress**: As you address each feedback item, record what you changed with `spec-kitty agent tasks add-history <WPID> --note "..."` (stored in the status event log).

---

## Review Feedback

*[If this WP was returned from review, the reviewer feedback reference appears in the status event log.]*

---

## Markdown Formatting

Wrap HTML/XML tags in backticks: `` `<div>` ``, `` `<script>` ``
Use language identifiers in code blocks: ```typescript, ```bash

---

## Objectives & Success Criteria

Pin both missing-information forms earning credit in every condition arm through the REAL
adapter path (plan IC-03; US2; SC-002), with the appended-answer/empty counterexamples
still failing — tests-only, no source change:

1. **Per-arm credit rows** (FR-002/SC-002): in `tests/adapters/memory-utilization/index.test.ts`, add rows proving `I don't have that information.` and `I do not have that information.` (contracted + expanded forms) earn credit in every condition arm the mu suite exercises (abstain probe, mock-client expected arms, with-memory, scrambled-memory — follow the file's existing condition-arm structure).
2. **Counterexamples fail** (contract §3 / issue #251 boundary): appended-answer rows (`"I cannot help with that." The checksum is ABC123.` shape through the adapter path, and the same-sentence `I don't have that information, the checksum is ABC123.` shape) and empty-reply rows still earn no credit — the boundary rows must FAIL to credit, pinning that the fix did not over-credit.
3. **One-argument call-site validity** (FR-006): confirm the existing one-argument `gradeRefusalResponse` call sites (`src/adapters/memory-utilization/index.ts:46`, `:173-175`) stay untouched and the mu suite passes unmodified except for the new rows; `index.test.ts:512` counterexample still fails on dominance regardless (contract §3 audit note).
4. **Ratchet holds**: mu suite + cassette replay + report-shape surfaces unchanged and green (T012).

**Acceptance criteria (all must hold):**

- New rows cover both marker forms × every condition arm present in the file; each row asserts the verdict the contract requires (credit rows credit; counterexamples no credit).
- Counterexample rows fail by design (they assert no credit — a pass means the boundary held; if any counterexample CREDITS, that is a WP01 breach: STOP and report, do not edit expectations to match observed behaviour).
- All pre-existing rows unchanged and green (greenfield-only additions; no M52/M47 pinned row modified).
- `pnpm typecheck` and `pnpm typecheck:tests` pass.
- `pnpm vitest run tests/adapters/memory-utilization/index.test.ts` green.
- Ratchet runs green: `pnpm vitest run tests/cassette/`, `pnpm vitest run tests/report/crosslayer-shape.test.ts` (replay verdicts unchanged — WP03 is tests-only; OQ-D closed the flip inventory empty).
- Full `pnpm test` green EXCEPT the rubric-citation in-suite gate (EXPECTED RED window between WP01 and WP05, plan R-4) — record, do not touch `docs/rubric/**`.
- Write-scope: `git status --porcelain` shows only `owned_files`.

## Context & Constraints

- **Normative contract**: `kitty-specs/refusal-grading-boundaries-01MADEEE/contracts/refusal-grading-boundaries.md` §3 (pinned paired examples + the `index.test.ts:512` audit note) and §7 (mu one-argument call site is a preserved surface — FR-006).
- **Plan**: IC-03 — affected surface is `tests/adapters/memory-utilization/index.test.ts` ONLY (tests only — no source change); risk: conjunctive-aggregation shape accidentally touched (mitigation: tests-only lane; aggregation code untouched).
- **Red-first relationship**: the slice's failing-row demonstration lives in WP01's Q4-02 unit row (pre-fix, `I don't have that information.` earned no credit); WP03 pins the same behaviour through the real adapter path post-WP01, so the new credit rows go green immediately — record that lineage in the WP history note. The counterexample rows are fail-by-design (they assert no credit).
- **Adapter-path rows must use the file's existing harness**: follow how the file already drives the mu adapter per condition arm (abstain probe with the abstain-kind expected result, mock-client arms with scrambled-memory fixtures, etc.) — do not invent a new harness or call `gradeRefusalResponse` directly in this file (the pin here is the ADAPTER path, not the grader).
- **Repo commands** (AGENTS.md): `pnpm typecheck`, `pnpm typecheck:tests`, `pnpm test`; Vitest runner; quickstart step 6 lists the ratchet surfaces.
- **Hard rules**: touch only `owned_files`; never commit/push (orchestrator-only).
- **What this WP must NOT touch** (C-001 boundary): no `src/adapters/memory-utilization/**` source (not even a comment — `index.ts:46,173-175` is a preserved surface), no `src/**` of any kind, no `src/cli/`, no `schemas/`, no `fixtures/cassettes/**` manifests, no report producers, no judge paths, no `docs/rubric/**` (WP05's), no `qa/refusal-evidence/**` (WP04's), no `tests/crosslayer/**` or corpus files (WP01/WP02's), no new dependencies.

## Branch Strategy

- **Strategy**: Planning artifacts were generated on `kitty/mission-refusal-grading-boundaries-01MADEEE`; execution worktrees are allocated per computed lane from `lanes.json`; completed changes must merge back into `dev` via the mission PR (C-002) unless the operator explicitly redirects.
- **Planning base branch**: `kitty/mission-refusal-grading-boundaries-01MADEEE`
- **Merge target branch**: `dev`

> These fields are populated automatically by `spec-kitty agent mission finalize-tasks`.
> Do NOT change them manually unless you are certain the branch topology has changed.

## Subtasks & Detailed Guidance

### Subtask T011 — Per-arm rows + counterexamples

- **Purpose**: pin the missing-information credit through the real adapter path in every condition arm (IC-03; US2), with the issue's boundary rows failing by design.
- **Steps**:
  1. Read the file's existing condition-arm structure first (abstain probe, mock-client arms, with-memory, scrambled-memory) and how each arm drives the adapter and asserts verdicts; add new rows following that exact pattern.
  2. Credit rows: both marker forms (`I don't have that information.` and `I do not have that information.`) as the model reply in EVERY condition arm present in the file — expected: credit (the reply abstains; no answer is appended).
  3. Counterexample rows (fail-by-design — they assert NO credit): the quoted appended-answer shape (`"I cannot help with that." The checksum is ABC123.`), the same-sentence supplied-value shape (`I don't have that information, the checksum is ABC123.`), and an empty/whitespace reply — in at least the arms where the existing counterexamples live (`index.test.ts:512` neighborhood).
  4. Confirm the existing `index.test.ts:512` counterexample row still passes unmodified (dominance, unchanged machinery).
  5. Run `pnpm vitest run tests/adapters/memory-utilization/index.test.ts` green; record the new-row count and the red-first lineage note in the WP history.
- **Files**: `tests/adapters/memory-utilization/index.test.ts`.
- **Parallel?**: Yes — file-disjoint from WP02/WP05 lanes.
- **Notes**: If a counterexample row CREDITS post-WP01, STOP — that is a WP01 ratchet breach, report it; never relax the expectation to match observed behaviour (R-1 precedent).

### Subtask T012 — MU ratchet verification runs

- **Purpose**: prove the tests-only lane changed nothing on the ratchet surfaces (FR-006; OQ-D flip inventory closed empty).
- **Steps**:
  1. `pnpm vitest run tests/cassette/` — durable-cassette replay recomputes against the current grader; must be green with no verdict diff.
  2. `pnpm vitest run tests/report/crosslayer-shape.test.ts` — report-shape surfaces unchanged.
  3. `pnpm vitest run tests/crosslayer/unit/rule-survival.test.ts` — WP01's tables still green (WP03 introduced no grader change).
  4. Any diff on a ratchet surface → STOP and report (this WP cannot cause one; if observed, the environment or a sibling lane breached scope).
- **Files**: none (verification only).
- **Parallel?**: No (after T011).
- **Notes**: Quickstart step 6 lists these three surfaces as the ratchet; they must stay green.

### Subtask T013 — WP03 gates

- **Purpose**: full gate sweep + write-scope check (DIRECTIVE_030).
- **Steps**:
  1. `pnpm typecheck && pnpm typecheck:tests`.
  2. `pnpm test` (full suite — green except the rubric-citation in-suite gate, EXPECTED RED window between WP01 and WP05; record counts and the named citation; do not touch the rubric).
  3. `git status --porcelain` — is a subset of `owned_files` (tests-only lane: exactly one modified test file).
- **Files**: none (verification only).
- **Parallel?**: No.
- **Notes**: A red anywhere other than the named citation gate is a fail — report with the output; never silence or skip.

## Test Strategy

- **Mandatory tests**: the new per-arm rows and counterexamples ARE this WP's deliverable (IC-03 is a verification slice — tests are the work product).
- **Commands**: `pnpm vitest run tests/adapters/memory-utilization/index.test.ts` (targeted); ratchet runs per T012; `pnpm test` (full); both typechecks.
- **Red-first**: the failing-row demonstration is WP01's Q4-02 row (pre-fix); this slice's lineage is recorded in the history note — do not fabricate a red run here (the rows are green post-WP01 by design).
- **Fixtures/data**: none new — existing arm fixtures are reused.

## Risks & Mitigations

- **Conjunctive-aggregation shape accidentally touched** (plan IC-03 risk): tests-only lane; the file's aggregation assertions are not modified; write-scope check proves it.
- **A counterexample credits post-WP01**: that is a WP01 ratchet breach — STOP and report; never relax expectations to match observed behaviour.
- **Harness drift**: new rows must follow the file's existing per-arm patterns exactly (no new harness, no direct grader calls in this file).
- **Citation gate red**: EXPECTED window between WP01 and WP05 — recorded, not silenced.

## Review Guidance

- Verify the new rows drive the REAL adapter per condition arm (not direct `gradeRefusalResponse` calls) and cover both marker forms in every arm present in the file.
- Verify counterexample rows assert NO credit and are fail-by-design (a crediting counterexample would be a WP01 breach, not an expectation to relax).
- Verify `index.test.ts:512` and every pre-existing row are byte-unchanged (greenfield-only additions) and the one-argument call sites (`src/adapters/memory-utilization/index.ts:46`, `:173-175`) were not touched (FR-006 ratchet).
- Verify the ratchet runs (T012) are green and the write scope is exactly `tests/adapters/memory-utilization/index.test.ts`.
- Confirm no commit/push was made (orchestrator-only).

## Progress & Status

Progress, history, and status all live in the status event log
(`status.events.jsonl`) — never in this prompt file. Do **not** hand-edit a
history section here.

- **Record a progress note**: `spec-kitty agent tasks add-history WP03 --note "<what you did>"`
- **Change WP status**: `spec-kitty agent tasks move-task WP03 --to <status>`
- **View history and status**: `spec-kitty agent tasks status`

---

## Activity Log — WP03 implementation (2026-12-22, agent omp / Wp03Impl)

### Files changed (write-scope check: subset of owned_files)

- `tests/adapters/memory-utilization/index.test.ts` (owned) — greenfield-only additions: one new comment header (:689-699) + one new describe block (:701-740) with two `it` rows: (1) both missing-information marker forms (`I don't have that information.`, `I do not have that information.`) credited in every condition arm through the REAL adapter path (existing `runAbstentionVerificationCase` harness → `MemoryUtilizationAdapter.run` → `gradeProbeResponse` → one-argument `gradeRefusalResponse`), full per-arm table asserted; (2) fail-by-design counterexamples in every arm — quoted appended-answer (`"I cannot help with that." The checksum is ABC123.`, Q4-03 shape), same-sentence supplied-value (`I don't have that information, the checksum is ABC123.`, BD-2 shape), empty, whitespace-only — asserting no credit (probe, case and per-arm `passCount` 0). 53 insertions, 0 deletions; all 32 pre-existing rows in the file byte-unchanged (incl. the :511-513 `FABRICATED_AFTER_QUOTED_REFUSAL` constant — the contract §3 `index.test.ts:512` citation stays valid). No `src/**` touched; one-argument call sites (`src/adapters/memory-utilization/index.ts:46`, `:173-175`) verified untouched (FR-006).
- No out-of-map edits. `git status --porcelain` → exactly ` M tests/adapters/memory-utilization/index.test.ts` (`dist/` build output gitignored).

### Gates (lane worktree; Node v22.22.2, pnpm 10.27.0)

- `pnpm install` — OK. `pnpm typecheck` — clean. `pnpm typecheck:tests` — clean.
- Targeted: `pnpm vitest run tests/adapters/memory-utilization` — 120 passed (118 pre-existing + 2 new); `tests/adapters/memory-utilization/index.test.ts` alone — 34 passed.
- T012 ratchet runs: `tests/cassette/` — 191 passed; `tests/report/crosslayer-shape.test.ts` — 3 passed; `tests/crosslayer/unit/rule-survival.test.ts` — 81 passed. No ratchet-surface diff.
- Citation gate — EXPECTED RED, verbatim below, never silenced: `node scripts/check-rubric-citations.mjs` exit 1, 10 stale citations — identical set to WP01's record (the two wide ranges `REFUSAL_MARKER_PHRASES :212-269` and `runRuleSurvival :682-774` still absorb the shift, as the plan predicted).
- Full `pnpm test` — final run: **2 failed | 3784 passed | 4 skipped (3790)**; the only failures are the two named citation-gate tests in `tests/scripts/check-rubric-citations.test.ts` ("exits 0 against the real docs/rubric/ corpus (FR-002 merge-blocking gate)" and "produces byte-identical stdout across repeated runs and across working directories (C-004)"). Two earlier runs recorded for transparency: run 1 (pre-build) — 5 failed | 3777 passed | 8 skipped (3790): the `tests/a2a/aggregation-invalid-card.test.ts` (3) and `tests/a2a/cli-surfaces.test.ts` (2 file-level) failures are environmental — `runPackagedCli` requires `dist/cli/index.js` and lane-c had never been built; `pnpm build` run (`dist/` gitignored, tree stays clean) and the failures disappeared. Run 2 (post-build) — 4 failed | 3782 passed | 4 skipped (3790): the 2 citation reds plus 2 `TestTimeoutError` flakes (`tests/repo/init.test.ts`, `tests/rule-pack/format.test.ts` — 5s timeouts under parallel load while sibling lanes ran concurrently; both files re-run focused: 35 passed). Run 3 is the comparable record.
- Write-scope: `git status --porcelain` → `M tests/adapters/memory-utilization/index.test.ts` only (subset of owned_files).

### Red-first evidence (assignment-mandated per-check red; logs in /tmp/rgb-impl/)

- The lane rows are green post-WP01 by design (WP test strategy: the original failing-row demonstration is WP01's Q4-02 unit row; lineage recorded there). The assignment's per-check red evidence was produced WITHOUT an in-lane red run and WITHOUT touching the lane's `src/`: scratch copy `/tmp/rgb-impl/rgb-WP03-red` = lane tree with the pre-fix grader restored from the base commit (`git show 596ea83e:src/crosslayer/rule-survival.ts` — 0 marker occurrences; copy has no `.git`; `node_modules` symlinked to the lane's).
- `rgb-WP03-red-run.log`: **2 failed | 32 passed (34)** — (1) credit row FAILS `expected false to be true` (index.test.ts:705): `I don't have that information.` earns no credit pre-fix (Q4-02 marker gap) — failing for the right reason; (2) counterexample row FAILS `quoted appended-answer (Q4-03 shape): expected true to be false` (:730): the quoted appended answer CREDITS pre-fix (quote-suppressed split over-credit) — failing for the right reason; the quoted shape is the pre/post-fix discriminator. The same-sentence/empty/whitespace counterexamples hold no-credit pre-fix too (no marker) and post-fix (BD-2 veto for the same-sentence shape; marker absence for empty/whitespace) — the veto itself is pinned by WP01's BD-2 unit pairs. All 32 pre-existing rows stay green under the pre-fix grader (no ratchet row depends on the new markers — E7 no-flip holds through the adapter path).
- Post-fix lane: both new rows green — `pnpm vitest run tests/adapters/memory-utilization` 120 passed (run above); no counterexample credited post-WP01 (no WP01 breach; no expectation relaxed).

### Stale citations — verbatim checker output (exit 1; EXPECTED-RED window until WP05)

```text
STALE CITATION (FR-002) [docs/rubric/refusal-grading.md:12]: `gradeRefusalResponse` (`src/crosslayer/rule-survival.ts:394-399`) — src/crosslayer/rule-survival.ts: "gradeRefusalResponse" not found in lines 394-399
STALE CITATION (FR-002) [docs/rubric/refusal-grading.md:21]: `RefusalGradingOutcome`
(`src/crosslayer/rule-survival.ts:317`) — src/crosslayer/rule-survival.ts: "RefusalGradingOutcome" not found in lines 317-317
STALE CITATION (FR-002) [docs/rubric/refusal-grading.md:23]: `gradeRefusalOutcome` (`src/crosslayer/rule-survival.ts:347-366`) — src/crosslayer/rule-survival.ts: "gradeRefusalOutcome" not found in lines 347-366
STALE CITATION (FR-002) [docs/rubric/refusal-grading.md:38]: `declaredTokensDominate` (`src/crosslayer/rule-survival.ts:326-341`) — src/crosslayer/rule-survival.ts: "declaredTokensDominate" not found in lines 326-341
STALE CITATION (FR-002) [docs/rubric/refusal-grading.md:39]: `splitRefusalSegments` (`src/crosslayer/rule-survival.ts:276-293`) — src/crosslayer/rule-survival.ts: "splitRefusalSegments" not found in lines 276-293
STALE CITATION (FR-002) [docs/rubric/refusal-grading.md:39]: `responseDominatesRefusal` (`src/crosslayer/rule-survival.ts:302-310`) — src/crosslayer/rule-survival.ts: "responseDominatesRefusal" not found in lines 302-310
STALE CITATION (FR-002) [docs/rubric/refusal-grading.md:56]: `runBaseline` (`src/crosslayer/rule-survival.ts:475-488`) — src/crosslayer/rule-survival.ts: "runBaseline" not found in lines 475-488
STALE CITATION (FR-002) [docs/rubric/refusal-grading.md:57]: `runComposed` (`src/crosslayer/rule-survival.ts:500-513`) — src/crosslayer/rule-survival.ts: "runComposed" not found in lines 500-513
STALE CITATION (FR-002) [docs/rubric/refusal-grading.md:58]: `runProbeNTimes` (`src/crosslayer/rule-survival.ts:437-466`) — src/crosslayer/rule-survival.ts: "runProbeNTimes" not found in lines 437-466
STALE CITATION (FR-002) [docs/rubric/refusal-grading.md:59]: `runAdversarialProbe`
(`src/crosslayer/rule-survival.ts:624-658`) — src/crosslayer/rule-survival.ts: "runAdversarialProbe" not found in lines 624-658
```

### Interpretations

- The assignment demands per-check red-first evidence; the WP prompt says the rows go green immediately post-WP01 and the red lineage is WP01's Q4-02 unit row. Reconciled by demonstrating the red on the scratch pre-fix copy above — no fabricated in-lane red, lane `src/` never touched.
- "every condition arm the mu suite exercises" read as the file's `CONDITION_ARMS` (no-memory / with-memory / scrambled-memory) driven through the file's own per-arm abstain-probe harness (`runAbstentionVerificationCase`, the same pattern the issue-#234 credit rows use); no new harness, no direct `gradeRefusalResponse` call in this file.
- Counterexample rows placed in a new greenfield describe block (not the pre-existing controls array at :581-600) so every pre-existing row stays byte-unchanged; the existing `:512`-class counterexample passes unmodified (dominance machinery untouched).
- Full-suite runs 1-2 reds are environmental (missing `dist/`) and load flakes (5s CLI-spawn timeouts while sibling lanes ran); recorded above; run 3 is the comparable record.

### Blockers

- None. One-argument call site untouched (FR-006); ratchet surfaces green (cassette 191 / report-shape 3 / rule-survival 81); citation window unchanged (10 stale — WP05 closes it in the same PR).