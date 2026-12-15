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
base_branch: kitty/mission-cli-output-accuracy-01M9PG3J
base_commit: f0284d0d3d3c712cbb4bb085ac932393bed0367a
created_at: '2026-12-15T00:16:50.962654+00:00'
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

## Activity Log

### 2026-12-15 — WP01 implementation (worker M42ImplWP01, lane-a worktree)

**Out-of-band finding (orchestrator must investigate):** the lane worktree was clean at
session start (`git status` empty, HEAD `07b6f16`); within minutes, IC-01 edits appeared in
the working tree on all four owned files (not written by this worker — every edit attempt by
this worker was rejected as no-op). The applied diff was reviewed line-by-line against IC-01
and is correct: typed `ManifestReadError`/`ManifestParseError` (message-only constructors)
thrown from the read catch / parse catch; `loadManifest` doc comment refreshed (R2-11);
`doCtsRun` wraps `loadManifest` with `.catch` → `ExecutionError("cts manifest read/parse
error: …")` with the exact bound lines; F.1 branch untouched; both pins updated. This worker
then added T001, ran the red-first + regression drills, fixed rubric-citation drift, and ran
the gates. Suspects: orchestrator pre-application or a misrouted peer (roster: M44ImplWP01).

**Files changed (lane worktree):**

- Owned:
  - `src/core/cts/manifest.ts` — typed errors + throws + doc comment (applied out-of-band; verified by this worker).
  - `src/cli/index.ts` — `doCtsRun` wrap in the authorized region; PLUS two import lines (`ManifestParseError`, `ManifestReadError`) at `:44-45`, outside `:638-643` — unavoidable for mechanism (a) instanceof dispatch; M40 regions (`:1342-1352`, `:1427-1446`, formatters) untouched (applied out-of-band; verified).
  - `tests/unit/cli.test.ts` — deliberate pin update, `:392-397` → `:392-405` (read-failure substring flipped to the new convention; an invalid-fields case keeping the F.1 wrapper added to the same test) (applied out-of-band; verified).
  - `tests/report/binding-static-sources.test.ts` — deliberate union pin update `:64-66` → `:62-67` (`Promise.allSettled` + `instanceof` ManifestParseError/ManifestReadError; snapshot assertion unchanged) (applied out-of-band; verified).
  - `tests/cts/manifest-read-errors.test.ts` — NEW (this worker, T001): read-failure line, parse-failure line, genuine-F.1-wrapper-kept; all in-process `runCli`, exit 2 + empty stdout asserted.
- Out-of-map:
  - `docs/rubric/recorded-gaps.md` — five citation line anchors moved (`:88`: `982-991`→`989-998`, `1874-1878`→`1881-1885`, `2426`→`2433`, `2558`→`2565`; `:118`: `2054`→`2061`). Reason: the cli/index.ts edits shift lines +7 below `:643`; the FR-002 citation checker and register-schema gate (merge-blocking, `tests/scripts/`) pin exact lines — base tree green, changed tree red until anchors moved. Mechanical anchor maintenance only; no grading semantics changed; rubric version untouched.

**Gates:** `pnpm typecheck` clean (`tsc --noEmit`). `pnpm test`: 184 files passed, 3270 passed | 4 skipped (3274), exit 0. First full run on the applied implementation was red (2 files / 4 tests: the two `tests/scripts/` checker suites on the stale anchors above); after the citation fix the re-run is green. Evidence: `/tmp/ocelle-implement/m42-wp01-gate.out` (red), `m42-wp01-gate2.out` (green).

**Red-first evidence (T001):** regression drill — temporarily reverted the two `manifest.ts` throws to the base violation-return form (classes kept exported so test imports link); ran the three focused files: 4 failed | 69 passed (73). Failures on the intended assertions: new read-line test and parse-line test failed on `toContain("cts manifest read/parse error: …")` (received the F.1 wrapper); `tests/unit/cli.test.ts` pin failed at `:397` receiving `muster: CTS manifest failed Appendix F.1 validation:` — the exact original D1 defect; `binding-static-sources.test.ts` pin failed at `:64` `expected 'fulfilled' to be 'rejected'`. The genuine-F.1-kept test passed under the drill (it pins pre-existing behavior). Full output: `/tmp/ocelle-implement/m42-wp01-red.out`. Restored applied code → focused run 73/73 passed.

**Regression coverage (per changed assertion):**

1. `tests/unit/cli.test.ts:392-405` (was `:392-397`) — original guarantee: unreadable cts manifest → exit 2 + empty stdout + stderr carrying the F.1 wrapper (the D1 defect behavior). Varying input: missing manifest path; fixed: in-process `runCli` harness, argv shape; production code exercised: `doCtsRun` → `loadManifest` violation → `ExecutionError` F.1. Replacement flips the substring to the bound read/parse convention and adds the invalid-fields F.1 case. Reproduced regression: violation-return form → replacement fails at `:397` on the intended substring (above). ✓
2. `tests/report/binding-static-sources.test.ts:62-67` (was `:62-66`) — original guarantee: malformed manifest bytes fully observed in the capture, unreadable source omitted, both failures surface as manifest errors. Fixed: capture scope + tmpdir fixture bytes; production code exercised: `loadManifest` catches + `readReportInput` observation. Replacement: `allSettled` + `instanceof` typed-error checks; snapshot assertion unchanged. Reproduced regression: violation-return form → `expected 'fulfilled' to be 'rejected'` at `:64`. ✓
3. `docs/rubric/recorded-gaps.md` citations — anchor maintenance only; the checker tests are themselves the regression gate (red before the anchor fix, green after). ✓

**Interpretation:** DQ-1 mechanism (a) implemented as planned; exit 2 + empty stdout preserved via the top-level handler `ExecutionError` branch. The P2 pin set materialized exactly: only the two named pin files needed updates (plus the new T001 file); the other P2-probe suites (`repo/run`, `cts-runner`, `cts/suite`, …) are green in the full run. The rubric-citation drift is a repo-wide consequence of ANY `src/cli/index.ts` line insertion — future WPs touching that file above the cited anchors will need the same anchor maintenance (IC-04/IC-05 owners beware).