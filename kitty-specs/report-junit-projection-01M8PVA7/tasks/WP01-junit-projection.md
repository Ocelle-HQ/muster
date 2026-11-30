---
work_package_id: WP01
title: Document and implement the pure JUnit status projection
dependencies: []
requirement_refs:
- FR-001
- FR-003
- FR-004
- FR-005
- FR-006
- FR-007
- FR-008
- FR-009
- FR-010
- FR-012
tracker_refs: []
planning_base_branch: feat/report-junit-projection
merge_target_branch: feat/report-junit-projection
branch_strategy: Planning artifacts for this mission were generated on feat/report-junit-projection. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/report-junit-projection unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
- T004
history: []
agent_profile: node-norris
authoritative_surface: src/core/report/projections/junit.ts
create_intent:
- src/core/report/projections/junit.ts
- docs/guides/report-junit.md
- tests/report/junit.test.ts
execution_mode: code_change
model: gpt-6.2-astra
owned_files:
- src/core/report/projections/junit.ts
- src/core/report/index.ts
- docs/guides/report-junit.md
- tests/report/junit.test.ts
tags: []
agent: "codex"
shell_pid: "210500"
---

# WP01 — One Case, Text Evidence

Read the approved spec/plan, both contract documents and frozen evidence rubric before editing.

## T001 — Document and ground

Write canonical guide first. Cover named loss boundaries, counts, diagnostics, timing, stable classname, privacy, and choices by use. Cite the frozen evidence model. Establish red controls against shared k-of-n/errored fixtures and typed controls for every carrier and omission. A direct renderer probe with deliberately non-derived counts distinguishes passthrough from recounting; never pass that probe through the installed v1 validator.

## T002 — Pure rendering

Export `renderJUnit` and, from the dedicated module for writer use, `hasJUnitIdentity`. Escape all bound XML data, define immutable output order, and generate bounded metadata per CLI contract. Encode evidence by shared shape. Map native statuses and supplied counters exactly. Zero-case native verdicts do not invent tests.

## T003 — Boundary proof

Run focused red/green tests and independent parser on scratch output for XML validity, literal text/attributes and exact tree. Include chronology, invalid XML code points, carriage returns, namespaces/directive-shaped strings, warning vs failure, observed vs aggregate vs unavailable, group thresholds/zero, duplicate IDs and timing ambiguity. Record parser invocation and results. An empty-suite plant must fail each named loss criterion and be restored.

## T004 — Hand-back

Run strict typechecks, focused tests and diff checks. Share documented stable API with WP02 and report touched paths, parser command and red/green evidence. No Git or hosted writes.

## Activity Log

- 2026-11-30T18:31:50Z – codex – shell_pid=204972 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Both strict checks and 17 focused tests passed. The missing module and empty-suite plant failed the nine intended tests. Three actual XML outputs were independently parsed for literal values, chronology, native counts, error/failure and the named loss boundary. Canonical citations passed. Four scope paths and clean whitespace.
- 2026-11-30T18:37:50Z – codex – shell_pid=204972 – Both strict checks and 17 focused tests passed. The missing module and empty-suite plant failed the nine intended tests. Three actual XML outputs were independently parsed for literal values, chronology, native counts, error/failure and the named loss boundary. Canonical citations passed. Four scope paths and clean whitespace.
- 2026-11-30T18:37:54Z – codex – shell_pid=210500 – Started review via action command
- 2026-11-30T18:39:09Z – user – shell_pid=210500 – Independent review of dcb7578 passed nine projection tests. Restoring an empty suite failed all nine. Three independently parsed exact outputs show 22 merged cases, one k-of-n testcase with three text trials, and an errored control with an error element alone. Escaped attribute whitespace/metacharacters, fatal UTF-8 and ownership proof passed. Four authorized paths.
