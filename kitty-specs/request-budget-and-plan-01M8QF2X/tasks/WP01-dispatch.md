---
work_package_id: WP01
title: Per-invocation request accounting
dependencies: []
requirement_refs:
- FR-001
- NFR-001
tracker_refs: []
planning_base_branch: feat/request-budget-and-plan
merge_target_branch: feat/request-budget-and-plan
branch_strategy: Planning artifacts for this mission were generated on feat/request-budget-and-plan. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/request-budget-and-plan unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
history: []
agent_profile: node-norris
authoritative_surface: src/core/behavioral/request-budget.ts
create_intent:
- src/core/behavioral/request-budget.ts
- tests/behavioral/request-budget.test.ts
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- src/core/behavioral/request-budget.ts
- tests/behavioral/request-budget.test.ts
tags: []
agent: "codex"
shell_pid: "343471"
---

# WP01

- T001. Freeze observed client method signatures and response/redactor identity, including provider rejection and zero-boundary controls.
- T002. Implement one synchronous per-invocation admission primitive, named error, and method-preserving client decorators. Keep tool-result and tool-call dispatch mutually exclusive.
- T003. Prove exact N, failed admitted attempt, independently reset invocations, generic sender forwarding, genuine typed error and provider lookalike. Run core imports invariant and both typechecks.

## Activity Log

- 2026-12-01T00:19:39Z – codex – shell_pid=340347 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Missing module was red first. Exact-count and off-by-one controls, receiver, provider error and redactor identity, core imports and both strict typechecks passed. Scoped two files only, no provider calls.
- 2026-12-01T00:22:24Z – codex – shell_pid=340347 – Missing module was red first. Exact-count and off-by-one controls, receiver, provider error and redactor identity, core imports and both strict typechecks passed. Scoped two files only, no provider calls.
- 2026-12-01T00:22:26Z – codex – shell_pid=343471 – Started review via action command
- 2026-12-01T00:23:15Z – user – shell_pid=343471 – Independent exact product commit 61a5df1 passed 10 focused checks and synthetic concurrent zero/one admission, preserving delegate receiver, arguments, error object and redactor identity. Neither provider nor external state used.
