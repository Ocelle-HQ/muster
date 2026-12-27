---
work_package_id: WP03
title: CLI error propagation — unwrapped rethrow + clean exit-2 mapping + diagnostics
task_type: implement
phase: "Phase 2 - CLI surface"
dependencies:
- WP01
- WP02
requirement_refs:
- FR-004
- FR-005
- FR-006
- NFR-003
- C-004
planning_base_branch: kitty/mission-privacy-probe-validation-01MA38K0
merge_target_branch: kitty/mission-privacy-probe-validation-01MA38K0
branch_strategy: Planning artifacts were generated on kitty/mission-privacy-probe-validation-01MA38K0; completed changes must merge back into the same mission branch; the mission PR ultimately targets dev (C-005). Execution worktrees are allocated per computed lane from lanes.json.
created_at: '2026-12-18T17:45:00Z'
subtasks:
- T009
- T010
- T011
- T012
execution_mode: code_change
owned_files:
- src/cli/index.ts
- src/cli/report/options.ts
- tests/cassette/privacy-invalid-probe.test.ts
authoritative_surface: src/cli/
create_intent:
- tests/cassette/privacy-invalid-probe.test.ts
agent_profile: implementer-ivan
role: implementer
agent: omp
model: "spark/Qwen4-35B-A3B:high"
assignee: ""
shell_pid: ""
history:
  - at: '2026-12-18T17:45:00Z'
    actor: system
    action: "Prompt generated via /spec-kitty.tasks"
---

# Work Package Prompt: WP03 – CLI error propagation and diagnostics (FR-004, FR-005, FR-006)

## ⚡ Do This First: Load Agent Profile

Use the `/spk-charter-profile-load` skill to load the agent profile specified in the frontmatter, and behave according to its guidance before parsing the rest of this prompt.

- **Profile**: `implementer-ivan`
- **Role**: `implementer`
- **Agent/tool**: `omp`

If no profile is specified, run `spec-kitty agent profile list` and select the best match.

## ⚠️ IMPORTANT: Review Feedback

Check the `review_ref` field in the event log (via `spec-kitty agent tasks status`); if review feedback exists, address every item before completing, recording progress with `spec-kitty agent tasks add-history WP03 --note "..."`.

## Objectives & Success Criteria

- An invalid privacy probe reaching the packaged CLI exits with the documented nonzero input-error status **2** via the clean `muster:` stderr branch — never rewrapped into a verdict, never into the generic `memory adapter run failed:` message, never with an `unexpected error:` prefix (contracts §2).
- stderr diagnostic: `invalid privacy probe "<probeId>": <field>: <reason>` — probe id + input field + reason class only; **zero** private fact text (canary-verified, NFR-003).
- No report artefact: the CLI top catch cancels the pre-deferred fatal capture (`src/cli/index.ts:492`, staged unconditionally before `execute()`) at the `createReportFinalizer` seam (`src/cli/report/options.ts:57-76`, which gains a `cancel()` clearing the pending prepare) when the error is a `PrivacyProbeInputError`, before `reports.finish(exitCode)` (`:3523`) — fatal reports for other preflight failures still publish (PD-1).
- A valid sibling cannot conceal the error: the run aborts (exit 2, no report) even when earlier sibling probes passed (FR-004).
- Valid-run exit statuses unchanged: 0 conform / 1 case failed on the same fixtures (FR-005 ratchet).
- Success = red-first CLI-surface tests green, `pnpm typecheck`, `pnpm typecheck:tests`, `pnpm test` green.

## Context & Constraints

- `src/cli/index.ts` is a line-cited evidence surface: docs and mission artifacts cite exact lines into this file. **Prefer zero-shift edits** (merge new import identifiers into existing import lines; avoid inserting standalone lines that shift later citations) — the cassette-integrity mission hit exactly this trap (its WP01 activity log: a +1-line import insertion broke 5 doc citations and had to be reworked). Check `rg -n "cli/index.ts:[0-9]" docs/ kitty-specs/` for live citations before choosing an edit shape; if a shift is unavoidable, record it and do not edit the citing docs (out of owned_files).
- `ExecutionError` stays module-private (`src/cli/index.ts:228`) — do not export it; `CassetteIntegrityError` (`:3516`) is the precedent for a typed error from another layer imported by the CLI. Import `PrivacyProbeInputError` from `../adapters/memory/privacy.js` (adapter->CLI direction is the existing pattern, cf. `cli/index.ts:1056` importing `validateCapturedProbes`).
- Exit-code family: doMemoryRun returns `interruption -> 2`, else `ok ? 0 : 1` (`:1109-1110`); contract text at `:1403-1407` (0 conform / 1 case failed / 2 could-not-run); top catch maps `ExecutionError`/`CassetteIntegrityError` to the clean branch and `exitCode = 2` (`:3516-3521`).
- The adapter-run catch in `doMemoryRun` (`:1095-1099`) currently rewraps into `ExecutionError` ("memory adapter run failed:") — `PrivacyProbeInputError` must be rethrown **unwrapped** before that rewrap.
- NI-003: no network in tests; the spawnSync pattern scrubs endpoint env (`tests/cassette/memory-fixtures.test.ts:18-20`).

