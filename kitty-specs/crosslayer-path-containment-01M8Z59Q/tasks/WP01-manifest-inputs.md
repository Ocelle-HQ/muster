---
work_package_id: WP01
title: Enforce manifest-relative case and fixture containment
dependencies: []
requirement_refs:
- FR-001
- FR-002
- FR-003
- NFR-001
- C-001
tracker_refs: []
planning_base_branch: feat/crosslayer-path-containment
merge_target_branch: feat/crosslayer-path-containment
branch_strategy: Planning artifacts for this mission were generated on feat/crosslayer-path-containment. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/crosslayer-path-containment unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
- T004
history: []
agent_profile: node-norris
authoritative_surface: src/crosslayer/manifest-runner.ts
create_intent:
- src/crosslayer/manifest-input.ts
- tests/crosslayer/unit/manifest-input.test.ts
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- src/crosslayer/manifest-input.ts
- src/crosslayer/manifest-runner.ts
- src/crosslayer/composition.ts
- src/cli/request-plan.ts
- tests/crosslayer/unit/manifest-input.test.ts
tags: []
agent: "codex"
shell_pid: "44967"
---
# Enforce the manifest boundary

- T001. Read current normal, missing, filtered, dry-run and report observation paths. Add normal nested-file controls and injected closed-policy decisions with a read spy. Use Node posix and win32 path implementations; no exploit reproduction or physical off-root fixtures.
- T002. Centralize logical + physical decision for relative case and fixture references. Keep deliberately absolute inputs and logical output identities. Bind metadata/approved bytes to actual content consumption and preserve ordinary missing-file handling.
- T003. Thread approved reader/data across the selected manifest cases and actual planning callback. Preserve default direct composition and nested RFC rules. Assert refused case/fixture reads cannot execute a grader or produce candidate evidence. Verify hash from actually consumed in-root bytes with existing report observer.
- T004. Run focused benign controls, valid native static sample and plan/dry-run controls, typechecks/build and canonical citation gates. Record host-native versus Windows lexical coverage explicitly. Submit exact changed files and diagnostics for review; obtain an explicit allowance before any newly required citation-only file edit.

## Activity Log

- 2026-12-03T23:57:21Z – codex – shell_pid=40764 – Assigned agent via action command

- 2026-12-04 · delegated implementer · Focused manifest input and benign binding tests passed. Production and test typechecks, build, and the canonical rubric validators passed. Windows path semantics covered with Node win32 path rules.
- 2026-12-04T00:02:24Z – codex – shell_pid=40764 – Focused manifest input and benign binding tests passed. Production and test typechecks, build, and the canonical rubric validators passed. Windows path semantics covered with Node win32 path rules.
- 2026-12-04T00:02:28Z – codex – shell_pid=42638 – Started review via action command
- 2026-12-04T00:04:05Z – codex – shell_pid=42638 – Moved to planned
- 2026-12-04T00:04:11Z – codex – shell_pid=44186 – Started implementation via action command

- 2026-12-04 · delegated implementer · Ten focused tests passed. Ordinary ENOTDIR retains per-case treatment and the planner diagnostic. A previously approved path still fails closed when it changes. Both typechecks passed.
- 2026-12-04T00:05:43Z – codex – shell_pid=44186 – Ten focused tests passed. Ordinary ENOTDIR retains per-case treatment and the planner diagnostic. A previously approved path still fails closed when it changes. Both typechecks passed.
- 2026-12-04T00:05:47Z – codex – shell_pid=44967 – Started review via action command
