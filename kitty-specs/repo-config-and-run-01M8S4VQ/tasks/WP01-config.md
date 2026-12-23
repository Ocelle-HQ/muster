---
work_package_id: WP01
title: Validate repository config and capture contained native inputs
dependencies: []
requirement_refs:
- FR-001
- FR-005
- FR-006
- FR-008
- C-001
- C-002
- NFR-001
tracker_refs: []
planning_base_branch: feat/wave-4-155
merge_target_branch: feat/wave-4-155
branch_strategy: Planning artifacts for this mission were generated on feat/wave-4-155. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/wave-4-155 unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
- T004
history: []
agent_profile: node-norris
authoritative_surface: schemas/muster-config-v1.json
create_intent:
- schemas/muster-config-v1.json
- src/cli/repo-config.ts
- src/cli/repo-inputs.ts
- tests/repo/config.test.ts
- tests/repo/input-custody.test.ts
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- schemas/muster-config-v1.json
- src/cli/repo-config.ts
- src/cli/repo-inputs.ts
- tests/repo/config.test.ts
- tests/repo/input-custody.test.ts
tags: []
agent: "codex"
shell_pid: "665789"
---

# Validate repository config and capture contained native inputs

- **T001** Red-first for incorrect version, unknown nested keys, duplicate YAML selectors, unsupported layer/route policy, empty/invalid model/limit, arbitrary endpoint or environment-variable selector, and structured path error. Reject duplicate keys, aliases/tags or other non-data YAML constructs rather than interpreting them.
- **T002** Ship portable schema with all mappings closed, typed config loader and fixed native route table. Check natives relative to the selected config file; empty layers valid for init. Keep Ajv/type semantics aligned with the actual YAML parser and use existing runtime packages only.
- **T003** Implement positive native route closure from existing reader/manifest contracts. Capture accepted bytes via verified handles and reject or safely capture every transitive path, directory member and recursively referenced local data. Keep portable logical identity separate from physical snapshot and do not fetch or parse remote URLs.
- **T004** Prove containment at actual consumption: nested references resolving safely inside vs escaping, relative parent inside vs outside, ambiguous directories, symlink/parent swap after validation, special files, restored or missing selection, external schema and scoped native cwd. Preserve protected sentinels. Unsupported indirection must name the route/form before IO.

## Activity Log

- 2026-12-01T16:02:52Z – codex – shell_pid=654454 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Seventy focused tests, both typechecks, and build pass. All eleven shipped manifest examples captured. Native staged CTS, Skills and Tools operated fully offline. Selected filesystem/name and YAML diagnostics preserve legacy native rules.
- 2026-12-01T16:13:12Z – codex – shell_pid=654454 – Seventy focused tests, both typechecks, and build pass. All eleven shipped manifest examples captured. Native staged CTS, Skills and Tools operated fully offline. Selected filesystem/name and YAML diagnostics preserve legacy native rules.
- 2026-12-01T16:13:15Z – codex – shell_pid=665789 – Started review via action command
- 2026-12-01T16:13:53Z – user – shell_pid=665789 – Independent exact archive reproduced all 27 new tests and verified scope. Native skprofile file selection and ignored mixin composition preserved, scoped diagnostics corrected. Eleven existing manifest captures and real CTS, Skills and Tools proofs pass.
