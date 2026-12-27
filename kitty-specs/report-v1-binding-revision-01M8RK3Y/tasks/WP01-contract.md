---
work_package_id: WP01
title: Freeze additive report v1 contract
dependencies: []
requirement_refs:
- FR-001
- FR-004
- FR-007
tracker_refs: []
planning_base_branch: feat/report-v1-binding
merge_target_branch: feat/report-v1-binding
branch_strategy: Planning artifacts for this mission were generated on feat/report-v1-binding. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/report-v1-binding unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
history: []
agent_profile: node-norris
authoritative_surface: schemas/report-v1.json
create_intent:
- tests/report/binding-contract.test.ts
- tests/report/fixtures/report-v1-prior-main.json
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- schemas/report-v1.json
- src/core/report/types.ts
- src/core/report/validate.ts
- docs/rubric/report-evidence-model.md
- tests/report/contract.test.ts
- tests/report/binding-contract.test.ts
- tests/report/fixtures/report-v1-prior-main.json
tags: []
agent: "codex"
shell_pid: "439164"
---

# Freeze additive report v1 contract

- **T001** Reproduce the baseline limitation at this scope with a focused offline control, record exact observed inputs and outputs, and check contract and source preconditions.
- **T002** Implement the exact ABI in contracts/candidate.md in the portable schema, TS types and shipped semantic validator. Copy the frozen legacy report bytes and pin its digest; independent byte digest for revised schema. Verify 15 historical positives and two semantic negatives, model/roles/method/catalog references, suite-local zero-based caseIndex bounds, numeric-index/method ordering and unique pairs, duplicate public IDs with distinct methods and a skipped case, waived finding sums and both named static layers. Keep all existing required fields, default producer output and merge catalog intact.
- **T003** Demonstrate the corrected green and a relevant targeted mutation, run typechecks and applicable existing tests; hand back exact modified paths and observed results. Leave integration and remote actions to orchestration.

## Activity Log

- 2026-12-01T11:14:10Z – codex – shell_pid=434799 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Red new binding and scratch bounds mutation failed. The corrected contract passes 64 focused schema, merge, renderer and release contract tests plus strict types and canonical checks. Portable schema digest 356856d8 and immutable prior-check digest 1159e220. Existing packaged fixture bytes unchanged; duplicate native IDs retain distinct indexed execution evidence. Markdown allowance only adds two static layer case labels.
- 2026-12-01T11:19:34Z – codex – shell_pid=434799 – Red new binding and scratch bounds mutation failed. The corrected contract passes 64 focused schema, merge, renderer and release contract tests plus strict types and canonical checks. Portable schema digest 356856d8 and immutable prior-check digest 1159e220. Existing packaged fixture bytes unchanged; duplicate native IDs retain distinct indexed execution evidence. Markdown allowance only adds two static layer case labels.
- 2026-12-01T11:19:36Z – codex – shell_pid=437508 – Started review via action command
- 2026-12-01T11:20:46Z – codex – shell_pid=437508 – Moved to planned
- 2026-12-01T11:20:49Z – codex – shell_pid=438452 – Started implementation via action command

- 2026-11-30 · delegated implementer · Portable schema restricts models to live or replay. The static-with-model baseline failed; valid static without models and replay with models pass. 65 focused tests, final targeted 23, strict types and exact schema digest 297c8603 pass.
- 2026-12-01T11:22:02Z – codex – shell_pid=438452 – Portable schema restricts models to live or replay. The static-with-model baseline failed; valid static without models and replay with models pass. 65 focused tests, final targeted 23, strict types and exact schema digest 297c8603 pass.
- 2026-12-01T11:22:05Z – codex – shell_pid=439164 – Started review via action command
- 2026-12-01T11:22:40Z – user – shell_pid=439164 – Independent exact 384a500 review approved. Standalone Ajv and shipped semantic validator reject every static models member, preserve live and replay role evidence and accept historical unbound reports. All nine method/model combinations and 65 focused tests passed. Historic report fixtures unchanged. Case-index semantics and authorized Markdown labels reviewed.
