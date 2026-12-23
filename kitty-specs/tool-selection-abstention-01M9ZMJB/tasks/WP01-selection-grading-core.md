---
work_package_id: WP01
title: Selection grading core — safe reasons, wire-shape classification, capability evidence + probe
dependencies: []
requirement_refs:
- FR-001
- FR-002
- FR-003
- FR-004
planning_base_branch: feat/tool-selection-abstention
merge_target_branch: feat/tool-selection-abstention
branch_strategy: Planning artifacts for this mission were generated on feat/tool-selection-abstention. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/tool-selection-abstention unless the human explicitly redirects the landing branch.
base_branch: kitty/mission-tool-selection-abstention-01M9ZMJB
base_commit: 9471e6a13a017266a3d882e631e2bddc5d9c945f
created_at: '2026-12-16T20:35:18.808117+00:00'
subtasks:
- T001
- T002
- T003
- T004
- T005
- T006
- T007
history: []
agent_profile: ''
authoritative_surface: src/adapters/tools/
create_intent: []
execution_mode: code_change
model: opus
owned_files:
- src/adapters/tools/selection.ts
- src/cli/request-plan.ts
- tests/tools/unit/selection.test.ts
- tests/integration/request-plan.test.ts
- tests/report/binding-static-sources.test.ts
- tests/report/binding-cli.test.ts
- tests/report/diff-statistics.test.ts
tags: []
tracker_refs: []
---

# WP01 — Selection grading core (FR-001, FR-002, FR-003, FR-004)

## Objective

Fix the QA-006 conflation in one coupled region of `src/adapters/tools/selection.ts` (IC-01 + IC-02 + IC-03): the safe-reason vocabulary settles first, then the BD-005 wire-shape classification (valid-selection / valid-text-only-abstain / malformed-entry / malformed-envelope) with content + finish checks mirroring `src/adapters/skills/compare-outcome.ts:33-40`, then the case-scoped capability state machine with one budget-accounted probe and the stable `tool-calling capability unproven` outcome, plus the `request-plan.ts` allowance. Lands first; disjoint from WP03.

Note: FR-006/FR-007/FR-008/FR-010 in `requirement_refs` are charter ids from `kitty-specs/tools-adapter-01KTYMCB/spec.md:122-126`, kept for requirement-mapping validation; the plan's IC↔FR mapping is authoritative for this mission.

## Red first (Phase 0 probes — record under `research/` before the code edits)

- **P1** (red-first defect proof): write the deterministic tests WITHOUT the fix and run `pnpm vitest run tests/tools/unit/selection.test.ts`. Expect FAILs for the right reasons: (i) valid text-only abstention (no `tool_calls` key, nonblank content) on the abstain axis → today errors `"endpoint does not support tool-calling: tool_calls key absent in response"` (`selection.ts:455`); (ii) `tool_calls:[null]` / `[{function:null}]` / non-string `function.name` / `tool_calls:null` with blank content → today pass silently (E-1, X-01); (iii) `finish_reason:"stop"` on a selection (and `finish_reason:"tool_calls"` on an abstention) → today no finish check exists. **Stop condition**: if the text-only abstention test does NOT error today, the branch moved under the spec's D1 — re-verify against `379397d` before proceeding.
- **P2** (allowance pin mechanics): apply only the `request-plan.ts` bounds change, run `pnpm vitest run tests/integration/request-plan.test.ts`; confirm exactly the `:247` pin fails (`{min:6,max:6}` vs `{min:6,max:8}`) and nothing else. **Stop condition**: any other pin fails → re-open the allowance shape before proceeding.

## Subtasks

