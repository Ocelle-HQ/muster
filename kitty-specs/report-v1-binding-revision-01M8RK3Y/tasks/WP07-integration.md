---
work_package_id: WP07
title: Preserve merge semantics and prove release corpus
dependencies:
- WP06
requirement_refs:
- FR-001
- FR-002
- FR-003
- FR-004
- FR-005
- FR-006
- FR-007
- C-001
- NFR-001
tracker_refs: []
planning_base_branch: feat/report-v1-binding
merge_target_branch: feat/report-v1-binding
branch_strategy: Planning artifacts for this mission were generated on feat/report-v1-binding. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/report-v1-binding unless the human explicitly redirects the landing branch.
subtasks:
- T019
- T020
- T021
history: []
agent_profile: node-norris
authoritative_surface: src/core/report/merge.ts
create_intent: []
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- src/core/report/merge.ts
- tests/report/merge.test.ts
- tests/report/merge-release.test.ts
- tests/report/release-contract.test.ts
- tests/report/legacy-compatibility.test.ts
- tests/report/junit-cli.test.ts
- scripts/generate-report-fixtures.mts
- docs/guides/report-merge.md
- CHANGELOG.md
- fixtures/report/a2a.json
- fixtures/report/a2a.junit.xml
- fixtures/report/a2a.md
- fixtures/report/behave.json
- fixtures/report/behave.junit.xml
- fixtures/report/behave.md
- fixtures/report/check.json
- fixtures/report/check.junit.xml
- fixtures/report/check.md
- fixtures/report/crosslayer.json
- fixtures/report/crosslayer.junit.xml
- fixtures/report/crosslayer.md
- fixtures/report/cts.json
- fixtures/report/cts.junit.xml
- fixtures/report/cts.md
- fixtures/report/heartbeat.json
- fixtures/report/heartbeat.junit.xml
- fixtures/report/heartbeat.md
- fixtures/report/memory-utilization.json
- fixtures/report/memory-utilization.junit.xml
- fixtures/report/memory-utilization.md
- fixtures/report/memory.json
- fixtures/report/memory.junit.xml
- fixtures/report/memory.md
- fixtures/report/merged/stack.json
- fixtures/report/merged/stack.junit.xml
- fixtures/report/skills.json
- fixtures/report/skills.junit.xml
- fixtures/report/skills.md
- fixtures/report/skprofile.json
- fixtures/report/skprofile.junit.xml
- fixtures/report/skprofile.md
- fixtures/report/sop.json
- fixtures/report/sop.junit.xml
- fixtures/report/sop.md
- fixtures/report/tools.json
- fixtures/report/tools.junit.xml
- fixtures/report/tools.md
tags: []
agent: "codex"
shell_pid: "480094"
---

# Preserve merge semantics and prove release corpus

- **T019** Reproduce the baseline limitation at this scope with a focused offline control, record exact observed inputs and outputs, and check contract and source preconditions.
- **T020** Preserve source bindings and suite-level rule revisions in normal, mixed and repeated merges; prove suite-local caseIndex values (0,live) and (2,replay) survive two merges of three duplicate-ID cases with the middle case skipped, even as public IDs are rewritten and retain old catalog conflict law. Test discovery order, missing old data, and no fabricated waiver totals. Regenerate applicable real producer goldens in one pass, retain recipes and negative controls and frozen old artifact. Validate Markdown/JUnit, original native streams, actual package install and source-authority digest from unrelated cwd. Publish field/merge handoff as local draft for orchestrator.
- **T021** Demonstrate the corrected green and a relevant targeted mutation, run typechecks and applicable existing tests; hand back exact modified paths and observed results. Leave integration and remote actions to orchestration.

## Activity Log

- 2026-12-01T12:09:30Z – codex – shell_pid=470440 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Red-first merge occurrence and stale authority controls. Actual installed tarball binds source bytes for all twelve commands, excludes unrelated cwd authority, confirms old-to-new schema compatibility and 15 historical positives/two negatives. Native compatibility and 2.0.0 staged report release tests pass. Scope allowances limited to flag documentation and existing fatal-suite binding assertion. Full hosted gates separate.
- 2026-12-01T12:16:58Z – codex – shell_pid=470440 – Red-first merge occurrence and stale authority controls. Actual installed tarball binds source bytes for all twelve commands, excludes unrelated cwd authority, confirms old-to-new schema compatibility and 15 historical positives/two negatives. Native compatibility and 2.0.0 staged report release tests pass. Scope allowances limited to flag documentation and existing fatal-suite binding assertion. Full hosted gates separate.
- 2026-12-01T12:17:02Z – codex – shell_pid=480094 – Started review via action command
