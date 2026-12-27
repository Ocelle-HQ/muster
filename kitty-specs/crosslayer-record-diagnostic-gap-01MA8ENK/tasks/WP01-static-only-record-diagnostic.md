---
work_package_id: WP01
title: Static-only record diagnostic — noteNoRecordedExchanges gate on the --static-only early return + pin + help/behaviour consistency check (FR-001, FR-002, FR-003)
dependencies: []
requirement_refs:
- FR-001
- FR-002
- FR-003
planning_base_branch: dev
merge_target_branch: dev
branch_strategy: Planning artifacts for this mission were generated on dev. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into dev unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
- T004
- T005
history:
- at: '2026-12-20T00:00:00Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: implementer-ivan
authoritative_surface: src/cli/
create_intent: []
execution_mode: code_change
model: sonnet
owned_files:
- src/cli/index.ts
- tests/cassette/crosslayer.test.ts
role: implementer
tags: []
tracker_refs: []
---

# WP01 — Static-only record diagnostic (FR-001, FR-002, FR-003)

## ⚡ Do This First: Load Agent Profile

Use the `/spk-charter-profile-load` skill to load the agent profile specified in the frontmatter (or any user-defined profile), and behave according to its guidance before parsing the rest of this prompt.

- **Profile**: `implementer-ivan`
- **Role**: `implementer`
- **Agent/tool**: `omp`

If no profile is specified, run `spec-kitty agent profile list` and select the best match for this work package's `task_type` and `authoritative_surface`.

## Objective

BD-001 resolved to option (a) (DM `01MA8F37CRFTWSBFHEJRVZDWYX`): extend the diagnostic seam to the static-only early return. When `opts.record === true`, the `--static-only` early-return path in `doCrossLayerRun` must emit the existing `noteNoRecordedExchanges` stderr diagnostic after successful execution, preserving the static verdict and exit code and creating no cassette file (with or without `--force`). Plus a red-first pin test and a test-level help/behaviour consistency check (PD-002) pinning the FULL diagnostic string. One logical change; TDD: red first.

## Context & Constraints (read first)

