---
work_package_id: WP01
title: Parse, match and evaluate external policies
dependencies: []
requirement_refs:
- FR-001
- FR-002
- FR-003
- FR-004
- NFR-001
tracker_refs: []
planning_base_branch: feat/wave-2-147
merge_target_branch: feat/wave-2-147
branch_strategy: Planning artifacts for this mission were generated on feat/wave-2-147. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/wave-2-147 unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
- T004
history: []
agent_profile: node-norris
authoritative_surface: src/core/report/finding-policy.ts
create_intent:
- src/core/report/finding-policy.ts
- tests/report/finding-policy.test.ts
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- src/core/report/finding-policy.ts
- src/cli/report/static.ts
- tests/report/finding-policy.test.ts
tags: []
agent: "codex"
shell_pid: "509357"
---

# Parse, match and evaluate external policies

- **T001** Prove the current baseline limitation, fingerprint tuple and minimum Node runtime; pin known existing hashes in the compatibility control.
- **T002** Implement strict JSON/YAML shapes, shared scheme constant, real-date checks and component glob matching from contracts/policy.md. Use the existing yaml dependency.
- **T003** Build a pure evaluator accepting explicit date, eligible/excluded occurrences and residual verdict. Return annotations, stale diagnostics, exact survivors and gate exit. Detect malformed selectors, overlap including mixed eligibility, and compound baseline+waiver without double counting.
- **T004** Run fixed-date matrix including root ** matches, nested separators, boundary dates, malformed types, known prohibited vs unknown fingerprint, duplicate selectors, stale + new and resolution of one occurrence without changing any fingerprints.

## Activity Log

- 2026-12-01T12:50:11Z – codex – shell_pid=494643 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Nineteen focused checks pass, including the existing RFC fingerprint and exit attribution controls. Missing evaluator and unchanged-gate mutations reproduced red. Broader checks are running separately.
- 2026-12-01T12:56:35Z – codex – shell_pid=494643 – Nineteen focused checks pass, including the existing RFC fingerprint and exit attribution controls. Missing evaluator and unchanged-gate mutations reproduced red. Broader checks are running separately.
- 2026-12-01T12:56:38Z – codex – shell_pid=509357 – Started review via action command
- 2026-12-01T12:58:48Z – user – shell_pid=509357 – Independent exact-commit check passed 19 tests. The native RFC finding retained its fingerprint. Verified strict formats, anchored glob, expiry, overlap, compound gating, stale entries and excluded behavioral or errored rows. Broader implementation proof passed 64 tests, both typechecks, build and canonical gates.
