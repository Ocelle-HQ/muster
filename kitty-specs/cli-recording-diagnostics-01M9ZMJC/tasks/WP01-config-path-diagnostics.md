---
work_package_id: WP01
title: Config diagnostics — name the given config path on the run-action stderr line, absolute and relative (FR-001)
dependencies: []
requirement_refs:
- FR-001
planning_base_branch: feat/cli-recording-diagnostics
merge_target_branch: feat/cli-recording-diagnostics
branch_strategy: Planning artifacts for this mission were generated on feat/cli-recording-diagnostics. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/cli-recording-diagnostics unless the human explicitly redirects the landing branch.
base_branch: kitty/mission-cli-recording-diagnostics-01M9ZMJC
base_commit: 49174226bb8aab248be2d4410693270c873c07f5
created_at: '2026-12-16T21:41:27.486880+00:00'
subtasks:
- T001
- T002
- T003
history: []
agent_profile: reviewer-renata
authoritative_surface: src/cli/repo-run.ts
create_intent: []
execution_mode: code_change
model: sonnet
owned_files:
- src/cli/repo-run.ts
- tests/repo/run.test.ts
tags: []
tracker_refs: []
---

# WP01 — Config path diagnostics (FR-001)

## Objective

`run --config <missing-absolute-path>` today folds the given path to `[absolute path]` on the operational stderr line (QA-001/X1, D1), so the operator cannot tell which input failed. Fix: the run-action catch names the given config path verbatim for absolute AND relative forms — bypass the `portableDiagnosticText` fold on that one line only (E-5 mechanism: BYPASS, do NOT extend `locate`; #210 precedent "the redactor is NOT extended"). Exit 2 and the report-redaction model stay unchanged (C-001/NFR-003).

## Red first

`pnpm build`, then `node dist/cli/index.js run --config /tmp/definitely-missing/muster.yaml` → today: `muster: Repository input "[absolute path]" is missing or inaccessible.` exit 2. Red test in `tests/repo/run.test.ts`: `expect(stderr).toContain("<abs path>")` fails pre-fix while stderr holds `"[absolute path]"`. New tests clear all seven redactor env vars — `MUSTER_ENDPOINT`, `MUSTER_MODEL`, `MUSTER_API_KEY`, `MUSTER_BASE_URL`, `OPENAI_API_KEY`, `MUSTER_A2A_ENDPOINT`, `MUSTER_A2A_TOKEN` (`src/cli/report/privacy.ts:55-57`) — inline with `vi.stubEnv` per var per the in-file pattern at `tests/repo/run.test.ts:344-347` (note: `tests/cassette/heartbeat.test.ts:50` clears only four of the seven), and confirm reports stay redacted.

## Subtasks

- **T001** — Red tests (`tests/repo/run.test.ts`, additive): missing absolute config AND missing relative config → stderr names the verbatim path, exit 2; sibling declared-input fold pins `:262-269` and byte pin `:335` stay green; `tests/repo/config.test.ts:36-37` relative pin untouched.
- **T002** — `src/cli/repo-run.ts` run-action catch `:204-205`: emit with `reportTextRedactor([])` + control-char strip only — KEEP the redactor, drop only the `portableDiagnosticText` fold. `safeDiagnostic` `:31-35` stays byte-identical for the other four sites `:82/:113/:128/:194` (E-5/C-001). `repo-inputs.ts:12-14` emitter and `repo-config.ts:61` display arg are read-only.
- **T003** — Scoped green: `npx vitest run tests/repo/run.test.ts` + `npx vitest run tests/repo/config.test.ts`; untouched-pin set green (`config.test.ts:36-37`, `run.test.ts:262-269`, `run.test.ts:335`).

## Acceptance

SC-001 green: both forms name the input on stderr, exit 2, reports stay redacted; K3 report surfaces (`static.ts:700-707/:709-722`, `privacy.ts:52/:99-114`) code-untouched.

## Verification

`npx vitest run tests/repo/run.test.ts tests/repo/config.test.ts` green; `pnpm typecheck` green. (Full offline suite is the mission gate, run at WP04.)

## Rules

- Agents never commit/merge/push — the orchestrator commits after scope + key checks.
- Edits confined to `owned_files`; nothing else in the tree may change.
- No network in the offline suite; new tests run against local fixtures only (NFR-002).
- Stop on any pin drift outside the deliberate-update sets named in the plan (E-6 list and the untouched-pin set) — re-open before proceeding.