- **T001** — Phase 0 probes P1/P2 red-first evidence recorded under `research/` (commands + failure signatures).
- **T002** (IC-01) — `selection.ts:289-309`: adopt the DQ-4 fixed safe-reason table verbatim; delete `BODY_EXCERPT_CHARS` (`:227`) and the excerpt code (`:290-299`) — the ≤300-char provider body excerpt is stripped AT error construction, before `run.error` can reach `--json` stdout verbatim (NFR-002, E-15); drop the "(endpoint may not support tool-calling)" parenthetical.
- **T003** (IC-02) — `selection.ts:185-224`: `extractSelectedToolDetailed` returns the fixed classification (valid-selection / valid-text-only-abstain carrying the key-present flag / malformed-entry / malformed-envelope) with BD-005 validity: `tool_calls` absent/`null`/empty AND nonblank `content`; `finish_reason` enforced only when supplied (`expectedFinish = calls.length > 0 ? "tool_calls" : "stop"`); entry[0]-shape inspection semantics unchanged; later entries not graded (C-005).
- **T004** (IC-03) — `selection.ts:522-564`: case-scoped state machine in the `runSelectionCase` loop: `unknown → (probe) → proven | unproven`; self-evidence rule (E-3) — a *graded* key-present response flips `unknown|unproven → proven`; an errored key-present run does NOT flip (grade-then-flip, never error-then-flip). One probe per scenario execution on the first key-absent run with unknown capability, reusing `callWithTools` with the case's `functionDefs`, same endpoint+model, `tool_choice:"auto"` unchanged (C-002); fixed probe prompt (plan DQ-1 mechanism); probe side-effect invariants: must not fire `onRun` nor extend `runResults`; on probe success the triggering run's disposition is a graded abstain. Probe failure modes: transport/parse failure errors the triggering run with that safe reason and moves state to `unproven` — no re-probe; `RequestBudgetExceededError` is ALWAYS rethrown (the `executeSingleRun` pattern) so `runBudgetedManifest`'s cut semantics (`src/adapters/tools/index.ts:373-396`) survive. No literal fetch token in `selection.ts` (NI-003).
- **T005** (IC-02) — `selection.ts:435-457`: rewire `processCallResult` — key-present grades as today with the finish check now in the parser; key-absent defers to the IC-03 capability gate; delete the `:450-456` error path and the retired `"endpoint does not support tool-calling: tool_calls key absent in response"` string (`:455`).
- **T006** (IC-03) — `request-plan.ts:235-237`: `tools()` row becomes `tool: bounds(runs, runs + scenarioCount)` (min unchanged); update `tests/integration/request-plan.test.ts:237-248` pin `totals.tool` to `{min:6,max:8}` for the two-scenario fixture.
- **T007** — deterministic pins (`tests/tools/unit/selection.test.ts`): both valid shapes, `[null]`, `[{function:null}]`, non-object entry/function, `call.type !== "function"`, non-string `function.name`, blank/missing content (E-13), finish mismatch, malformed envelope, plus probe-path sequenced-mock tests (graded text-only → probe key-present, fetch count 2; unproven path; no-probe self-evidence path with fetch count = runs). `:419-438` passes unchanged (`/tool-calling/i` at `:437` still matches the new stable reason; no fetch pin). The three report test mocks gain nonblank `content` (nonblank-content disposition — request-count pins stay green): `tests/report/binding-static-sources.test.ts:151` (`:161`/`:175` pins stay), `tests/report/binding-cli.test.ts:360` (`:365` status stays 0), `tests/report/diff-statistics.test.ts:44-52` (McNemar statistics block `:73-77` stays; `:78-83` reverse-direction/pValue/missing-model pins collapse — substance survives); discordance pins `:125-130` (single-weak) / `:149-166` (strong) stay (same produce mock at `:44-52`; counts unchanged under the nonblank-content disposition). `tests/integration/request-budget.test.ts` and `tests/cassette/client-tools.test.ts` are re-verify only, unchanged.

## Verification

`pnpm vitest run tests/tools/unit/selection.test.ts tests/integration/request-plan.test.ts tests/report/binding-static-sources.test.ts tests/report/binding-cli.test.ts tests/report/diff-statistics.test.ts tests/integration/request-budget.test.ts tests/cassette/client-tools.test.ts`; scoped red-first runs for P1/P2 above; `pnpm build` (tsc strict) must catch the removed constant.

## Stop conditions

- Any pin failing outside the named deliberate-update sets is a stop, not a re-pin.
- `tests/integration/request-budget.test.ts` (expect:"fail" inverts `src/adapters/tools/index.ts:248-251`) and `tests/cassette/client-tools.test.ts` (:32 cassette round-trip) MUST stay green without edits (C-004).
- Charter invariants untouched: errored run = failed run; control MUST fail (`gradeControl` `selection.ts:368-380`).

## Rules

- Agents never commit, merge, or push; the orchestrator commits after scope + key checks.
- Edits confined to `owned_files` (plus the frontmatter-listed `authoritative_surface` / `create_intent` surfaces).
- No network access in the offline suite.
- Any pin drift outside the named deliberate-update sets is a stop, not a re-pin.

