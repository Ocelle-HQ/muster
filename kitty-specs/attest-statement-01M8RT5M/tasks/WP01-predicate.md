---
work_package_id: WP01
title: Define the report attestation predicate and statement
dependencies: []
requirement_refs:
- FR-002
- FR-003
- FR-004
- NFR-001
- C-001
tracker_refs: []
planning_base_branch: feat/wave-2-148
merge_target_branch: feat/wave-2-148
branch_strategy: Planning artifacts for this mission were generated on feat/wave-2-148. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/wave-2-148 unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
- T004
history: []
agent_profile: node-norris
authoritative_surface: schemas/attestation-report-v1.json
create_intent:
- schemas/attestation-report-v1.json
- src/core/report/attestation.ts
- tests/report/attestation.test.ts
- tests/report/fixtures/attestation-statement-v1.json
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- schemas/attestation-report-v1.json
- src/core/report/attestation.ts
- tests/report/attestation.test.ts
- tests/report/fixtures/attestation-statement-v1.json
tags: []
agent: "codex"
shell_pid: "505676"
---
# Define the report attestation predicate and statement

- T001. Pin source, probe the shipped validator using benign historical, current and genuine merged fixtures; preserve baseline real byte digest. Write red assertions for missing predicate support and predeclare expected envelope/summary results.
- T002. Implement the closed predicate schema, repeatable subject normalization, typed pure statement builder and canonical serialization per contracts/statement.md. No environmental, filesystem or signing metadata in output.
- T003. Validate independent golden with stock Draft 7 and Statement field assertions. Exercise all outcomes, unknown/known/mixed method truth table, missing suite producer identity, merged sources with different explicit models, partial rows and opt-in-absent model. Include two individually unknown suites with distinct observed execution methods and a partial live suite plus a declared static suite; the report method is mixed in both. Assert sorted subjects, duplicate policy and malformed input grammar.
- T004. Prove whitespace input comparison, same digest under subject permutation and distinct report vs subject digest; retain targeted scratch mutation receipts. Hand off frozen builder and schema layout.

## Activity Log

- 2026-12-01T12:48:25Z – codex – shell_pid=492149 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Five focused checks pass. The original missing builder and a planted loss of cross-suite observed methods fail. Both typechecks and the build pass. Full coverage is running separately.
- 2026-12-01T12:54:56Z – codex – shell_pid=492149 – Five focused checks pass. The original missing builder and a planted loss of cross-suite observed methods fail. Both typechecks and the build pass. Full coverage is running separately.
- 2026-12-01T12:54:59Z – codex – shell_pid=505676 – Started review via action command
- 2026-12-01T12:57:03Z – user – shell_pid=505676 – Independent exact-commit review compared all four source files and reran five focused tests. Generated and schema-validated predicates for 15 shipped reports. Verified raw digest, error count, subject uniqueness, historical unknown and cross-suite mixed method.
