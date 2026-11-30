---
work_package_id: WP01
title: Build and validate the pure report merge
dependencies: []
requirement_refs:
- FR-002
- FR-004
- FR-005
- FR-006
- FR-007
- FR-008
- FR-009
- FR-010
- FR-012
- C-002
- C-003
- C-005
- C-006
- NFR-001
tracker_refs: []
planning_base_branch: feat/report-merge-aggregation
merge_target_branch: feat/report-merge-aggregation
branch_strategy: Planning artifacts for this mission were generated on feat/report-merge-aggregation. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/report-merge-aggregation unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
- T004
agent: "codex"
history: []
agent_profile: node-norris
authoritative_surface: src/core/report/merge.ts
create_intent:
- src/core/report/merge.ts
- tests/report/merge.test.ts
- fixtures/report/merged/control/k-of-n.json
execution_mode: code_change
model: gpt-6.2-astra
owned_files:
- src/core/report/merge.ts
- src/core/report/index.ts
- tests/report/merge.test.ts
- tests/report/contract.test.ts
- fixtures/report/merged/control/k-of-n.json
role: implementer
tags: []
shell_pid: "114656"
---
# WP01 — Build and validate the pure report merge

Load node-norris and the approved spec, plan, merge contract and shared-file protocol. Independent review routes to reviewer-renata on gpt-6.2-astra. Work in the formally allocated lane. No Git/GitHub or status writes.

## T001

Extract the original one-case three-trial M10 fixture into a literal v1 input. Reuse it in the existing contract suite and in new merge tests without weakening original assertions. Verify stock validator acceptance and observe the twelve source totals.

## T002

Implement pure merge and public export. Validate unknown source versions and objects strictly with pointing errors. Reject duplicate source-basename identities at the direct API boundary. Sort with code-unit order. Union canonical-equal rules, reject conflicts and preserve all reference positions and nested native order. Namespace IDs per contract.

## T003

Carry authoritative case populations, non-invented evidence and native exit-code priority. Build stable root identity from ordered portable tokens; exercise zero-case fatal, mismatched version, one source, repeated input, duplicate IDs and all/mixed/no timing.

## T004

Require exact success of validateReport on every result. Test direct and observed trial references, same-ID conflicts and bucket-swapped semantic negative; test one source with duplicate case IDs. Demonstrate controls against a temporarily weakened candidate in scratch. Report closure evidence before handing back.

Exercise the conservative status rule on singleton and mixed inputs, including valid zero-case exit 1/2, ok=false with zero counts and a stock-valid ok=true/exit=0 root with an errored case. Distinguish valid artifact + exit 2 from invalid input + no artifact. Separately corrupt a post-assembly candidate, proving the final validation call independently rejects it even though all inputs passed. In isolated scratch bypass only that check and observe the rejection test fail, then restore. Count nesting and case-ID uniqueness with their own explicit assertions.

## Activity Log
- 2026-11-30T17:04:31Z – codex – shell_pid=109397 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Both strict checks passed. Three focused suites passed 24 tests. Twelve native reports merged into 22 cases with 17 passes, 3 failures, 2 skips, 11 rules, and exit 1. Isolated plants for final validation, input ordering, nested trials, and identity all failed their intended assertions.
- 2026-11-30T17:08:57Z – codex – shell_pid=109397 – Both strict checks passed. Three focused suites passed 24 tests. Twelve native reports merged into 22 cases with 17 passes, 3 failures, 2 skips, 11 rules, and exit 1. Isolated plants for final validation, input ordering, nested trials, and identity all failed their intended assertions.
- 2026-11-30T17:09:01Z – codex – shell_pid=114656 – Started review via action command
- 2026-11-30T17:11:42Z – user – shell_pid=114656 – Independent scratch review of ff6b109 passed 24 focused tests. Removing final validation or source ordering failed the intended tests. Restored merge suite passed 11 tests. The six paths include an approved mechanical addition of the one tracked k-of-n fixture to the exact package inventory; the report schema and CLI are untouched.
