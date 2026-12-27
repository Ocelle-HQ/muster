---
work_package_id: WP04
title: Run layers sequentially and publish their native reports
dependencies:
- WP02
- WP03
requirement_refs:
- FR-001
- FR-002
- FR-003
- FR-004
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
- T014
- T015
- T016
- T017
history: []
agent_profile: node-norris
authoritative_surface: src/cli/repo-run.ts
create_intent:
- src/cli/repo-run.ts
- tests/repo/run.test.ts
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- src/cli/repo-run.ts
- src/cli/index.ts
- tests/repo/run.test.ts
- docs/rubric/recorded-gaps.md
tags: []
agent: "codex"
shell_pid: "690793"
---

# Run layers sequentially and publish their native reports

- **T014** Red-first on stale output reuse, child operational error followed by success, report writer failure despite native success and a waived gate whose effective status differs from its side report.
- **T015** Register init and run from their reviewed modules, with --config and --report on run only. Validate config upfront, dispatch in stable layer-key order, capture per-layer effective statuses and native evidence. Continue through admitted layers including after errors; never treat an absent native result or unreachable file as passed.
- **T016** Use one fresh run directory, ordinary locked per-layer report files, coalescence-safe unique native basenames and the existing pure merge. Reject aliases with checked directories/files; no ambient discovery, previous reports, fabricated case or incomplete aggregate. Persist and verify exactly one merged file for complete cohorts. Handle zero inputs and conflicting metadata explicitly.
- **T017** Exercise public CLI process max vs native merge using fixed fixtures under independent roots, 0/1/2, operational empty-case v1/counts, no overwrite of existing content, concurrent runs and no cross-call configuration leakage. Retain native IDs and bytes for standalone inputs, legitimate merge qualification, and ordinary direct command behavior.

## Activity Log

- 2026-12-01T16:55:32Z – codex – shell_pid=683967 – Started implementation via action command

- 2026-11-30 · delegated implementer · Delegated freeze passed 130 focused assertions, strict checks, build and rubric. Compiled executable red-to-green on native reentry cycle, offline SOP native opaque basename, nested report source and stale/concurrent cohorts. Added allowances restricted to reviewed schema warning patch, enumeration observation and initialized dispatcher seam.
- 2026-12-01T17:05:39Z – codex – shell_pid=683967 – Delegated freeze passed 130 focused assertions, strict checks, build and rubric. Compiled executable red-to-green on native reentry cycle, offline SOP native opaque basename, nested report source and stale/concurrent cohorts. Added allowances restricted to reviewed schema warning patch, enumeration observation and initialized dispatcher seam.
- 2026-12-01T17:05:42Z – codex – shell_pid=690793 – Started review via action command
- 2026-12-01T17:06:11Z – user – shell_pid=690793 – Two independent reviews clear exact 0a5b441. Each reran all 13 run tests, native and compiled executable controls, opaque SOP basename, invalid enumeration, stale/concurrent cohorts, failure continuation, native waiver/exits and output cleanliness. 130 focused, strict, build and rubric by author.
