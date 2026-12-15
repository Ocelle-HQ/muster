---
work_package_id: WP01
title: cts manifest read/parse error — typed core error + CLI wrap (IC-01)
dependencies: []
requirement_refs:
- FR-001
- SC-001
planning_base_branch: feat/cli-output-accuracy
merge_target_branch: feat/cli-output-accuracy
branch_strategy: Planning artifacts for this mission were generated on feat/cli-output-accuracy. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/cli-output-accuracy unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
- T004
- T005
phase: Phase 1 - Implementation
history: []
agent_profile: node-norris
authoritative_surface: src/core/cts/manifest.ts
create_intent:
- tests/cts/manifest-read-errors.test.ts
execution_mode: code_change
model: task:low
owned_files:
- src/core/cts/manifest.ts
- src/cli/index.ts
- tests/unit/cli.test.ts
- tests/report/binding-static-sources.test.ts
- tests/cts/manifest-read-errors.test.ts
tags: []
tracker_refs:
- '#210'
---

# Work Package WP01 — cts manifest read/parse error (IC-01)

## Goal

A manifest read/parse failure prints one line in the `<adapter> manifest read/parse error:`
convention instead of an F.1 validation violation; genuine validation violations keep the F.1
wrapper. Exit 2 + empty stdout preserved. DQ-1 mechanism (a) — typed core error + CLI wrap —
confirmed by the P2 orchestrator pre-step.

## Read first

- `kitty-specs/cli-output-accuracy-01M9PG3J/plan.md` — IC-01 (exact strings, anchors, deliberate
  pin set), Phase 0 probes P2.
- `kitty-specs/cli-output-accuracy-01M9PG3J/research.md` — d1 reproduction.

## Hard rules

- Edit **only** `owned_files`. In `src/cli/index.ts` touch ONLY the `doCtsRun` catch region
  `:638-643` — the comment block `:1342-1352`, detail lines `:1427-1446` and the formatter
  regions belong to WP04/WP05.
- Exact lines (bound in IC-01): read failure
  `cts manifest read/parse error: cannot read cts manifest "<path>": <reason>`; parse failure
  `cts manifest read/parse error: manifest is not valid YAML: <reason>` — reason carries the
  typed error's message verbatim (convention precedents `cli/index.ts:1020/:1311/:2291/:2665`).
- The `isManifestError` union pin (`manifest.ts:64-65`) + snapshot (`:66`) and the
  `unit/cli.test.ts:396` substring pin are updated **deliberately** (record each in the report).
- The union has no discriminant (`manifest.ts:63-67,254,259-276`; `:69-71` is the `violation()`
  factory) — do not attempt discriminant-based dispatch.
- No commits, pushes, merges, or GitHub writes.

## Subtasks

- [ ] T001 Red-first: new `tests/cts/manifest-read-errors.test.ts` — `cts run <missing>` prints
      the read-failure line (exit 2, empty stdout); `cts run <malformed yaml>` prints the
      parse-failure line; a genuine F.1 violation still prints the F.1 wrapper. Capture the red
      run (current code reports the read failure as an F.1 violation).
- [ ] T002 `src/core/cts/manifest.ts`: typed `ManifestReadError`/`ManifestParseError` thrown from
      the read catch `:259-264` / parse catch `:267-272` instead of `Violation[]`; genuine
      validation violations unchanged. Also refresh the `loadManifest` doc comment (`:250-253`)
      to state read/parse errors throw and the union covers validation violations only (R2-11).
- [ ] T003 `src/cli/index.ts` `doCtsRun` `:638-643`: catch → `ExecutionError` with the exact
      bound lines; top handler `:3446-3451` keeps exit 2 + empty stdout.
- [ ] T004 Deliberate pin updates: `isManifestError` union pin + snapshot; `unit/cli.test.ts:396`
      substring; `binding-static-sources.test.ts:64-66`.
- [ ] T005 Full gate: `pnpm typecheck && pnpm test` green; the five P2 pin files show only the
      deliberate updates; record the green run.

## Done when

T001–T005 complete in the lane; red-first evidence captured; `owned_files` only; report to the
orchestrator (scope + key checks, commit, independent reviewer).