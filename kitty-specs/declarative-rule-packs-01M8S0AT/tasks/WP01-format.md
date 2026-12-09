---
work_package_id: WP01
title: Define and load declarative pack v1
dependencies: []
requirement_refs:
- FR-001
- C-001
- NFR-001
tracker_refs: []
planning_base_branch: feat/wave-3-152
merge_target_branch: feat/wave-3-152
branch_strategy: Planning artifacts for this mission were generated on feat/wave-3-152. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/wave-3-152 unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
history: []
agent_profile: node-norris
authoritative_surface: schemas/rule-pack-v1.json
create_intent:
- schemas/rule-pack-v1.json
- src/core/rule-pack/format.ts
- src/core/rule-pack/load.ts
- tests/rule-pack/format.test.ts
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- schemas/rule-pack-v1.json
- src/core/rule-pack/format.ts
- src/core/rule-pack/load.ts
- src/core/report/finding-policy.ts
- tests/rule-pack/format.test.ts
tags: []
agent: "codex"
shell_pid: "599937"
---

# Define and load declarative pack v1

- **T001** Build exact schema and typed declarative form. Red first missing citation, extra key, unknown matcher, malformed namespace and unsupported schema keyword.
- **T002** Load local extends graph with bounded whole-file reads, exact byte hashes and type-safe input observation callback. Test inherited IDs, duplicate definitions, repeated reference, attempted non-YAML paths, out-of-root paths, symlink rejection, unrelated file non-observation, graph cycle and limit errors with benign fixture files.
- **T003** Cross-check schema and loader against common controls, preserve existing #147 glob behavior and run both compilers.

## Activity Log

- 2026-12-01T14:36:37Z – codex – shell_pid=589697 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Thirty-eight focused tests and exact red before key validation. Local graph custody, digest and malformed controls pass. String keys avoid data loss while quoted numeric names remain valid.
- 2026-12-01T14:44:13Z – codex – shell_pid=589697 – Exact paired key collision rejected before conversion and quoted literal preserved. Thirty-eight tests and both compilers pass.
- 2026-12-01T14:44:15Z – codex – shell_pid=599937 – Started review via action command
- 2026-12-01T14:44:19Z – user – shell_pid=599937 – Independent exact archive reproduced 38 focused tests. Mixed string and nonstring map keys rejected before conversion, quoted numeric literal retained, YAML merge refused. Existing policy glob unchanged.
