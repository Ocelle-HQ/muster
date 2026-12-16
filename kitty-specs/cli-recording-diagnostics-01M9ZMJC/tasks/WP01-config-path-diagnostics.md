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

## Activity Log

### 2026-12-16 — WP01 implementation (agent M49WP01)

**Files changed (both owned; `git status` in the lane shows nothing else):**
- `src/cli/repo-run.ts` — added `runActionDiagnostic` (now `:37-41`): `reportTextRedactor([])` + control-char strip only, no `portableDiagnosticText` fold (E-5 BYPASS mechanism; `locate` not extended). The run-action catch (now `:211`, originally `:205`) emits through it. `safeDiagnostic` (`:31-35`) is byte-identical and still serves the other four sites (originally `:82/:113/:128/:194`, now `:88/:119/:134/:200`).
- `tests/repo/run.test.ts` — three additive tests (`:353-393`): (1) missing absolute config → stderr contains the given verbatim path, exit 2, and no `[absolute path]`; (2) missing relative config (`nested/missing.yaml`) → stderr names the path verbatim, exit 2; (3) redactor-retention probe — `MUSTER_API_KEY` stubbed to a token that appears in the given config path → the operational line shows `[redacted]` and never the token. Each test clears all seven redactor env vars inline with `vi.stubEnv` per var (`MUSTER_ENDPOINT`, `MUSTER_MODEL`, `MUSTER_API_KEY`, `MUSTER_BASE_URL`, `OPENAI_API_KEY`, `MUSTER_A2A_ENDPOINT`, `MUSTER_A2A_TOKEN`).

**Gates and counts:**
- Red (pre-fix, worktree): `npx vitest run tests/repo/run.test.ts` → `Tests 2 failed | 15 passed (17)`. The absolute test failed for the right reason — diff showed stderr holding `muster: Repository input "[absolute path]" is missing or inaccessible.` where the verbatim path was expected; the retention probe failed with `expected '...[absolute p…' to contain '[redacted]'` (the fold hid the path, so redaction was unobservable). The relative test passed pre-fix, matching D1 ("relative form already names the path").
- Red (CLI reproduction, pre-fix): `pnpm build && node dist/cli/index.js run --config /tmp/definitely-missing/muster.yaml` → `muster: Repository input "[absolute path]" is missing or inaccessible.` exit 2.
- Green (post-fix, T003): `npx vitest run tests/repo/run.test.ts tests/repo/config.test.ts` → `Tests 41 passed (41)`; `pnpm typecheck` green.
- Post-fix CLI: both missing-config forms name the given path verbatim, exit 2 (`/tmp/definitely-missing/muster.yaml` and `nested/missing.yaml`).
- Untouched-pin set green inside the scoped run: `config.test.ts:36-37` (relative pin, file untouched), `run.test.ts:262-269` (sibling declared-input case through the changed catch — relative declared inputs were never folded, pin stays green), `run.test.ts:335` (`:82`-site byte pin through the untouched `safeDiagnostic`). No pin drift anywhere; K3 report surfaces (`static.ts:700-707/:709-722`, `privacy.ts:52/:99-114`) code-untouched.

**Regression-coverage evidence:** no existing assertion was changed or removed — the test diff is purely additive and the production diff is one new helper plus a one-line call-site swap — so there is no migrated guarantee to replay. The behaviour the change could regress is covered by retained pins: `run.test.ts:262-269` (sibling declared-input fold through the changed catch) and `run.test.ts:335` (byte pin proving the `:82` site keeps the #210 fold) both stay green, and the red run above proves the new tests fail on the fold itself.

**Interpretations:**
- "Confirm reports stay redacted" (red-first paragraph / SC-001): a missing-config run allocates no report (it fails before `ensureReportDirectory`), so there is no report artifact to assert on for this failure mode. Redaction confirmation is therefore (a) the retention-probe test proving the redactor is still applied on the changed operational line — the bypass drops the fold only, never the redactor (C-001), and (b) the K3 report surfaces remaining code-untouched, with report-side redaction guarantees carried by the existing privacy/corpus pins (`tests/report/privacy.test.ts`, `legacy-expected.json`) at the WP04 mission gate.
- Process note: an initial test append was accidentally applied to the main checkout (`~/ocelle-hq/muster`) because relative paths resolve there; it was fully reverted from HEAD content before any further work, and the main checkout verified clean (`git status` empty). All deliverable edits then used absolute lane-worktree paths. No git state was mutated in either checkout.
