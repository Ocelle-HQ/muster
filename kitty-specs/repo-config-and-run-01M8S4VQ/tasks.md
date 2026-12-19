# Repository configuration work packages

| WP | Needs | Scope | Routing |
|---|---|---|---|
| WP01 | — | Config schema and validation, native input registry and byte custody | node-norris / GPT-6.2 Sol |
| WP02 | WP01 | Native in-process dispatch, scoped settings, skips, actual budget and report capture | node-norris / GPT-6.2 Sol |
| WP03 | WP01 | Independent init module, deterministic discovery and native static manifests | node-norris / GPT-6.2 Sol |
| WP04 | WP02, WP03 | Register init and run, publish per-layer evidence, max exit and aggregation | node-norris / GPT-6.2 Sol |
| WP05 | WP03, WP04 | Real fixture, quick start, install and compatibility evidence | node-norris / GPT-6.2 Sol |

## Shared-file protocol

| File | First editor | Later editor and allowed change |
|---|---|---|
| src/cli/index.ts | WP02 adds optional invocation context for the existing native paths | WP04 alone subsequently registers both init and run and passes caller factories. Preserve all prior command contracts. |
| docs/rubric/recorded-gaps.md | WP02 | WP04 numeric source line anchors only if canonical checker demonstrates stale references after CLI edits. |
| schemas/muster-config-v1.json and src/cli/repo-config.ts | WP01 | WP02–05 consume approved schema/types; discrepancies return to owner rather than creating duplicate validators. |
| examples/repo-run and public guide | WP05 | WP03 tests own temporary fixtures; WP05 tests and guide use the same checked-in sources. |

## Hand-back points and implement-phase orchestration

Every WP returns exact paths, observed red-first controls, green commands and file hashes to Renata/Astra for independent review before its dependent work. WP02 must show a native no-source graded-only count, a second layer inheriting a partially consumed real budget and zero unintended sends before WP04. WP04 must show credible effective/native exits and isolation of stale output before publishing any example. WP05 reruns final release contract and all three existing exports. The orchestrator owns lane materialization, Git/status changes, latest dev integration, refreshed generated artifacts and hosted gates. Do not premerge other feature branches. No registry credential or operator release action.

## Rulings

Keep all existing native commands with ordinary default behavior when the optional internal repository context is absent. Only fixed routes can be dispatched. Code and report schemas remain passive data; a checked-out manifest cannot choose a remote destination, executable command or credential. All test observations are offline. Report fixtures and full native raw output suites stay unchanged.

## WP01 — Validate repository config and capture contained native inputs

Dependencies: none. [Work package](tasks/WP01-config.md)

- [x] T001 Complete the work defined in the linked prompt.
- [x] T002 Complete the work defined in the linked prompt.
- [x] T003 Complete the work defined in the linked prompt.
- [x] T004 Complete the work defined in the linked prompt.

## WP02 — Scope native layer execution to the repository invocation

Dependencies: WP01. [Work package](tasks/WP02-dispatch.md)

- [x] T005 Complete the work defined in the linked prompt.
- [x] T006 Complete the work defined in the linked prompt.
- [x] T007 Complete the work defined in the linked prompt.
- [x] T008 Complete the work defined in the linked prompt.
- [x] T009 Complete the work defined in the linked prompt.

## WP03 — Discover repository inputs and write native static manifests

Dependencies: WP01. [Work package](tasks/WP03-init.md)

- [x] T010 Complete the work defined in the linked prompt.
- [x] T011 Complete the work defined in the linked prompt.
- [x] T012 Complete the work defined in the linked prompt.
- [x] T013 Complete the work defined in the linked prompt.

## WP04 — Run layers sequentially and publish their native reports

Dependencies: WP02, WP03. [Work package](tasks/WP04-run.md)

- [x] T014 Complete the work defined in the linked prompt.
- [x] T015 Complete the work defined in the linked prompt.
- [x] T016 Complete the work defined in the linked prompt.
- [x] T017 Complete the work defined in the linked prompt.

## WP05 — Verify the packaged two-command repository workflow

Dependencies: WP03, WP04. [Work package](tasks/WP05-quickstart.md)

- [ ] T018 Complete the work defined in the linked prompt.
- [ ] T019 Complete the work defined in the linked prompt.
- [ ] T020 Complete the work defined in the linked prompt.
