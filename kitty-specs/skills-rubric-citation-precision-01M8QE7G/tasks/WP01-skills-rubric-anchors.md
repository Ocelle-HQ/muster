---
work_package_id: WP01
title: Correct Skills rubric citations and enforce their exact targets
dependencies: []
requirement_refs:
- FR-001
- FR-002
- FR-003
- FR-004
- C-001
- NFR-001
tracker_refs: []
planning_base_branch: feat/skills-rubric-citation-precision
merge_target_branch: feat/skills-rubric-citation-precision
branch_strategy: Planning artifacts for this mission were generated on feat/skills-rubric-citation-precision. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/skills-rubric-citation-precision unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
history: []
agent_profile: node-norris
authoritative_surface: docs/rubric/skills-trigger-taxonomy.md
create_intent: []
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- docs/rubric/skills-trigger-taxonomy.md
- tests/scripts/check-rubric-citations.test.ts
tags: []
agent: "codex"
shell_pid: "330324"
---

# WP01

- **T001.** Confirm the audit table and existing checker green on the precise product base. Add the narrowly targeted test in the existing file. Parse the real taxonomy and require both full-path type citations and the final-return marker; inspect the actual source spans for the guidance in the contract. Run each target independently so one failure does not hide the other. Record the expected targeted reds on unchanged prose.
- **T002.** Change the final-return citation and normalize both type references. Recheck the intended statement and source span in context. Leave current endpoint/alias wording and already-correct citations alone. Do not change runtime code, checker logic, fixtures or CI.
- **T003.** Run the focused file and both canonical scripts. On disposable copies independently restore the imprecise return and unrecognized type syntax; require targeted failures, then restore and verify clean passes. Record both strict typechecks, exact changed paths and audit evidence. Hand back to the orchestrator without Git or hosted writes.

- Also exercise a plant that points `passed,` at the unrelated `gradeAxis` return and confirm the semantic context catches it independently.

## Activity Log

- 2026-11-30T23:59:48Z – codex – shell_pid=315214 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Both old-document regressions and three disposable reverts failed as intended. Twenty focused citation tests, both strict typechecks and both canonical validators passed.
- 2026-12-01T00:06:33Z – codex – shell_pid=315214 – Both old-document regressions and three disposable reverts failed as intended. Twenty focused citation tests, both strict typechecks and both canonical validators passed.
- 2026-12-01T00:06:35Z – codex – shell_pid=330324 – Started review via action command
