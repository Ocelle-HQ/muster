---
work_package_id: WP01
title: Document and implement offline Claude subagent directory checks
dependencies: []
requirement_refs:
- FR-001
- FR-002
- FR-003
- FR-004
- NFR-001
- C-001
- C-002
tracker_refs: []
planning_base_branch: feat/claude-subagent-adapter
merge_target_branch: feat/claude-subagent-adapter
branch_strategy: Planning artifacts for this mission were generated on feat/claude-subagent-adapter. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/claude-subagent-adapter unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
- T004
- T005
history: []
agent_profile: node-norris
authoritative_surface: src/adapters/claude-subagent/index.ts
create_intent:
- src/adapters/claude-subagent/index.ts
- tests/claude-subagent/static.test.ts
- docs/rubric/claude-subagent.md
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- src/adapters/claude-subagent/index.ts
- tests/claude-subagent/static.test.ts
- docs/rubric/claude-subagent.md
- docs/rubric/index.md
- docs/rubric/recorded-gaps.md
- site/src/content/docs/rubric/index.md
- site/src/content/docs/rubric/recorded-gaps.md
tags: []
agent: "codex"
shell_pid: "389235"
---

# WP01

- **T001.** Confirm current source version/fetch evidence and rerun the real tracked own-tree YAML probe. Write red test fixtures against the adapter contract and preserve the first failing command/output. Once entry point exists, validate the semantic red per originating rule so evidence is more than a missing module.
- **T002.** Write canonical rubric, distinct vendor-documentation citation handling in the index, and drift gap with the existing site mirrors. Record the 17 repository warning locations. Pair each checker rule with passing and failing fixtures.
- **T003.** Implement local regular-file discovery and deterministic YAML/frontmatter, name, optional enum and unknown-key checks. Keep policy provenance and vendor limitations in rule metadata. No changes inside core or CLI.
- **T004.** Implement exact duplicate grouping and tests for relative path ordering, scope, errors, safe input decoding, and own-tree expected results. Include synthetic file fixtures inline in the test file and create temporary directories per run.
- **T005.** Run focused suite, day-of-implementation own-tree proof, typechecks and docs checks. Hand back exact scope, red/green outputs and proof of unchanged agent metadata. Independent reviewer validates rule assertions, no network/CLI side effects and observed warnings.

## Activity Log

- 2026-12-01T08:46:32Z – codex – shell_pid=384279 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Offline checker and dated rubric implemented. Initial stub failed 27 tests; final static, citation and register checks pass all 60. Both typechecks, canonical docs checks, and 21-page site build pass. Direct own-tree scan found 21 agents, zero errors and 17 documented metadata warnings. Exact register test updated for RG-013 by scoped allowance. CLI and report wiring remain in WP02.
- 2026-12-01T08:53:24Z – codex – shell_pid=384279 – Offline checker and dated rubric implemented. Initial stub failed 27 tests; final static, citation and register checks pass all 60. Both typechecks, canonical docs checks, and 21-page site build pass. Direct own-tree scan found 21 agents, zero errors and 17 documented metadata warnings. Exact register test updated for RG-013 by scoped allowance. CLI and report wiring remain in WP02.
- 2026-12-01T08:53:26Z – codex – shell_pid=389235 – Started review via action command
