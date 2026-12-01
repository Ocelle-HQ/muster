---
work_package_id: WP02
title: Add confined report directory aggregation
dependencies:
- WP01
requirement_refs:
- FR-001
- FR-003
- FR-004
- FR-008
- FR-011
- C-001
- C-002
- C-003
- C-004
- C-006
- NFR-002
tracker_refs: []
planning_base_branch: feat/report-merge-aggregation
merge_target_branch: feat/report-merge-aggregation
branch_strategy: Planning artifacts for this mission were generated on feat/report-merge-aggregation. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/report-merge-aggregation unless the human explicitly redirects the landing branch.
subtasks:
- T005
- T006
- T007
- T008
agent: "codex"
history: []
agent_profile: node-norris
authoritative_surface: src/cli/report/merge.ts
create_intent:
- src/cli/report/merge.ts
- tests/report/merge-cli.test.ts
- docs/guides/report-merge.md
execution_mode: code_change
model: gpt-6.2-astra
owned_files:
- src/cli/report/merge.ts
- src/cli/index.ts
- tests/report/merge-cli.test.ts
- docs/guides/report-merge.md
role: implementer
tags: []
shell_pid: "126297"
---
# WP02 — Add confined report directory aggregation

Load node-norris and the approved spec, plan, merge contract and shared-file protocol. Independent review routes to reviewer-renata on gpt-6.2-astra. Work in the formally allocated lane. No Git/GitHub or status writes.

## T005

Register only report merge in the existing CLI builder, with positive json format choices and explicit --output filename. Preserve injected IO and process exit discipline. Default stdout contains only canonical bytes.

## T006

Discover top-level entries in canonical order, warn/ignore unrelated files and directories, strictly validate probable reports. Use an explicit malformed-vs-nonreport boundary. Enforce no-follow/confinement for input/output, source alias protection, exclusive temp publication, deterministic self-output exclusion and safe retry.

## T007

Exercise native exit 0/1/2, malformed/version diagnostics, preserved prior artifact, input/output symlinks, hard links, path traversal, alias/collision, ignored nonreport Markdown, different directory enumeration order and a second identical invocation. Use temporary directories and no endpoint. Verify inputs remain untouched.

## T008

Document actual shell commands in docs/guides/report-merge.md, including status 1 from mixed source fixtures and the supported destination rules. Run every example verbatim in scratch. Hand back complete commands/status/raw outputs and sources.

Treat the selected directory and its ancestors as a trusted stable path. Reject a final root symlink. For every read compare discovery lstat to fstat on the actual no-follow handle, require regular-file identity before reading, and close handles on every path. Test a swapped regular inode and swapped symlink. Before replacing a verified prior output require canonical command and merge inputId grammar, single link and matching inode; use exclusive sibling temp and lock. Inject destination changes and publication failure after temp creation: prior input/output and unrelated files survive.

## Activity Log
- 2026-11-30T17:11:52Z – codex – shell_pid=117779 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Both strict checks and build passed. Twenty focused tests passed, including nine CLI custody and retry controls. Seven controls failed before the command was introduced. Verbatim guide commands passed singleton validation and mixed status 1; repeated output compared byte-for-byte. The scoped numeric-only allowance repairs five shifted reference ranges confirmed by both canonical documentation validators.
- 2026-11-30T17:16:20Z – codex – shell_pid=117779 – Both strict checks and build passed. Twenty focused tests passed, including nine CLI custody and retry controls. Seven controls failed before the command was introduced. Verbatim guide commands passed singleton validation and mixed status 1; repeated output compared byte-for-byte. The scoped numeric-only allowance repairs five shifted reference ranges confirmed by both canonical documentation validators.
- 2026-11-30T17:16:25Z – codex – shell_pid=126297 – Started review via action command
- 2026-11-30T17:18:01Z – user – shell_pid=126297 – Independent review of aa6c24b passed both focused suites, 20 tests. Guide commands produced mixed exit 1 and byte-identical retry. Forcing success on a fatal artifact failed the intended exit assertion. Scope includes only the four owned paths and approved numeric rubric offsets. Reviewed descriptor identity, retry and destination custody under the trusted-directory contract.
