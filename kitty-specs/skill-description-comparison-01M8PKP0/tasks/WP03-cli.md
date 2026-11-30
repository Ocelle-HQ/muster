---
work_package_id: WP03
title: Expose the offline skills diff command
dependencies:
- WP02
requirement_refs:
- FR-002
- FR-003
- FR-004
- FR-005
- FR-006
- C-001
- NFR-001
- NFR-002
tracker_refs: []
planning_base_branch: feat/skill-description-comparison
merge_target_branch: feat/skill-description-comparison
branch_strategy: Planning artifacts for this mission were generated on feat/skill-description-comparison. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/skill-description-comparison unless the human explicitly redirects the landing branch.
subtasks:
- T007
- T008
- T009
agent: "codex"
history: []
agent_profile: node-norris
authoritative_surface: src/cli/index.ts
create_intent:
- src/cli/skills-diff.ts
- tests/unit/skills-diff-cli.test.ts
execution_mode: code_change
model: gpt-6.2-astra
owned_files:
- src/cli/skills-diff.ts
- tests/unit/skills-diff-cli.test.ts
- src/cli/index.ts
role: implementer
tags: []
shell_pid: "74602"
---
# WP03 · Expose the offline skills diff command

Load .claude/agents/node-norris.md and the signed mission spec, plan, research, data model, quickstart and tasks index. Work only in the orchestrator-materialized lane with its dependencies integrated. Use owned_files for edit scope.

## T007 · Pin public CLI and errors

Drive public runCli and compiled CLI. Write failing cases for local operands, optional --splits JSON array, pure global --json, invalid files/shape/duplicates and exit 2 with safe stderr. Regression still exits 0. No dispatch or provider configuration.

## T008 · Render machine and terminal output

Register skills diff BASELINE REVISION, preserving skills compare and concurrent registrations. Link every excluded ID to all applicable reasons, show both global fingerprints and settings; per-split totals then ID/text/label, routes and denominators. Qualify the recovery gain alongside error delta. Escape terminal controls and delimiters. Verify excluded diagnostic attempts and deterministic serialized order.

## T009 · Prove CLI isolation and presentation

Run compiled child with unset credentials and network restricted in that child, independent of capture. Where only a fetch trap is available, load it in the child and call that a provider-transport test. Assert human changed margins at equal hits, partial recovery, split and unassigned totals, rejected identity without raw reflection. Plant exit 1 on a valid regression in scratch; reproduce, restore, verify.

## Required proof at the reviewed boundary

T007 reads the splits file and validates array/record shape and enum, preserving order and duplicates for WP02 semantic checks. T009 parses JSON from the public CLI to assert the valid partial input gives 1/3, recovery to 2/3 is qualified, unchanged hits preserve changed route margins and an excluded record retains raw attempts and a resolvable reason. In human output assert both SC-001 texts, labels, counts for both competing skills, opposite movements, and unchanged 3/6 totals.

## Acceptance and hand-back

Criteria: SC-001, SC-002, SC-003, SC-004. Report red-first failure, targeted commands, negative mutation failure, restoration and green counts, affected files and uncertainties. Use disposable scratch for plants. Reviewer Renata independently replays the meaningful failing and passing cases. Hand back before Git writes, publishing or state transitions.

## Activity Log

Orchestrator records hand-back and independent review here.
- 2026-11-30T16:43:13Z – codex – shell_pid=60816 – Assigned agent via action command

The CLI suites passed 62 tests and the lane full suite passed 2,321 with three skips. Removing the successful exit for computed regressions failed its test. Both strict checks, the build, an isolated compiled child and a separate fetch trap passed. The orchestrator separately checked a native report pair for row-order invariance, split counts, unknown deployment, human IDs and duplicate-ID exit 2.
- 2026-11-30T16:50:21Z – codex – shell_pid=60816 – CLI exit regression, 62 focused tests, strict checks, actual compiled child isolation and independent smoke passed.
- 2026-11-30T16:50:24Z – codex – shell_pid=69300 – Started review via action command
- 2026-11-30T16:52:15Z – codex – shell_pid=69300 – Revise human report ordering and split route lines, pin invalid evidence through CLI.
- 2026-11-30T16:52:18Z – codex – shell_pid=72051 – Started implementation via action command

Cycle 2 puts all split totals before the query details and gives each query distinct baseline and revision route lines. Public-command tests reject inconsistent counts and unknown report versions without emitting stdout. The focused run passed 65 tests and the full lane passed 2,324 with three skips. Independent compiled smoke and isolation checks passed.
- 2026-11-30T16:54:45Z – codex – shell_pid=72051 – Revised summary order, per-side route counts and invalid-input public tests.
- 2026-11-30T16:54:47Z – codex – shell_pid=74602 – Started review via action command
- 2026-11-30T16:55:44Z – codex – shell_pid=74602 – Independent GPT review approved, with evidence in kitty-specs/skill-description-comparison-01M8PKP0/reviews/WP03-review.md.
