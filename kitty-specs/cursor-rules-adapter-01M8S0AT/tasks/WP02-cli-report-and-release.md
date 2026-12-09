---
work_package_id: WP02
title: Publish the offline CLI and deterministic report fixtures
dependencies:
- WP01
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
planning_base_branch: feat/wave-3-153
merge_target_branch: feat/wave-3-153
branch_strategy: Planning artifacts for this mission were generated on feat/wave-3-153. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/wave-3-153 unless the human explicitly redirects the landing branch.
subtasks:
- T005
- T006
- T007
- T008
- T009
history: []
agent_profile: node-norris
authoritative_surface: src/cli/index.ts
create_intent:
- tests/cursor-rules/cli.test.ts
- examples/cursor-rules/rules/always.mdc
- examples/cursor-rules/rules/manual.mdc
- examples/cursor-rules/rules/nested/bad-globs.mdc
- examples/cursor-rules/rules/ignored.md
- fixtures/report/cursor-rules.json
- fixtures/report/cursor-rules.md
- fixtures/report/cursor-rules.junit.xml
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- src/cli/index.ts
- src/cli/report/static.ts
- src/core/report/authority.ts
- tests/cursor-rules/cli.test.ts
- examples/cursor-rules/rules/always.mdc
- examples/cursor-rules/rules/manual.mdc
- examples/cursor-rules/rules/nested/bad-globs.mdc
- examples/cursor-rules/rules/ignored.md
- scripts/generate-report-fixtures.mts
- fixtures/report/cursor-rules.json
- fixtures/report/cursor-rules.md
- fixtures/report/cursor-rules.junit.xml
- fixtures/report/merged/stack.json
- fixtures/report/merged/stack.junit.xml
- tests/report/binding-cli.test.ts
- tests/report/release-contract.test.ts
- tests/report/markdown-integration.test.ts
- tests/report/merge.test.ts
- tests/report/merge-release.test.ts
- site/src/content/docs/reference/cli.md
- CHANGELOG.md
tags: []
agent: "codex"
shell_pid: "606431"
---

# Publish native and report evidence

- **T005.** With approved WP01 in the lane, red-test `muster cursor-rules check <directory>` for 0/1/2, human and JSON, warnings, errors and all types; produce the four declared examples and fail explicitly for inappropriate report output inside input as #149 does.
- **T006.** Use #149's directory command/report seam and shared static projection. Bind one actual file case/type per candidate, portable source/path and finding IDs, one correct canonical rubric authority digest and documented help anchors. Test clean/empty/execution-error separately, redacted filenames, no unconsumed artifact or invented static work. Native output/status must match with and without --report. A secret-like nonce solely inside a malformed glob must be quoted in the native diagnostic and absent from JSON/Markdown/JUnit, including catalogs and measurements. Do not add a core import of the adapter or change frozen schema.
- **T007.** Add a real source recipe; generate standalone report JSON, Markdown and JUnit and then both merged stack files via actual generators. Record 14-source red/green checks for counts, rule set and package contents. Update only the existing exact test expectations tied to source inventory; run release proof on a non-placeholder installed version if relevant. Compare every preexisting standalone artifact and historical negative fixture byte.
- **T008.** Document default root selection (explicit directory required), vendor scope, warning-only semantics, error diagnostics and cwd-safe checkout examples. Exercise the examples in a credential-free environment, before and after compilation, and run site build.
- **T009.** Repeat generation at separate physical roots, check UTF-16 order, native/report deterministic digests, offline suite/coverage, strict source and tests, canonical citation/register checks, package and independent parity controls. Freeze exact paths/evidence and request independent review.

## Activity Log

- 2026-12-01T14:42:39Z – codex – shell_pid=597772 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Both strict checks and canonical gates passed. Exact red for absent command, native and shareable privacy controls, and repeated fixtures byte-identical across two roots. Full and packaging checks running separately.
- 2026-12-01T14:46:29Z – codex – shell_pid=597772 – Both strict checks and canonical gates passed. Exact red for absent command, native and shareable privacy controls, and repeated fixtures byte-identical across two roots. Full and packaging checks running separately.
- 2026-12-01T14:46:32Z – codex – shell_pid=606431 – Started review via action command