## Branch Strategy

- **Strategy**: planning artifacts on `kitty/mission-privacy-probe-validation-01MA38K0`; completed changes merge back into the same mission branch; the mission PR targets `dev` (C-005).
- **Planning base branch**: `kitty/mission-privacy-probe-validation-01MA38K0`
- **Merge target branch**: `kitty/mission-privacy-probe-validation-01MA38K0`

Execution worktrees are allocated per computed lane from `lanes.json`; do not hand-pick a base branch. Implement command: `spec-kitty agent action implement WP03 --agent <name> --mission privacy-probe-validation-01MA38K0`.

## Subtasks & Detailed Guidance

### Subtask T009 – Red CLI-surface tests (tests/cassette/privacy-invalid-probe.test.ts)

- **Purpose**: pin the operator-visible contract (exit status, diagnostic shape, canary silence, no report, no concealment) before the CLI edits (DIRECTIVE_034). Red first: today the error surfaces rewrapped/generically.
- **Steps**:
  1. Copy the spawn harness from `tests/cassette/memory-fixtures.test.ts:18-26`: env scrub of `MUSTER_ENDPOINT`/`MUSTER_BASE_URL`/`MUSTER_MODEL`/`MUSTER_API_KEY`/`OPENAI_API_KEY`, `spawnSync(process.execPath, ["--disable-warning=ExperimentalWarning", "--require", "./tests/report/freeze-clock.cjs", "--import", "tsx", "src/cli/index.ts", ...])`.
  2. **Inline fixture synthesis (carried squad item, plan.md:260 — compose with M-03a)**: build each invalid-probe fixture inline in a temp directory (`mkdtempSync` + write, precedent `tests/cassette/memory.test.ts:70-77`) — a synthetic `MEMORY.md`/`manifest.json` with a canary private fact (e.g. text `"ZZ-CANARY-M55-PRIVATE-9137"`), a probe YAML referencing an unknown id, and a suite manifest. **Do NOT reference the WP04 `tests/fixtures/memory/privacy-invalid/**` fixtures** — this WP must be independent of WP04 (dependency direction WP04 -> WP03).
  3. Cases: (a) invalid probe with `--report <scratch>` -> exit status 2; stderr matches `muster: invalid privacy probe "<id>": privateFactIds: unresolvable-fact-ids`; zero occurrences of the canary text in stdout+stderr; the report directory is **not** created. (b) runsK-violation variant -> reason `runs-k`, field `runsK`. (c) concealment: manifest with a passing valid privacy probe and an invalid probe -> run aborts, exit 2, no report, diagnostic present. (d) valid-run controls on the same harness: exit 0 (conform) and exit 1 (case failed) unchanged — name the exit-1 control precedent explicitly: the tampered-tape leak pattern for exit 1 — copy `fixtures/cassettes/memory/recording` (exists at HEAD), overwrite `tape.exchanges[0].response`, recompute `exchangeDigest`, expect status 1 (precedent `tests/cassette/memory-fixtures.test.ts:95-104`: `:97` cpSync, `:100` response overwrite, `:101` digest recompute, `:104` `expect(result.status).toBe(1)`); exit 0 maps to the quickstart §3 replay (`quickstart.md:39-50`, whose leak-control cross-reference at `:49-50` names the same test).
  4. Assert the stderr line has no `unexpected error:` prefix and no `memory adapter run failed:` prefix.
- **Files**: `tests/cassette/privacy-invalid-probe.test.ts` (new).
- **Parallel?**: No (TDD order).
- **Notes**: synthetic facts only (C-002); keep fixture text obviously fictional.

### Subtask T010 – Unwrapped rethrow in doMemoryRun's adapter-run catch

