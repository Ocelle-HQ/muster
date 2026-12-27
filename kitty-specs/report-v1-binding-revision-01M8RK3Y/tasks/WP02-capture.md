---
work_package_id: WP02
title: Capture actual bytes and shipped authority
dependencies:
- WP01
requirement_refs:
- FR-002
- FR-004
- NFR-001
tracker_refs: []
planning_base_branch: feat/report-v1-binding
merge_target_branch: feat/report-v1-binding
branch_strategy: Planning artifacts for this mission were generated on feat/report-v1-binding. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/report-v1-binding unless the human explicitly redirects the landing branch.
subtasks:
- T004
- T005
- T006
history: []
agent_profile: node-norris
authoritative_surface: src/core/report/binding.ts
create_intent:
- src/core/report/binding.ts
- scripts/generate-report-authorities.mjs
- src/core/report/authority.ts
- tests/report/binding-capture.test.ts
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- src/core/report/binding.ts
- scripts/generate-report-authorities.mjs
- src/core/report/authority.ts
- package.json
- tests/report/binding-capture.test.ts
tags: []
agent: "codex"
shell_pid: "448299"
---

# Capture actual bytes and shipped authority

- **T004** Reproduce the baseline limitation at this scope with a focused offline control, record exact observed inputs and outputs, and check contract and source preconditions.
- **T005** Build per-invocation opt-in capture helpers for bytes already read. Test sync/async/error and concurrency using contracts/consumed-bytes.md. Compute actual authoritative rubric/spec/schema mapping in build, validate it independently from source content, ship via dist; support source-mode tests without runtime checkout dependence in installed package. Preserve existing build and release hooks, exports, files and dependencies. Keep full digest on malformed-but-completely-read bytes only.
- **T006** Demonstrate the corrected green and a relevant targeted mutation, run typechecks and applicable existing tests; hand back exact modified paths and observed results. Leave integration and remote actions to orchestration.

## Activity Log

- 2026-12-01T11:23:00Z – codex – shell_pid=440553 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Red missing capture seam and stale authority after a one-byte mutation, green 33 focused tests, types and packaged resolver. Real npm tarball installed offline in external consumer. Independently hashed source rubric and both schemas match the packaged authority even with a lookalike rubric in cwd.
- 2026-12-01T11:27:46Z – codex – shell_pid=440553 – Red missing capture seam and stale authority after a one-byte mutation, green 33 focused tests, types and packaged resolver. Real npm tarball installed offline in external consumer. Independently hashed source rubric and both schemas match the packaged authority even with a lookalike rubric in cwd.
- 2026-12-01T11:27:48Z – codex – shell_pid=442726 – Started review via action command
- 2026-12-01T11:28:42Z – codex – shell_pid=442726 – Moved to planned
- 2026-12-01T11:28:44Z – codex – shell_pid=444370 – Started implementation via action command

- 2026-11-30 · delegated implementer · Red reproduces root file bytes with post-read cwd identity. Active read path is frozen before open without normalizing native traversal; no-capture calls are unchanged. Twenty-one focused tests and both typechecks pass.
- 2026-12-01T11:30:43Z – codex – shell_pid=444370 – Red reproduces root file bytes with post-read cwd identity. Active read path is frozen before open without normalizing native traversal; no-capture calls are unchanged. Twenty-one focused tests and both typechecks pass.
- 2026-12-01T11:30:45Z – codex – shell_pid=446428 – Started review via action command
- 2026-12-01T11:31:42Z – codex – shell_pid=446428 – Moved to planned
- 2026-12-01T11:31:45Z – codex – shell_pid=447481 – Started implementation via action command

- 2026-11-30 · delegated implementer · Selective red reproduces native read identity normalization mismatch. Active async uses safe frozen raw path; synchonous, no-capture and Windows ambiguous forms preserve original native arguments. Observations omit ambiguous drive-relative/root-relative Forms. Twenty-one focused tests pass with one Windows-only skip; both strict checks pass.
- 2026-12-01T11:33:48Z – codex – shell_pid=447481 – Selective red reproduces native read identity normalization mismatch. Active async uses safe frozen raw path; synchonous, no-capture and Windows ambiguous forms preserve original native arguments. Observations omit ambiguous drive-relative/root-relative Forms. Twenty-one focused tests pass with one Windows-only skip; both strict checks pass.
- 2026-12-01T11:33:50Z – codex – shell_pid=448299 – Started review via action command
- 2026-12-01T11:34:38Z – user – shell_pid=448299 – Independent exact 19f9f3a review approved. Sync, async and direct capture preserve anchored access sequences and actual digests without reopening. Both prior blockers reproduced and closed; native/no-capture calls preserved. Exact Linux 21 pass and one Windows-only skip. Installed authority and concurrency proof retained. Ambiguous public IDs must remain opaque or omitted.