- `plan.md` IC-01/IC-02/IC-03, PD-001/PD-002/PD-003, Red-first evidence plan; `spec.md` FR-001/FR-002/FR-003, C-001/C-002/C-003, SC-001..SC-004, NFR-001/NFR-002.
- Anchors are REGIONS PLUS QUOTED STRINGS, not line numbers — the issue's own citations already drifted once (spec D1). Re-verify every anchor at implement time on `origin/dev` (`f27e4b7`), then apply the fix.
- Current shape (spec D1, re-verified at plan time): `doCrossLayerRun` returns at the static-only early return (`if (opts.staticOnly === true) { return doCrossLayerStaticOnly(absManifestPath, opts, io, capture, withPolicy); }`) before the behavioral path reaches the seam `if (opts.record === true && !cassette.hasTape()) noteNoRecordedExchanges(io);`. `doCrossLayerStaticOnly` runs `runCrossLayerManifest` with `testClassFilter: "static"` and returns via `emitCrossLayerSummary` — it never constructs a cassette (D6) and never calls `noteNoRecordedExchanges`.
- Diagnostic string (byte-pinned by docs; C-002 — never reword): `muster: --record found no eligible cases; no exchanges were recorded` (`noteNoRecordedExchanges`, `src/cli/index.ts`, gated idiom `opts.record === true`, never `--replay`).
- PD-001 typing: widen `doCrossLayerStaticOnly`'s `opts` parameter to `GlobalOpts & Pick<MemoryCassetteOptions, "record">`; the caller already passes an intersection that satisfies it (no call-site change); `validateMemoryCassette` stays where it runs (on `doCrossLayerRun`'s full opts before dispatch) — flag discipline intact; NO `hasTape()` condition (D6: no cassette exists on this path).
- Gate placement (spec squad ruling 3): AFTER successful execution, mirroring the behavioral seam (which sits inside the `try` after the run resolves); the error path (`ExecutionError` throw inside `doCrossLayerStaticOnly`, exit 2) emits NO diagnostic.
- Read-only surfaces (pinned by the consistency check, never edited; C-002): `--record` help sentence `src/cli/memory-cassette.ts` (registered for memory/memory-utilization/crosslayer/sop), `forceDiscipline` `src/cli/cassette-publication.ts`, the help-edit pin `tests/unit/cli.test.ts` (runs `--help` and `toContain`s the pinned description), the diagnostic string itself, and `docs/sop-crosslayer-cassettes.md`.
- Surviving pins (must pass untouched; SC-002): `tests/cassette/crosslayer.test.ts` `--static-only` == `--static-only --replay` equality pin and the behavioral-path no-eligible substring pin (`toContain("no eligible cases")`); legacy byte-golden corpus `tests/report/fixtures/legacy-expected.json` via `tests/report/legacy-compatibility.test.ts` (rows `crosslayer-static`/`-fallback`/`-alias`/`-both`; no row passes `--record`, gate dormant).
- Out of scope: no recording-policy/cassette-format change (C-001); no `docs/rubric/recorded-gaps.md` edit (PD-003 record-only disposition); no CHANGELOG entry (plan Risk 4 — the existing `## Unreleased` #228 entry already publishes the promise); `--static-only --replay` handling unchanged (C-003).

## Subtasks

### T001 — Red phase: pre-fix capture + failing pin

- **Purpose**: red-first evidence per NFR-002/SC-002 before any fix.
- **Steps**: build a static-only manifest fixture in the temp root (follow the suite's existing `cli()` in-process harness in `tests/cassette/crosslayer.test.ts`); run `crosslayer run <manifest> --static-only --cassette <dir> --record`; capture today's output: summary on stdout, exit 0, stderr EMPTY (D1). Write the pin test (T003) and record its red signature: `expected '' to contain 'muster: --record found no eligible cases; no exchanges were recorded'`.
- **Files**: `tests/cassette/crosslayer.test.ts`
- **Validation**: the new assertion fails for the right reason (silent stderr where the help promises a diagnostic); any other failure mode is a stop.

### T002 — Implement the gate (IC-01)

- **Purpose**: FR-001/SC-001 — the resolved behaviour.
- **Steps**: in `src/cli/index.ts`: widen `doCrossLayerStaticOnly`'s `opts` parameter to `GlobalOpts & Pick<MemoryCassetteOptions, "record">` (PD-001); insert `if (opts.record === true) noteNoRecordedExchanges(io);` after the try/catch (successful execution only) and before `return emitCrossLayerSummary(summary, opts, io);`. No `hasTape()` clause; `emitCrossLayerSummary`'s return untouched (verdict + exit codes preserved, C-003); the `ExecutionError` path stays silent.
- **Files**: `src/cli/index.ts`
- **Validation**: `pnpm typecheck` green (strict tsc); the T001 pin goes green.

### T003 — Pin tests (IC-02, FR-002)

- **Purpose**: SC-001/SC-002 — lock the fixed behaviour in the suite's pin style.
- **Steps**: extend `tests/cassette/crosslayer.test.ts`: (1) `--static-only --cassette <dir> --record` (and the `--force` variant) -> exit 0, verdict JSON unchanged from the no-record run, stderr contains the FULL string `muster: --record found no eligible cases; no exchanges were recorded`, and no `recording` entry under the temp root before/after; (2) the existing equality pin (`--static-only` == `--static-only --replay`) and the behavioral-path substring pin keep passing with NO edits.
- **Files**: `tests/cassette/crosslayer.test.ts`
- **Validation**: `npx vitest run tests/cassette/crosslayer.test.ts` green.

### T004 — Help/behaviour consistency check + plants (IC-02, FR-003, PD-002)

- **Purpose**: SC-003 — the check ties the help promise to the behaviour actually emitted on BOTH paths and goes red on planted drift.
- **Steps**: add a consistency test to `tests/cassette/crosslayer.test.ts`: `crosslayer run --help` stdout contains the `--record` promise clause from `src/cli/memory-cassette.ts` (read-only pin, idiom mirrors `tests/unit/cli.test.ts`'s help pin), and both paths emit the full diagnostic string — the static-only path (T003 run) and the behavioral zero-eligible path (the existing substring-pin scenario). Then run the plants (SC-003 evidence, never committed): (a) temporarily reword the `--record` help promise -> the help-pin assertion goes red; (b) temporarily remove the static-only gate -> the consistency test's static-only behaviour assertion goes red; (c) temporarily remove the behavioral seam call (`src/cli/index.ts:1659`) -> the consistency test's behavioral-leg full-string assertion goes red (squad post-tasks R1 finding, 2026-12-20). Restore all three; capture the red outputs as WP evidence.
- **Files**: `tests/cassette/crosslayer.test.ts` (plants touch `src/cli/memory-cassette.ts` and the gate region temporarily, restored before hand-back)
- **Validation**: plant (a) red on the help `toContain`; plant (b) red on the consistency test's static-only stderr `toContain`; plant (c) red on the consistency test's behavioral-leg `toContain`; after restore, all green.

### T005 — Scoped green + untouched-pin verification + mission gate

- **Purpose**: NFR-001/SC-004 — single-WP mission, so the full offline suite runs here.
- **Steps**: `npx vitest run tests/cassette/crosslayer.test.ts` green; `pnpm typecheck` + `pnpm typecheck:tests` green; untouched-pin set verified: `crosslayer.test.ts` equality + substring pins, `tests/unit/cli.test.ts` help-edit pin, `src/cli/cassette-publication.ts` discipline string, `tests/report/legacy-compatibility.test.ts` corpus gate; then full `pnpm test` (vitest, offline, no network) green. Record gate counts and the red-first evidence via `spec-kitty agent tasks add-history WP01 --note "..."` and the Activity Log.
- **Files**: none (verification)
- **Validation**: any pin break beyond the untouched-pin set is a STOP condition (IC-03) — re-open before proceeding; do not re-pin.

## Test Strategy

- Vitest in-process `cli()` harness; scoped runs on `tests/cassette/crosslayer.test.ts`; full suite only at T005 (mission gate).
- `pnpm build`/`pnpm typecheck` after the source edits; no new dependencies; fully offline (local fixtures only).

## Definition of Done

- `--static-only --record` prints the one stderr diagnostic, verdict and exit code preserved, no cassette file created with or without `--force` (SC-001); gate is record-only, never `--replay`; error path silent.
- Red-first evidence recorded (pre-fix empty stderr capture; plant (a)/(b) red outputs); full offline suite + both typechecks green (SC-004).
- All #228-pinned surfaces byte-identical; edits confined to `owned_files`.

## Risks & Mitigations

- Line drift on dev -> region + quoted-string anchors, re-verified at implement time (plan Risk 1).
- Wording wrinkle: on a manifest WITH behavioral cases the static-only filter excludes them without judging eligibility, so the diagnostic says "found no eligible cases" although eligible cases existed and were filtered — recorded, not fixed (PD-003; C-002 byte-pins the string).
- Pin survival -> the equality pin covers `--static-only --replay`; the gate is record-only, so replay stays silent (C-003).

## Rules

- Agents never commit, merge, rebase, check out, stash, reset or push — the orchestrator commits after scope + key checks.
- Edits confined to `owned_files` (`src/cli/index.ts`, `tests/cassette/crosslayer.test.ts`); nothing else in the tree may change.
- No network access in the offline suite; record-diagnostic tests run against local fixtures only.
- Any pin drift outside the untouched-pin set is a stop, not a re-pin.
- No AI Act role or high-risk claims; legal fields are "evidence fields; legal analysis pending" (spec Legal).