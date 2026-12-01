---
work_package_id: WP03
title: Discover repository inputs and write native static manifests
dependencies:
- WP01
requirement_refs:
- FR-001
- FR-007
- FR-008
- C-001
- C-002
- NFR-001
tracker_refs: []
planning_base_branch: feat/wave-4-155
merge_target_branch: feat/wave-4-155
branch_strategy: Planning artifacts for this mission were generated on feat/wave-4-155. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/wave-4-155 unless the human explicitly redirects the landing branch.
subtasks:
- T010
- T011
- T012
- T013
history: []
agent_profile: node-norris
authoritative_surface: src/cli/repo-init.ts
create_intent:
- src/cli/repo-init.ts
- tests/repo/init.test.ts
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- src/cli/repo-init.ts
- tests/repo/init.test.ts
tags: []
agent: "codex"
shell_pid: "683074"
---

# Discover repository inputs and write native static manifests

- **T010** Start with native-valid nested CTS/Skills/Tools files. Reverse enumeration order in a different path, include existing handwritten manifest, duplicate names, ignored dirs, links, incomplete SOP/memory and a sentinel endpoint. Assert file set, stable bytes, named discovery ambiguity and zero credential access.
- **T011** Implement deterministic noninteractive inventory and explicit filename/dir rules from contracts/files.md. Generate only measured native strict/static templates; prefer existing manifest and direct check where supported, never invent behavioral cases. Output config references relative paths using fixed selected root.
- **T012** Preflight all targets; exclusive no-replace create and config-last publication. Test second init leaves bytes and mtimes identical, pre-existing config no-op, foreign target/alias protected, zero population, partial failure after the first manifest and simultaneous invocations; even when another process changes a created object, preserve its bytes, publish no dangling config, and clean up only still-owned files.
- **T013** Hand the init function and help text to WP04 for registration. Exercise generated manifests via existing native cli commands independently of run.

## Activity Log

- 2026-12-01T16:47:08Z – codex – shell_pid=670255 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Delegated freeze includes only initializer and tests. Forty repo tests, six real static native invocations, strict production and test checks, build and both rubric validators passed. Collision, retry and owned rollback controls passed.
- 2026-12-01T16:51:27Z – codex – shell_pid=670255 – Delegated freeze includes only initializer and tests. Forty repo tests, six real static native invocations, strict production and test checks, build and both rubric validators passed. Collision, retry and owned rollback controls passed.
- 2026-12-01T16:51:30Z – codex – shell_pid=676552 – Started review via action command
- 2026-12-01T16:51:59Z – codex – shell_pid=676552 – Moved to planned
- 2026-12-01T16:52:02Z – codex – shell_pid=678256 – Started implementation via action command

- 2026-11-30 · delegated implementer · Delegated correction matches passive and behavioral A2A codecs, plus established native readers that do not treat a filename extension as a format. Fifty-three focused repo tests pass. No custody rule changed.
- 2026-12-01T16:54:58Z – codex – shell_pid=678256 – Delegated correction matches passive and behavioral A2A codecs, plus established native readers that do not treat a filename extension as a format. Fifty-three focused repo tests pass. No custody rule changed.
- 2026-12-01T16:55:01Z – codex – shell_pid=683074 – Started review via action command
- 2026-12-01T16:55:29Z – user – shell_pid=683074 – Exact 666f472 independently passed 26 init tests; 53 focused, strict types, build and rubric by author. Native codec alignment confirmed for A2A and decoder groups. In-process rollback preserves intervening edits; document hard-kill lock recovery.
