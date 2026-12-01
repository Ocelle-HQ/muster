---
work_package_id: WP01
title: Classify RFC-1-invalid crosslayer persona input as an execution error
dependencies: []
requirement_refs:
- FR-001
- FR-002
- FR-003
- C-001
- NFR-001
tracker_refs: []
planning_base_branch: feat/crosslayer-invalid-persona-exit
merge_target_branch: feat/crosslayer-invalid-persona-exit
branch_strategy: Planning artifacts for this mission were generated on feat/crosslayer-invalid-persona-exit. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/crosslayer-invalid-persona-exit unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
- T004
history: []
agent_profile: node-norris
authoritative_surface: src/crosslayer/manifest-runner.ts
create_intent: []
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- src/crosslayer/composition.ts
- src/crosslayer/manifest-runner.ts
- src/cli/index.ts
- tests/crosslayer/integration/crosslayer-suite.test.ts
- tests/unit/cli.test.ts
- site/src/content/docs/reference/cli.md
- CHANGELOG.md
tags: []
agent: "codex"
shell_pid: "317641"
---
# WP01

- **T001.** Confirm current-main red with the benign fixture missing only voice; save six raw baseline triples for clean, invalid and invalid-then-clean in both modes. Keep setup in scratch. Include an ordinary graded failure as a null control. Read the spec, contract and shared-file rule first.
- **T002.** Raise a specific resolver error for strict error violations only; preserve the field/section diagnostic and shared runner layering. Rethrow only this type before pushing per-case evidence. Route through existing CLI fatal handling, including correct precedence over the existing no-endpoint fallback. Avoid altering paths, grades, skipped cases or all-case preflight. Update runner docstrings.
- **T003.** Assert true typed rejection through public runner(s), exact human/JSON fatal semantics and existing optional side-report contract (exit 2, empty case list, zero counts and “Execution stopped before grading”). Directly prove dispatch stops at an invalid selected case in a multi-case input; retain unrelated error continuation, legitimate skip, clean and graded-failure controls. Run a temporary rethrow-bypass mutation which returns 1 for the benign invalid case and verify restored green. No live endpoint or path-boundary probe.
- **T004.** Record the scoped user-visible change in the CLI guide and changelog. Run focused composition/runner/CLI tests, strict production and test typechecks, build and built-bin smoke with harmless fixture inputs; orchestrator owns full hosted CI/coverage and confirms actual integrated revision. Hand back stats, statuses, paths and retained behavior.

## Activity Log

- 2026-11-30T23:56:51Z – codex – shell_pid=308523 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Both native modes preserve valid and ordinary grading byte parity. Invalid RFC-1 voice error aborts with exit 2, empty stdout and zero-count fatal v1 summary. Scratch mutation restores three expected failures. 239 focused tests, strict types, build and canonical gates passed.
- 2026-12-01T00:01:49Z – codex – shell_pid=308523 – Both native modes preserve valid and ordinary grading byte parity. Invalid RFC-1 voice error aborts with exit 2, empty stdout and zero-count fatal v1 summary. Scratch mutation restores three expected failures. 239 focused tests, strict types, build and canonical gates passed.
- 2026-12-01T00:01:51Z – codex – shell_pid=317641 – Started review via action command
