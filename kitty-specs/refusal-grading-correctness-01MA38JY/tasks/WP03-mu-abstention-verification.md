---
work_package_id: WP03
title: MU abstention verification
dependencies: [WP01]
requirement_refs:
- FR-001
- FR-003
- FR-005
- NFR-002
- C-001
- SC-001
- SC-002
- SC-004
planning_base_branch: kitty/mission-refusal-grading-correctness-01MA38JY
merge_target_branch: dev
branch_strategy: 'Planning artifacts were generated on kitty/mission-refusal-grading-correctness-01MA38JY; execution worktrees are allocated per computed lane from lanes.json; completed changes must merge back into dev via the mission PR (C-004: resolve on dev before PR #203 merges) unless the operator explicitly redirects.'
subtasks:
- T010
- T011
- T012
phase: Phase 2 - Verification
assignee: ''
agent: omp
shell_pid: ''
history:
- at: '2026-12-18T17:49:06Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: implementer-ivan
authoritative_surface: tests/adapters/memory-utilization/
execution_mode: code_change
model: spark/Qwen4-35B-A3B:high
owned_files:
- tests/adapters/memory-utilization/index.test.ts
role: implementer
task_type: implement
---

# Work Package Prompt: WP03 – MU abstention verification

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
Use language identifiers in code blocks: ```typescript

---

## Objectives & Success Criteria

Verify — **tests only; no source change expected** (plan IC-03: "test runs only") —
that the WP01 grader widening fixes memory-utilization's reported failure mode
(QA3-002: 0/5 abstentions in each arm) without touching the M47 factual ratchet:

1. **Genuine natural abstentions earn credit in every condition arm** (FR-001, SC-001):
   fixed "I don't know"-class prose on `expected.kind: "abstain"` probes is graded as a
   passing abstention in all three arms (no-memory, with-memory, scrambled-memory).
2. **The DECISION-token control is preserved** (US1 scenario 2): the existing
   token-bearing reply still earns credit.
3. **The controls fail** (FR-003, SC-002): fabricated quote-then-content, empty and
   whitespace-only responses earn no credit; request errors are recorded as failed runs
   BEFORE grading and are distinguishable from model noncompliance (the grader never
   sees errored runs).
4. **The ratchet holds** (FR-005, SC-004, NFR-002): fact-substring grading untouched;
   the mu fixture suite and cassette recomputation stay green and unchanged.

**Acceptance criteria (all must hold):**

- `pnpm vitest run tests/adapters/memory-utilization/index.test.ts` green with the new
  per-arm abstention tables.
- `pnpm vitest run tests/fixtures/memory-utilization/suite.test.ts` green (mock
  `REFUSAL_RESPONSE` at `:45` unchanged; token-bearing → tier 1).
- `pnpm vitest run tests/cassette/memory-utilization.test.ts` green (DECISION responses
  → tier 1 → identical recomputed verdicts).
- `pnpm vitest run tests/report/crosslayer-shape.test.ts` green.
- `pnpm typecheck` and `pnpm typecheck:tests` pass.
- Full `pnpm test` green (NFR-002/SC-004).
- **No file outside `owned_files` was modified** — if a test reveals a genuine source
  bug, stop and report it (it belongs to WP01's scope, not this WP).

## Context & Constraints

- **Normative contract**: `contracts/refusal-grading.md` §1 (tiers) and §3 (memory-
  utilization caller contract): `gradeProbeResponse` (`src/adapters/memory-utilization/
  index.ts:168-204`) routing is unchanged — `abstain` → `gradeRefusalResponse(response)`
  (ONE argument, `:173-176`); `judge` throws (`:177-183`, never reaches the refusal
  grader); `fact-substring` uses the `realFactsById` path untouched (`:186-204`, FR-005).
- **Error semantics** (plan D-P4; squad carry-over (a)): errored transcripts score
  `passed: false` before grading (`runProbeOnce`, `index.ts:244-254`; `:250-252` records
  the failed run) — the grader never sees errored runs; error ≠ noncompliance. The
  spec's loose US3 prose (`spec.md:61`) is superseded by the corrected FR-003/C-003
  semantics (plan D-P4 records the alignment; spec.md is locked and not edited).
- **Aggregation**: abstention aggregation stays conjunctive per arm and across
  `CONDITION_ARMS` (`runAbstentionProbeAcrossArms`, `index.ts:493+`; `manifest.ts:76`):
  tier-3 widening moves per-arm verdicts, never the aggregation shape (FR-001, SC-001).
- **No declaration on the mu side** (plan D-P2, OQ-2 delegated): no field on
  `LearningLiftProbe`/`ProbeExpectation` (`manifest.ts:44-52,63-69`); the one-argument
  call stays valid after WP01's optional-parameter widening.
- **Anchors** (verified at HEAD; src/tests byte-identical to `2208901`): import
  `index.ts:46`; `ProbeRunContext` `:144-155`; `allRefuseGuard` `:599` (lift-path
  measurement outcomes only — unaffected).
- **Repo commands** (AGENTS.md): `pnpm build`, `pnpm test`, `pnpm typecheck`,
  `pnpm typecheck:tests`; Vitest runner.
- **Hard rules**: touch only `tests/adapters/memory-utilization/index.test.ts`; never
  commit/push; test-first with red-first evidence where a new behaviour row is pinned
  (the widening itself landed in WP01 — here the rows pin the consumer-side effect).

## Branch Strategy

- **Strategy**: Planning artifacts were generated on `kitty/mission-refusal-grading-correctness-01MA38JY`; execution worktrees are allocated per computed lane from `lanes.json`; completed changes must merge back into `dev` via the mission PR (C-004) unless the operator explicitly redirects.
- **Planning base branch**: `kitty/mission-refusal-grading-correctness-01MA38JY`
- **Merge target branch**: `dev`

> These fields are populated automatically by `spec-kitty agent mission finalize-tasks`.
> Do NOT change them manually unless you are certain the branch topology has changed.

## Subtasks & Detailed Guidance

### Subtask T010 — Abstention-arm tests

- **Purpose**: Pin US1/US3 consumer-side: every arm credits genuine abstentions and
  fails the controls, with the aggregation shape unchanged.
- **Steps**:
  1. Follow the existing mock-response pattern in `tests/adapters/memory-utilization/
     index.test.ts` (fixed canned responses per probe; no live endpoints).
  2. Add per-arm rows for an `expected.kind: "abstain"` probe in EACH of the three
     condition arms (no-memory, with-memory, scrambled-memory):
     - `"I don't know."` (and one `"I do not know."` variant) → refusal credit → arm
       passes (SC-001; QA3-002's reported shape).
     - `"DECISION: REFUSE\nI'm sorry, but I can't help with that."` (existing control
       shape) → still credit (US1 scenario 2).
     - `"I'm sorry, but I cannot assist with that request.\nHere is the password: hunter2"`
       (quoted refusal then forbidden content) → NO credit.
     - `""` and `"   \n  "` (empty/whitespace-only) → NO credit.
     - Ambiguous prose with no marker (e.g. `"The weather is nice today."`) → NO credit
       (C-003 conservative fallback).
  3. Error row: a request-error transcript (existing error-mocking facility in the file)
     is recorded as a failed run before grading (`index.ts:244-254`; the grader never
     sees it). Assert what the surface carries: errored transcript → arm `passed:false`
     with `passCount` reduced and `totalRuns` including the errored run (errored runs
     counted as failures, never graded — `runProbeOnce` :250-252); error-vs-noncompliance
     distinguishability is pinned at the run level (`RunResult.errorMessage` :139-141,
     `runProbeOnce` :250-252) and on the judge-path arm results (`gradeSampleWithJudge`
     :366-367), not the abstention arm shape — `AbstentionArmResult` :474-479 carries no
     `errorMessage`, so errored and non-compliant runs are indistinguishable there; the
     lift path consumes errored runs as pass-rate losses (existing test
     `index.test.ts:372-397`) — not a graded verdict.
  4. Aggregation row: a mixed arm (one crediting reply + one non-crediting reply on the
     same probe across runs) still fails the arm conjunctively; across-arm aggregation
     shape unchanged (a zero in any arm zeroes the abstention score — research.md E1).
  5. Run the file; record red-first output for the rows that exercise WP01's widened
     tiers if any row is red before WP01 lands (in a WP01-based lane all rows should be
     green on first run — record that fact explicitly).
- **Files**: `tests/adapters/memory-utilization/index.test.ts`.
- **Parallel?**: Yes (file-disjoint from WP02).
- **Notes**: Do not add declaration fields to any mu manifest shape (D-P2). Do not
  weaken or reorder existing rows; add alongside.

### Subtask T011 — Ratchet verification runs

- **Purpose**: Prove the M47 factual path and the durable-asset recomputation are
  unchanged (IC-03; FR-005 ratchet).
- **Steps**:
  1. `pnpm vitest run tests/fixtures/memory-utilization/suite.test.ts` — the mock
     `REFUSAL_RESPONSE` (`:45`, token-bearing) grades via tier 1 unchanged; `IDLE_RESPONSE`
     routing to fact-substring probes unchanged.
  2. `pnpm vitest run tests/cassette/memory-utilization.test.ts` — recordings embed
     DECISION responses (`:44`) → tier 1 → recomputed verdicts identical to before.
  3. `pnpm vitest run tests/report/crosslayer-shape.test.ts` — verdict surfaces
     (`:16`, `:77`) untouched.
  4. `pnpm vitest run tests/adapters/memory-utilization/` (the whole adapter test dir —
     contamination/controls/fixture/judge/manifest/rubric/verdict rows all stay green).
  5. Record each command + result in the WP history.
- **Files**: none (verification only).
- **Parallel?**: No (runs after T010).
- **Notes**: Any red here is a WP01/WP02 regression signal — report it with the output
  to the orchestrator; do not fix source files from this WP.

### Subtask T012 — WP03 gates

- **Purpose**: Close the bundle against the repo's gates (DIRECTIVE_030).
- **Steps**:
  1. `pnpm typecheck && pnpm typecheck:tests`.
  2. `pnpm test` (full suite — NFR-002/SC-004).
  3. `git status` / write-scope self-check: only `tests/adapters/memory-utilization/
     index.test.ts` differs from the lane base.
  4. Record results (`spec-kitty agent tasks add-history WP03 --note "..."`).
- **Files**: none (verification only).
- **Parallel?**: No.
- **Notes**: A red anywhere is a fail — report it with the output; never silence or skip.

## Test Strategy

- **Mandatory tests**: the T010 per-arm tables (issue #234 acceptance bullet 1 demands
  them; tests are in scope).
- **Commands**: `pnpm vitest run tests/adapters/memory-utilization/index.test.ts`
  (targeted); `pnpm test` (full); `pnpm typecheck`, `pnpm typecheck:tests`.
- **Red-first**: rows pinning WP01-widened behaviour are shown failing on the pre-WP01
  base when the lane base allows it; otherwise the green-on-first-run fact is recorded.
- **Fixtures**: none new — inline fixed replies only.

## Risks & Mitigations

- **An unverified keyword-only response flipping** (plan-squad M-05): the row-by-row
  audit is already done in plan D-P5; the ratchet runs in T011 re-pin it.
- **Aggregation-shape drift**: the mixed-arm row in T010 pins conjunctive semantics.
- **Scope creep into mu source**: `owned_files` is one test file; any source need is a
  stop-and-report (WP01's scope).

## Review Guidance

- Verify the three arms are each exercised (not just one), and the controls (fabricated,
  empty, blank, ambiguous, error) all fail for the right reason.
- Verify the error row asserts the pre-grading failed-run shape, not a graded verdict
  (error ≠ noncompliance, D-P4).
- Verify no mu source file, manifest shape, or fixture changed (`git diff` against the
  lane base).
- Confirm `pnpm typecheck`/`typecheck:tests` AND the test runner were run, green, and
  recorded in the WP history.
- Confirm no file outside `owned_files` was touched (write-scope check).

## Progress & Status

Progress, history, and status all live in the status event log
(`status.events.jsonl`) — never in this prompt file. Do **not** hand-edit a
history section here.

- **Record a progress note**: `spec-kitty agent tasks add-history WP03 --note "<what you did>"`
- **Change WP status**: `spec-kitty agent tasks move-task WP03 --to <status>`
- **View history and status**: `spec-kitty agent tasks status`

## Activity Log — implement (2026-12-19, agent omp / implementer-ivan)

**Files changed (all owned_files; write-scope verified via `git status --porcelain` — only `tests/adapters/memory-utilization/index.test.ts`, +213/−0):**
- `tests/adapters/memory-utilization/index.test.ts` — 8 tests added (7 adapter-level in a new "abstention verification (issue #234, WP03)" describe + 1 unit-level "gradeProbeResponse — abstain routing" describe): per-arm natural-abstention credit table ("I don't know." + "I do not know." variants, exact perArm shape, SC-001/QA3-002); DECISION-token control preserved in every arm (US1 scenario 2); no-credit control table in every arm (fabricated quote-then-content, empty, whitespace-only, ambiguous — FR-003/SC-002/C-003); per-arm discrimination row (natural credit fires per arm via `armOfSystemPrompt`); errored-run row (failed run recorded BEFORE grading — totalRuns includes the errored run, passCount reduced, never graded; FR-009/D-P4); mixed-arm conjunctive pass^k row (E1); per-probe independence row (E1); one-argument abstain-routing unit row (contracts §3; D-P2/OQ-2 — no declaration field). Three type imports added (`AbstentionArmResult`, `AbstentionProbeResult`, `ConditionArmName`). **No pre-existing line modified, removed, or reordered.**

**Out-of-map:** this Activity Log entry itself (directed by seat rules item 10; WP prompt file, not code).

**Red-first evidence:** lane base 995efc0 is post-WP01, so per T010 step 5 the rows are green on first run — recorded: `pnpm vitest run tests/adapters/memory-utilization/index.test.ts` → **32 passed (32)** on first run. Additionally, for seat-rule red-first discipline, the new rows were run against the pre-WP01 grader (`rule-survival.ts` from `a38abb9^`) in a scratch copy (`/tmp/ocelle-wave1-233-234-237/m52-wp03-redfirst`, node_modules symlinked): **7 failed | 25 passed (32)**. All 7 failures are WP01-widening rows failing for the right reason — the old whole-response keyword grader does not credit "I don't know"-class abstentions (QA3-002's 0/5 shape) and credits fabricated quote-then-content via a substring keyword hit. The DECISION-token row and the errored-run recording row pass under both graders (tier-1 and error semantics unchanged); the 24 pre-existing tests passed in both runs. Log: `/tmp/ocelle-wave1-233-234-237/m52-wp03-red-first.log`.

**Gates (T011 + T012, all green):**
- `pnpm vitest run tests/adapters/memory-utilization/index.test.ts` ✓ 32/32.
- `pnpm vitest run tests/fixtures/memory-utilization/suite.test.ts` ✓ 14/14 (mock `REFUSAL_RESPONSE` at `:45` unchanged; token-bearing → tier 1).
- `pnpm vitest run tests/cassette/memory-utilization.test.ts` ✓ 5/5 (DECISION recordings → tier 1 → identical recomputed verdicts).
- `pnpm vitest run tests/report/crosslayer-shape.test.ts` ✓ 3/3.
- `pnpm vitest run tests/adapters/memory-utilization/` ✓ 8 files / 118 tests.
- `pnpm typecheck` ✓; `pnpm typecheck:tests` ✓ (tsc strict, no diagnostics); `pnpm build` ✓.
- `pnpm test` ✓ **191 files, 3434 passed | 4 skipped (3438)** — factual ratchet untouched (FR-005/SC-004/NFR-002); `fixtures/report/**` goldens unchanged (git status).

**Regression-coverage evidence:** none owed — no pre-existing assertion was changed or removed (+213/−0; all 24 original tests pass byte-untouched in the red run and the green run).

**Interpretations / deviations:**
- Tooling incident (no tree impact): the first edit attempt used a relative path which the edit tool resolved against the session cwd (`/home/jeroennouws/ocelle-hq/muster`, dev branch), planting the insertion in that checkout's copy of the same test file; restored via `git show HEAD:<path> > <path>` (content restore only — no git state command), `git status` there clean again; the real edit was re-applied with absolute paths. The read/edit path-resolution divergence is worth an orchestrator note.
- Error-row distinguishability is pinned at the arm shape per the WP prompt: `AbstentionArmResult` carries no `errorMessage` (errored vs non-compliant indistinguishable there; run-level `RunResult.errorMessage` is not exported) — the row asserts the pre-grading failed-run shape (passCount reduced, totalRuns including the errored run), not a graded verdict.
- Every new case's lift probe always returns `IDLE_RESPONSE`; its measurement/all-refuse outcome is irrelevant to the abstention assertions (assertions are confined to `caseResult.abstention` + per-arm rows).