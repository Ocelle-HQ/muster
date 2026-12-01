---
work_package_id: WP03
title: Ship merged fixtures and verify consumers
dependencies:
- WP02
requirement_refs:
- FR-002
- FR-004
- FR-006
- FR-007
- FR-013
- C-001
- C-003
- C-004
- C-005
- NFR-001
- NFR-002
tracker_refs: []
planning_base_branch: feat/report-merge-aggregation
merge_target_branch: feat/report-merge-aggregation
branch_strategy: Planning artifacts for this mission were generated on feat/report-merge-aggregation. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/report-merge-aggregation unless the human explicitly redirects the landing branch.
subtasks:
- T009
- T010
- T011
- T012
agent: "codex"
history: []
agent_profile: node-norris
authoritative_surface: fixtures/report/merged/stack.json
create_intent:
- fixtures/report/merged/stack.json
- fixtures/report/merged/control/errored-case.json
- fixtures/report/merged/control/dangling-rule.json
- fixtures/report/merged/control/bad-counts.json
- tests/report/merge-release.test.ts
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- fixtures/report/merged/stack.json
- fixtures/report/merged/control/errored-case.json
- fixtures/report/merged/control/dangling-rule.json
- fixtures/report/merged/control/bad-counts.json
- tests/report/merge-release.test.ts
- tests/report/release-contract.test.ts
role: implementer
tags: []
shell_pid: "135658"
---
# WP03 — Ship merged fixtures and verify consumers

Load node-norris and the approved spec, plan, merge contract and shared-file protocol. Independent review routes to reviewer-renata on gpt-6.2-astra. Work in the formally allocated lane. No Git/GitHub or status writes.

## T009

Check in the full twelve-layer merged stack and three literal control envelopes in addition to the shared WP01 k-of-n file. Derive proper errored case and malformed/dangling variants deliberately; all positives must validate and both negatives must fail for the intended reason.

## T010

Update only the exact permitted fixture paths in M10 release packaging test, preserving every previous assertion. Use current package.files coverage. Real npm pack, extract/invoke public validator from installed package, check all merged/control filenames. Document a regeneration command invoking the real CLI with expected verdict handling.

## T011

Generate twice in distinct temporary roots and reversed enumeration; compare bytes to checked-in golden. Mutate away the sort and bypass semantic validation in disposable scratch to prove intended tests fail; then restore gates. Run pnpm typecheck, typecheck:tests, build, #92 legacy subprocess matrix, tests, coverage and canonical checkers. Assert unchanged legacy RFC core merge/schema.

## T012

Run guide commands verbatim and record actual base, versions, counts, hashes and local/hosted gate status in scratch for orchestrator. Check that downstream renderer release smoke is delegated to epic #91 if #93 is unavailable. No GitHub or Git writes.

Record distinct red and restored results for malformed-source preflight, corrupt post-assembly result, bypassed final v1 validation, nesting/identity assertions and reversed ordering after disabling sort. The final-output mutation must act on originally valid inputs. Record valid zero-case fatal artifact vs invalid-input no-publication statuses separately.

## Activity Log
- 2026-11-30T17:18:10Z – codex – shell_pid=128599 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Both strict checks and build passed. Fifty focused tests and full coverage passed, with 2363 tests, 3 skips and 95.04% line coverage. The established 76-case legacy matrix passed. Four release controls failed before fixtures shipped. Actual npm pack, extraction and installed validation proved all five exact paths and distinguished both semantic negatives. The scoped guide regeneration command was verified verbatim.
- 2026-11-30T17:22:41Z – codex – shell_pid=128599 – Both strict checks and build passed. Fifty focused tests and full coverage passed, with 2363 tests, 3 skips and 95.04% line coverage. The established 76-case legacy matrix passed. Four release controls failed before fixtures shipped. Actual npm pack, extraction and installed validation proved all five exact paths and distinguished both semantic negatives. The scoped guide regeneration command was verified verbatim.
- 2026-11-30T17:22:47Z – codex – shell_pid=135658 – Started review via action command
