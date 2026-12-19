---
work_package_id: WP02
title: Wire the offline Claude subagent directory command and static report
dependencies:
- WP01
requirement_refs:
- FR-005
- FR-006
- NFR-001
- C-001
- C-002
- SC-003
- C-003
- SC-002
tracker_refs: []
planning_base_branch: feat/claude-subagent-adapter
merge_target_branch: feat/claude-subagent-adapter
branch_strategy: Planning artifacts for this mission were generated on feat/claude-subagent-adapter.
  During /spec-kitty.implement this WP may branch from a dependency-specific base,
  but completed changes must merge back into feat/claude-subagent-adapter unless the
  human explicitly redirects the landing branch.
subtasks:
- T006
- T007
- T008
- T009
- T010
history: []
agent_profile: node-norris
authoritative_surface: src/cli/index.ts
create_intent:
- tests/claude-subagent/cli.test.ts
- examples/claude-subagent/agents/first.md
- examples/claude-subagent/agents/second.md
- fixtures/report/claude-subagent.json
- fixtures/report/claude-subagent.md
- fixtures/report/claude-subagent.junit.xml
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- src/adapters/claude-subagent/index.ts
- src/cli/index.ts
- src/cli/report/static.ts
- src/core/report/authority.ts
- tests/claude-subagent/cli.test.ts
- examples/claude-subagent/agents/first.md
- examples/claude-subagent/agents/second.md
- scripts/generate-report-fixtures.mts
- fixtures/report/claude-subagent.json
- fixtures/report/claude-subagent.md
- fixtures/report/claude-subagent.junit.xml
- fixtures/report/merged/stack.json
- fixtures/report/merged/stack.junit.xml
- tests/report/binding-cli.test.ts
- tests/report/merge.test.ts
- tests/report/merge-release.test.ts
- tests/report/release-contract.test.ts
- tests/report/markdown-integration.test.ts
- site/src/content/docs/reference/cli.md
- docs/guides/report-merge.md
- CHANGELOG.md
tags: []
agent: "codex"
shell_pid: "520476"
---

# WP02 — directory CLI and static report


- **T006.** Confirm WP01 overlay at approved base, #144 layer, exact historical fixture parity and required build-test identity. Prove missing command and external-directory EISDIR on the relevant pre-implementation route through real report identity. Record red-first outputs.
- **T007.** Wire public directory CLI and local recorder. Add one-case projection and rubric authority; verify portable location, warning/error/duplicate output and no schema/network. Validate external and fatal reports without directory-byte read or guessed manifest digest.
- **T008.** Add own-tree CLI control in existing discovered test suite. Prove zero errors/exact 17 roles warnings and that malformed/duplicate local definitions cause expected exit. Use scratch plants. Keep existing agent files, required check identities and prior report commands.
- **T009.** Generate this adapter's three golden formats, stack JSON/JUnit and exact updated matrix/group/merge expectations. Prove other fixtures and all historical native stdout/stderr/status controls unchanged. Update docs/CLI/changelog using final measured output.
- **T010.** Run scoped and offline full gates, canonical/site proofs, release-version report goldens, generator double-run byte parity and independent hand-back. No Git/hosted operation from implementer.

Use the existing observedDigest argument for the external directory inventory on every outcome. Use sibling report output in examples and document in-tree Markdown behavior.

## Activity Log

- 2026-12-01T12:50:28Z – codex – shell_pid=495589 – Started implementation via action command

- 2026-11-30 · delegated implementer · Unknown-command and directory-read failures reproduced before implementation. Own-tree checks, 102 focused tests, source quote checks and repeated goldens pass. Five pre-existing rubric line references were moved to the new offsets. Full suite queued separately.
- 2026-12-01T12:56:57Z – codex – shell_pid=495589 – Unknown-command and directory-read failures reproduced before implementation. Own-tree checks, 102 focused tests, source quote checks and repeated goldens pass. Five pre-existing rubric line references were moved to the new offsets. Full suite queued separately.
- 2026-12-01T12:57:00Z – codex – shell_pid=510691 – Started review via action command
- 2026-12-01T12:58:48Z – codex – shell_pid=510691 – Moved to planned
- 2026-12-01T12:58:51Z – codex – shell_pid=516725 – Started implementation via action command

- 2026-11-30 · delegated implementer · Independent review reproduced report self-ingestion. Candidate passes 103 focused tests including repeated root, relative descendants, symlink aliases, internal JSON/JUnit and sibling Markdown. New CLI behavior rejects only overlapping Markdown destinations.
- 2026-12-01T13:00:21Z – codex – shell_pid=516725 – Independent review reproduced report self-ingestion. Candidate passes 103 focused tests including repeated root, relative descendants, symlink aliases, internal JSON/JUnit and sibling Markdown. New CLI behavior rejects only overlapping Markdown destinations.
- 2026-12-01T13:00:23Z – codex – shell_pid=520476 – Started review via action command
