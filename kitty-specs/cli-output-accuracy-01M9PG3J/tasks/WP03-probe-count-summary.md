---
work_package_id: WP03
title: behavioral probe count in the replay success summary (IC-03)
dependencies: []
requirement_refs:
- FR-003
- SC-003
- NFR-001
planning_base_branch: feat/cli-output-accuracy
merge_target_branch: feat/cli-output-accuracy
branch_strategy: Planning artifacts for this mission were generated on feat/cli-output-accuracy. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/cli-output-accuracy unless the human explicitly redirects the landing branch.
base_branch: kitty/mission-cli-output-accuracy-01M9PG3J
base_commit: 049fd860a1aba3c5297fccc182552bc4b180897b
created_at: '2026-12-15T02:25:39.395836+00:00'
subtasks:
- T009
- T010
- T011
- T012
- T013
phase: Phase 1 - Implementation
history: []
agent_profile: node-norris
authoritative_surface: src/adapters/memory/index.ts
create_intent:
- tests/cassette/memory-behavioral-summary.test.ts
execution_mode: code_change
model: task:high
owned_files:
- src/adapters/memory/index.ts
- tests/cassette/memory-behavioral-summary.test.ts
tags: []
tracker_refs:
- '#210'
---

# Work Package WP03 — behavioral probe count (IC-03)

## Goal

`memory run --behavioral --replay` success summary reports the probe count; static-only output
stays byte-identical. DQ-2 option (a): `all 2 probe(s) passed` when the static count is 0; mixed
manifests bind `all N case(s) passed, all M probe(s) passed`.

## Read first

- `kitty-specs/cli-output-accuracy-01M9PG3J/plan.md` — IC-03 (seams `runBehavioralCases
  :336-346`, `buildSummary :372-384`, counts `:491-493`; pin set).
- `kitty-specs/cli-output-accuracy-01M9PG3J/research.md` — d3 reproduction.

## Hard rules

- Edit **only** `owned_files`. The failure-path summary (`memory/index.ts:381-382`) and the
  static-only branch stay byte-identical.
- `legacy-expected.json:127/:132` pins untouched (the memory matrix row runs without
  `--behavioral` — `legacy-matrix.json:17`).
- Record/replay-equality pin `tests/cassette/memory.test.ts:100` and fixture pins
  `tests/cassette/memory-fixtures.test.ts:24,34-35,40-41,48-51,53-54,62-64` must stay green —
  read them, never edit them.
- No cassette-format change (C-003); sop/crosslayer missing-endpoint conventions untouched (C-004) — neither is in this WP's surface (R2-04).
- No commits, pushes, merges, or GitHub writes.

## Subtasks

- [ ] T009 Red-first: new `tests/cassette/memory-behavioral-summary.test.ts` — behavioral replay
      over the repo's cassette fixture: success line reports the probe count (static count 0 →
      `all 2 probe(s) passed` shape); mixed manifest → `all N case(s) passed, all M probe(s)
      passed`; static-only → byte-identical to today. Capture the red run (current: `all 0
      case(s) passed` while probes ran).
- [ ] T010 `runBehavioralCases :336-346`: extend the return to carry population + per-probe
      results (known at `:343-346`; today only `{ok, interruption?}` returns).
- [ ] T011 `buildSummary :372-384` + counts `:491-493`: success summary branches on the probe
      count per the bound strings; failure path unchanged.
- [ ] T012 Verify the untouched pin set: `memory.test.ts:100` + `memory-fixtures.test.ts` pins
      green; `legacy-expected.json:127/:132` untouched; `tests/integration/memory/memory-suite.test.ts:390-400`
      read-only green (`behavioral: false` failure path byte-identical; R2-12).
- [ ] T013 Full gate: `pnpm typecheck && pnpm test` green; record the d3-style before/after.

## Done when

T009–T013 complete in the lane; red-first evidence captured; `owned_files` only; report to the
orchestrator.

## Activity Log

### 2026-12-15 — WP03 implementation (lane-c, M42ImplWP03)

- **Files changed** (owned only): `src/adapters/memory/index.ts` (modified — `runBehavioralCases` return extended with `probeResults: BehavioralProbeResult[]`, `buildSummary` success branch binds the IC-03 probe-count strings, `run()` counts `probeCount`/`probePassCount`); `tests/cassette/memory-behavioral-summary.test.ts` (created — 5 tests). No out-of-map edits; `git status` shows only these two paths. Corpus untouched (`legacy-expected.json`/`legacy-matrix.json` unmodified).
- **Gates**: `pnpm typecheck` clean (tsc --noEmit, no output); `pnpm test` — 184 test files passed, 3272 passed | 4 skipped (3276), 0 failed.
- **Red-first evidence** (T009): `pnpm vitest run tests/cassette/memory-behavioral-summary.test.ts` before the src edit — 3 failed | 2 passed (5). Failures are the D3 defect for the right reason: pure-probe replay received `memory adapter: all 0 case(s) passed` where `memory adapter: all 2 probe(s) passed` is expected; human mode lacked the probe line; mixed manifest received `memory adapter: all 1 case(s) passed` (probe clause missing). The 2 passes are the byte-identity guards (static-only + behavioral-with-empty-population), green before and after by design. Full log: /tmp/ocelle-implement/m42-wp03-red.log.
- **Regression coverage**: no existing assertion changed or removed — the only test delta is the new file. Pin set verified instead of migrated (T012): baseline run of `tests/cassette/memory.test.ts` + `tests/cassette/memory-fixtures.test.ts` + `tests/integration/memory/memory-suite.test.ts` BEFORE the src edit — 3 files, 59/59 passed; after the edit the same suites plus the new file — 4 files, 64/64 passed. `memory.test.ts:100` record/replay equality stays green because both sides recapture the new summary; failure-path summary (`memory/index.ts` static-failed branch) and `legacy-expected.json:127/:132` pins untouched (corpus memory row runs without `--behavioral`).
- **d3 before/after** (T013): before — `memory run --behavioral --replay` over `fixtures/cassettes/memory` printed `memory: PASS — memory adapter: all 0 case(s) passed` while both probes ran and passed; after — `memory adapter: all 2 probe(s) passed`; mixed manifest — `memory adapter: all 1 case(s) passed, all 2 probe(s) passed`; static-only and empty-population edges — `memory adapter: all 1 case(s) passed`, byte-identical.
- **Interpretation**: the probe clause is gated on `probeCount > 0`, so `behavioral: true` with an empty probe population keeps today's string (the plan binds strings only for static-count-0 and mixed; the 0/0 edge also keeps today's `all 0 case(s) passed`). On `RequestBudgetExceededError` interruption the return carries the completed `probeResults`; the summary is overridden by `interruption.reason` there, so the failure path is unaffected. The local `probes` CutProbe array was renamed `cutProbes` to free the name for the new field.