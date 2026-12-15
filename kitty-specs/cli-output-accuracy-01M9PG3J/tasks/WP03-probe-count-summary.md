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