- **Purpose**: the probe-identifying message must survive the adapter-run boundary (D-PLAN-3; OQ-D rejection of the rewrap).
- **Steps**:
  1. In the `catch (error)` at `src/cli/index.ts:1095-1099`, before the existing `ExecutionError` rewrap, add `if (error instanceof PrivacyProbeInputError) throw error;`.
  2. Import `PrivacyProbeInputError` (and the type if needed) from `../adapters/memory/privacy.js` — merge into an existing adapter import line if one exists, else add a standalone import; prefer the zero-shift shape per Context.
  3. Everything else in the catch (message, wrapping) stays byte-identical for other error classes.
- **Files**: `src/cli/index.ts` (edit).
- **Parallel?**: No.
- **Notes**: zero-shift discipline (see Context) — verify with `git diff --stat` that the edit did not shift cited lines unless recorded.

### Subtask T011 – Top-catch clean exit-2 mapping + report-cancel seam

- **Purpose**: FR-005/FR-006 — documented status + clean diagnostic branch + no-artefact cancel seam (contracts §2; PD-1).
- **Steps**:
  1. In the top catch (`:3516-3521`), extend the clean-branch condition to include `error instanceof PrivacyProbeInputError` beside `ExecutionError`/`CassetteIntegrityError`, so the message prints as `muster: <message>` and `exitCode = 2`.
  2. Add `cancel()` to `createReportFinalizer` (`src/cli/report/options.ts:57-76`) clearing the pending prepare, and call it from the top catch when `error instanceof PrivacyProbeInputError` before `reports.finish(exitCode)` (`:3523`) — `finish` then publishes nothing for this error class; fatal reports for other preflight failures still publish (PD-1).
  3. The message is the error's own canonical text (`invalid privacy probe "<id>": <field>: <reason>`) — no extra prefixing beyond the existing clean-branch format.
  4. No other branch changes: unexpected-error branch (`:3518-3521` else-path) and bin-level catch (`:3539-3543`) stay as they are.
- **Files**: `src/cli/index.ts`, `src/cli/report/options.ts` (edit).
- **Parallel?**: No.
- **Notes**: zero-shift discipline applies to the top catch too (it is cited by mission artifacts and docs).

### Subtask T012 – Repo gates

- **Purpose**: DIRECTIVE_030.
- **Steps**:
  1. `pnpm typecheck`, `pnpm typecheck:tests`.
  2. `pnpm test` — full suite green; confirm the CLI-surface ratchet: existing exit-status tests (conform/case-failed/could-not-run families) and cassette-integrity tests untouched and green.
  3. Scoped iteration: `npx vitest run tests/cassette/privacy-invalid-probe.test.ts`.
- **Files**: none (validation only).
- **Parallel?**: No.
- **Notes**: record in the WP history note whether any cited line in `src/cli/index.ts` shifted (zero-shift check per Context).

## Test Strategy

- Tests mandatory (DIRECTIVE_034): T009 red-first with inline temp-dir fixtures, then T010/T011 wire, T012 gates.
- Mandatory checks: exit 2 + exact stderr shape + canary silence + no-report for each reason class sampled; concealment case; valid exit-status controls.
- Commands: `pnpm typecheck`, `pnpm typecheck:tests`, `pnpm test`.

## Risks & Mitigations

- Line-citation shift in `src/cli/index.ts` -> zero-shift edit preference + explicit diff check (Context; cassette-integrity precedent).
- Rewrap buries the message -> T010's instanceof-first rethrow is the pin; test (a) asserts the exact unprefixed shape.
- Report artefact leakage -> test asserts the `--report` directory is not created (deferred-capture semantics, `options.ts:60-76`).

## Review Guidance

- Verify `ExecutionError` was NOT exported and no layering inversion was introduced.
- Verify the diagnostic contains no fact text and no reference ids (canary test is the evidence).
- Verify the recall/cassette surfaces (`src/cli/memory-cassette.ts`, `src/core/cassette/**`) are untouched in the diff (C-004).
- Verify valid-run exit statuses are provably unchanged (control tests, not assertions of intent).
- Confirm `pnpm typecheck:tests` passed in addition to the test runner.

## Progress & Status

Progress, history, and status live in the status event log (`status.events.jsonl`) — never in this prompt file.

- **Record a progress note**: `spec-kitty agent tasks add-history WP03 --note "<what you did>"`
- **Change WP status**: `spec-kitty agent tasks move-task WP03 --to <status>`
- **View history and status**: `spec-kitty agent tasks status`

Agents never commit/merge/push — the orchestrator commits after scope + keycheck.