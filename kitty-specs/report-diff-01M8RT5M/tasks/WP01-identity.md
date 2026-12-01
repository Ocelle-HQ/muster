---
work_package_id: WP01
title: Align source identities and static findings
dependencies: []
requirement_refs:
- FR-001
- FR-002
- FR-003
- C-001
- NFR-001
tracker_refs: []
planning_base_branch: feat/wave-2-151
merge_target_branch: feat/wave-2-151
branch_strategy: Planning artifacts for this mission were generated on feat/wave-2-151. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/wave-2-151 unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
history: []
agent_profile: node-norris
authoritative_surface: src/core/report/diff.ts
create_intent:
- src/core/outer-join.ts
- src/core/report/diff.ts
- tests/report/diff-identity.test.ts
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- src/core/outer-join.ts
- src/adapters/skills/diff.ts
- src/core/report/diff.ts
- tests/report/diff-identity.test.ts
tags: []
agent: "codex"
shell_pid: "525338"
---

# Align source identities and static findings

- **T001.** Prove #135 Skills diff baseline, native/repeated merge wrapper structure and collision behavior. Implement deterministic full outer join of key buckets; avoid last-write-wins. Keep original Skills diff public behavior.
- **T002.** Normalize report scope and cases, referring to current suite.caseIndex before canonical ordering; handle old/old, old/new, plain/repeated merge, duplicate and absent identities. Do not equate array offsets or basenames.
- **T003.** Implement static multisets and ambiguity dispositions. Verify equal totals with one new/one fixed, reverse order, exact locations, changed rule authority, incomparable schemes and no fabricated fixes from absent/errored cases. Re-run existing Skills diff tests and both strict compilers.

## Activity Log

- 2026-12-01T12:51:48Z – codex – shell_pid=497001 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Both typechecks and 78 focused tests pass. Missing-import and reversed-direction controls fail as expected. Four native Skills CLI controls retain exact process bytes and status.
- 2026-12-01T12:57:25Z – codex – shell_pid=497001 – Both typechecks and 78 focused tests pass. Missing-import and reversed-direction controls fail as expected. Four native Skills CLI controls retain exact process bytes and status.
- 2026-12-01T12:57:28Z – codex – shell_pid=512364 – Started review via action command
- 2026-12-01T13:00:07Z – codex – shell_pid=512364 – Moved to planned
- 2026-12-01T13:00:11Z – codex – shell_pid=519939 – Started implementation via action command

- 2026-11-30 · delegated implementer · Three schema-valid false actions failed before correction and now report uncomparable. Eighty-one focused tests and both strict TypeScript checks pass. Four legacy Skills CLI controls stay byte-identical.
- 2026-12-01T13:02:25Z – codex – shell_pid=519939 – Three schema-valid false actions failed before correction and now report uncomparable. Eighty-one focused tests and both strict TypeScript checks pass. Four legacy Skills CLI controls stay byte-identical.
- 2026-12-01T13:02:28Z – codex – shell_pid=525338 – Started review via action command
- 2026-12-01T13:03:13Z – user – shell_pid=525338 – Independent exact re-review proved all three schema-valid counterexamples now produce only uncomparable findings. Eighty-one tests pass and all twelve original native process artifacts match the baseline.
