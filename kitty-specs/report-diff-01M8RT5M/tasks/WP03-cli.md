---
work_package_id: WP03
title: Expose and verify offline report diff
dependencies:
- WP02
requirement_refs:
- FR-001
- FR-002
- FR-003
- FR-004
- FR-005
- FR-006
- C-001
- NFR-001
tracker_refs: []
planning_base_branch: feat/wave-2-151
merge_target_branch: feat/wave-2-151
branch_strategy: Planning artifacts for this mission were generated on feat/wave-2-151. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/wave-2-151 unless the human explicitly redirects the landing branch.
subtasks:
- T007
- T008
- T009
history: []
agent_profile: node-norris
authoritative_surface: src/cli/report/diff.ts
create_intent:
- src/cli/report/diff.ts
- tests/report/diff-cli.test.ts
- docs/guides/report-diff.md
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- src/cli/index.ts
- src/cli/report/merge.ts
- src/cli/report/diff.ts
- tests/report/diff-cli.test.ts
- docs/guides/report-diff.md
- site/src/content/docs/reference/cli.md
- CHANGELOG.md
tags: []
agent: "codex"
shell_pid: "568630"
---

# Expose and verify offline report diff

- **T007.** Reuse existing local file/merge-directory validation and ignored-file policy through narrowly exported read-only seams. Keep ordinary merge discovery/writes unchanged. Wire report diff arguments and flags. No new writer or provider factory. Both sides fully validate before output.
- **T008.** Implement human and JSON rendering with stable row identities and reasons, plus exits 0/1/2 and strict mode. Test equivalent files/directories, source case order round-trips, partial/malformed inputs, duplicate IDs and actionable safe diagnostics. Ensure no endpoints, credential lookup, input mutations or outputs aside from streams.
- **T009.** Document actual comparability, MDE assumptions, model omission, known scope, exits and offline example. Run examples verbatim, both strict compilers, focused/legacy, build, site, full suite and canonical checks. Hand back exact paths, commands, measurements, confirmed directions and unresolved provenance limitations.

## Activity Log

- 2026-12-01T13:15:22Z – codex – shell_pid=550267 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Twenty dedicated comparison tests and both strict TypeScript checks pass. Real offline Behave input exercises descriptive pairing and strict exit. Identical total new/fixed finding results, stable source ordering and duplicate validation are covered. Existing saved merge and Skills process outputs match the base.
- 2026-12-01T13:21:17Z – codex – shell_pid=550267 – Twenty dedicated comparison tests and both strict TypeScript checks pass. Real offline Behave input exercises descriptive pairing and strict exit. Identical total new/fixed finding results, stable source ordering and duplicate validation are covered. Existing saved merge and Skills process outputs match the base.
- 2026-12-01T13:21:20Z – codex – shell_pid=560696 – Started review via action command
- 2026-12-01T13:22:21Z – codex – shell_pid=560696 – Moved to planned
- 2026-12-01T13:22:25Z – codex – shell_pid=563503 – Started implementation via action command

- 2026-11-30 · delegated implementer · The original schema-valid URL and credential control now reveals neither in either format. Stable aliases preserve internal pairing and safe output. Targeted coverage passed 125 tests, both typechecks, build and canonical gates. Native merge artifacts remain byte-identical.
- 2026-12-01T13:27:09Z – codex – shell_pid=563503 – The original schema-valid URL and credential control now reveals neither in either format. Stable aliases preserve internal pairing and safe output. Targeted coverage passed 125 tests, both typechecks, build and canonical gates. Native merge artifacts remain byte-identical.
- 2026-12-01T13:27:12Z – codex – shell_pid=568630 – Started review via action command