## Activity Log

### 2026-12-16 — WP01 implement (lane-a, agent M48WP01, model opus)

**Files changed (all owned, lane worktree `.worktrees/tool-selection-abstention-01M9ZMJB-lane-a`, branch `kitty/mission-tool-selection-abstention-01M9ZMJB-lane-a`, base `4fa1f8a`; 7 files, +546/−82):**
- `src/adapters/tools/selection.ts` — wire-shape classification (`SelectionShape`, `classifyWireShape`, fixed safe reasons), `BODY_EXCERPT_CHARS` deleted (NFR-002 binding), capability evidence + probe (`CapabilityEvidence`, `PROBE_PROMPT`, `probeToolCallingCapability`, `resolveAbstainGate`), `processCallResult` → gate-first disposition, `executeSingleRun`/`runSelectionCase` threaded case-scoped capability (IC-01/02/03).
- `src/cli/request-plan.ts` — `:237` bounds → `bounds(runs, runs+(c.selectionScenarioPaths?.length ?? 0))` (IC-02 allowance ≤1 per scenario entry).
- `tests/tools/unit/selection.test.ts` — new classification + probe pins (+334 lines); pre-existing `:419-438` test untouched.
- `tests/integration/request-plan.test.ts` — `:247` deliberate pin update → `{min:expected,max:expected+2}`.
- `tests/report/binding-static-sources.test.ts`, `tests/report/binding-cli.test.ts`, `tests/report/diff-statistics.test.ts` — mocks only: abstention payloads given nonblank `content` (malformed-entry shape today); assertions untouched.
- Out-of-map (main checkout, mission artifacts, not code): this Activity Log; `research/phase0-red-first-probes.md` (T001 evidence). No other files touched; `git status` in the lane shows exactly the 7 owned files.

**Gate counts:** WP Verification suite (7 files incl. re-verify-only `request-budget.test.ts` + `client-tools.test.ts`, both unedited, C-004): **7 files, 145 tests passed**. `pnpm build` (tsc strict — would catch a lingering `BODY_EXCERPT_CHARS`) and `pnpm typecheck:tests`: clean. Full offline suite: **190/191 files, 3357 passed | 1 failed | 4 skipped** — the single failure is `static-projections.test.ts:322` (`:292-338` legacy-retention pin), inside WP02's named deliberate-update set (NFR-002 supersedes its retention intent; `:332` re-pin assigned to WP02). No other pin drift.

**Red-first evidence:** `research/phase0-red-first-probes.md` — P1 (pins before fix): 22 failed | 35 passed, signatures per plan (conflation error, silent malformed passes, missing finish check, probe pins); P2 (bounds-only change before pin update): exactly `:247` failed `{min:6,max:8}` ≠ `{min:6,max:6}`. D1 stop condition checked: the text-only abstention test errors today at the spec's `:455` reason string.

**Regression-coverage evidence (changed assertion):** `request-plan.test.ts:247` — original guarantee: `totals.tool` = Σ scenario runs exactly, no allowance (`{min:6,max:6}`); inputs varying: the two-fixture plan; fixed: `plan("tools","run")` CLI, no replay; production code: `tools()` bounds in `request-plan.ts`. Concrete regression that fails the original test: allowance over-count `+1` → `{min:6,max:7}`. Introduced it temporarily: the replacement pin failed at `:247` with `expected {min:6,max:9} to deeply equal {min:6,max:8}`, and an additional pre-existing pin (no-scenario-path manifest case, `{min:0,max:1}` ≠ `{min:0,max:0}`) independently caught the `?? 0` fallback. Restored → 21/21 green. Report-mock changes altered no assertions (fixtures only; original cases preserved, pins green — rule 8).

**Interpretations:** test-side fetch arithmetic corrected mid-flight (2-run no-re-probe cases consume runs+1 fetches: run 1 + probe + run 2; the plan's "fetch count 2" unproven-path pin is the 1-run case — both pinned separately). `rawCalls ?? []` vs the old `!Array.isArray` check is unreachable-over-the-wire equivalent (JSON cannot express undefined). `recordOf` now excludes arrays (compare-outcome parity); both old and new classify array payloads as malformed-envelope. No credentials/provider URLs added; endpoint still from `process.env` only; no network in any run above.