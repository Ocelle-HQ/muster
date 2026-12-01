---
work_package_id: WP02
title: Publish cassette migration and operator guide
dependencies:
- WP01
requirement_refs:
- FR-003
- FR-004
- FR-005
- NFR-001
- C-001
tracker_refs: []
planning_base_branch: feat/cassette-fixture-migration-and-docs
merge_target_branch: feat/cassette-fixture-migration-and-docs
branch_strategy: Planning artifacts for this mission were generated on feat/cassette-fixture-migration-and-docs. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/cassette-fixture-migration-and-docs unless the human explicitly redirects the landing branch.
subtasks:
- T005
- T006
- T007
- T008
history: []
agent_profile: node-norris
authoritative_surface: docs/guides/cassette-migration.md
create_intent:
- docs/guides/cassette-migration.md
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- docs/guides/cassette-migration.md
- docs/rubric/index.md
- docs/rubric/recorded-gaps.md
tags: []
agent: "codex"
shell_pid: "311733"
---

# WP02

Own new docs/guides/cassette-migration.md and existing docs/rubric/index.md; docs/rubric/recorded-gaps.md only for evidenced unresolved behavior. Keep the existing format and adapter guides as linked technical sources. No product or CLI edits.

- T005. Publish the decision criterion and table resolving all nine named helpers with exact paths, including mixed-use cases, evidence and retained scriptedClient. Include a glossary under a stable heading with VCR terminology, request hash, ordinal, staleness vs conformance failure, modes and replayed:true.
- T006. Give reproducible record and replay examples with prerequisites and fresh scratch paths; explain true live recording without claiming it was performed. Independently execute every displayed command verbatim with an explicitly identified injected synthetic endpoint/transport for record, no network/credentials for replay. Verify selective renewal, unaffected sibling bytes and consistent index; describe limitations for actual CLI filter support and write-once directories.
- T007. Document both honesty caveats, secret/URL exclusions, NI-001, 2 MiB limit and 2000 ms invariant budget. Link from rubric index, classify genuine unresolved behavior in register where appropriate. Run citation and register scripts and inspect all new fixture bytes if any.
- T008. Measure matching baseline/candidate full suite elapsed time and invariant timing under comparable conditions, compare warmed repeated samples if noisy. Run both typechecks, build, full tests and coverage. Report provenance, counts, timing, doc-test commands/exit statuses and open items. Hosted Sonar requires evidence on actual PR head.

## Activity Log

- 2026-11-30T23:50:42Z – codex – shell_pid=291712 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Verbatim guide blocks ran against a controlled scripted provider and offline replay. Three identical outputs with sockets denied. Sibling and index preserved; full suite 2661 passed with three skips, invariants 21 passed, both strict checks, build and canonical gates passed.
- 2026-11-30T23:58:10Z – codex – shell_pid=291712 – Verbatim guide blocks ran against a controlled scripted provider and offline replay. Three identical outputs with sockets denied. Sibling and index preserved; full suite 2661 passed with three skips, invariants 21 passed, both strict checks, build and canonical gates passed.
- 2026-11-30T23:58:12Z – codex – shell_pid=311733 – Started review via action command
