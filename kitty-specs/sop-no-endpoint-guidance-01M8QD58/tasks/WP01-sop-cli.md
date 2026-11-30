---
work_package_id: WP01
title: Clarify missing SOP endpoint failures
dependencies: []
requirement_refs:
- FR-001
- FR-002
- FR-003
- C-001
tracker_refs: []
planning_base_branch: feat/sop-no-endpoint-guidance
merge_target_branch: feat/sop-no-endpoint-guidance
branch_strategy: Planning artifacts for this mission were generated on feat/sop-no-endpoint-guidance. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/sop-no-endpoint-guidance unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
history: []
agent_profile: node-norris
authoritative_surface: src/cli/index.ts
create_intent: []
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- src/cli/index.ts
- tests/sop/cli.test.ts
- site/src/content/docs/reference/cli.md
- docs/rubric/recorded-gaps.md
- CHANGELOG.md
tags: []
agent: "codex"
shell_pid: "284952"
---

# WP01

- T001. Capture actual current-main help and no-environment scenarios. Write scoped CLI tests that are red on missing-source text/diagnostic and exercise a static-only manifest, configured failure, alias behavior, and no-environment replay. Use the same CLI harness process for ordinary fallback, standalone --runs 3 fallback, and a subsequent clean static or replay invocation. Check exit 1, exactly one stderr line per affected invocation, parseable native JSON, exactly three failed override attempts and no inherited warning. Request an opt-in --report JSON artifact during an affected invocation, read the emitted file and prove its failed case count remains unchanged and only the old error text changes in report evidence. Use existing synthetic fixtures and a test transport that cannot leave the process.
- T002. Add an invocation-local marker to the existing SOP CLI fallback and issue one safe diagnostic only after actual use. Update help, comments and public usage. Insert a scoped Unreleased correction after the existing #118 entry. Keep adapter and cassette behavior, all result structures, exit behavior and coverage for #103 independent.
- T003. Verify focused cases and baseline parity outside the intentional diagnostic and existing error-string changes, run both strict checks, build and canonical gates, and validate the published reference. Hand back precise paths and results for independent review.

## Activity Log

- 2026-11-30T23:43:28Z – codex – shell_pid=275252 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Red baseline help and missing-source probe text reproduced in both fallback paths. Candidate keeps exit 1, emits one diagnostic per invocation, and preserves real v1 report except the error text. Focused 45 tests, both strict checks, build and rubric checks passed.
- 2026-11-30T23:46:43Z – codex – shell_pid=275252 – Red baseline help and missing-source probe text reproduced in both fallback paths. Candidate keeps exit 1, emits one diagnostic per invocation, and preserves real v1 report except the error text. Focused 45 tests, both strict checks, build and rubric checks passed.
- 2026-11-30T23:46:45Z – codex – shell_pid=284952 – Started review via action command
