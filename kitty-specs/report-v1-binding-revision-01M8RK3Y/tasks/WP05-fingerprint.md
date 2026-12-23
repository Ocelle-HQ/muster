---
work_package_id: WP05
title: Implement path-bound occurrence fingerprints
dependencies:
- WP01
requirement_refs:
- FR-006
- NFR-001
tracker_refs: []
planning_base_branch: feat/report-v1-binding
merge_target_branch: feat/report-v1-binding
branch_strategy: Planning artifacts for this mission were generated on feat/report-v1-binding. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/report-v1-binding unless the human explicitly redirects the landing branch.
subtasks:
- T013
- T014
- T015
history: []
agent_profile: node-norris
authoritative_surface: src/cli/report/static.ts
create_intent:
- tests/report/finding-identity.test.ts
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- src/cli/report/static.ts
- tests/report/static-projections.test.ts
- tests/report/finding-identity.test.ts
tags: []
agent: "codex"
shell_pid: "445836"
---

# Implement path-bound occurrence fingerprints

- **T013** Reproduce the baseline limitation at this scope with a focused offline control, record exact observed inputs and outputs, and check contract and source preconditions.
- **T014** Implement the exact fingerprint tuple and per-key ordinal. Remove mutable display/region/severity/native indexes from identity, including MCP unnamed tools index in logical member, preserve diagnostic locations. Demonstrate heartbeat line insertion vs path rename, duplicates and deletion, sibling reordering, distinct case/suite fallback and protected identity. Share any required new projection inputs with WP06.
- **T015** Demonstrate the corrected green and a relevant targeted mutation, run typechecks and applicable existing tests; hand back exact modified paths and observed results. Leave integration and remote actions to orchestration.

## Activity Log

- 2026-12-01T11:22:55Z – codex – shell_pid=440054 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Heartbeat insertion and deletion controls failed on baseline. Restoring region in a mutation failed the line-stability test. Forty-one focused tests and both strict typechecks passed. Native heartbeat stdout, stderr and status match baseline. Existing diagnostic display locations are preserved; WP06 passes projected source and ID context.
- 2026-12-01T11:28:09Z – codex – shell_pid=440054 – Heartbeat insertion and deletion controls failed on baseline. Restoring region in a mutation failed the line-stability test. Forty-one focused tests and both strict typechecks passed. Native heartbeat stdout, stderr and status match baseline. Existing diagnostic display locations are preserved; WP06 passes projected source and ID context.
- 2026-12-01T11:28:11Z – codex – shell_pid=443356 – Started review via action command
- 2026-12-01T11:29:23Z – codex – shell_pid=443356 – Moved to planned
- 2026-12-01T11:29:26Z – codex – shell_pid=445022 – Started implementation via action command

- 2026-11-30 · delegated implementer · Red verified same-rule missing-section reassignment. Allowlisted overview/tools discriminators keep the remaining section identity, preserve display and privacy. Thirty-one focused tests and strict test types pass.
- 2026-12-01T11:30:31Z – codex – shell_pid=445022 – Red verified same-rule missing-section reassignment. Allowlisted overview/tools discriminators keep the remaining section identity, preserve display and privacy. Thirty-one focused tests and strict test types pass.
- 2026-12-01T11:30:33Z – codex – shell_pid=445836 – Started review via action command
- 2026-12-01T11:31:14Z – user – shell_pid=445836 – Independent exact 71d1046 review approves. Allowlisted native section names keep the remaining missing finding stable. Red-first sequence and 31 focused tests pass. Prior exact tuple, native bytes, renamed paths, line insertion, duplicates and privacy tests remain intact.
