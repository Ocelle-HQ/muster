---
work_package_id: WP01
title: Validate native routing evidence
dependencies: []
requirement_refs:
- FR-002
- FR-003
- FR-004
- NFR-001
- C-001
tracker_refs: []
planning_base_branch: feat/skill-description-comparison
merge_target_branch: feat/skill-description-comparison
branch_strategy: Planning artifacts for this mission were generated on feat/skill-description-comparison. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/skill-description-comparison unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
agent: "codex"
history: []
agent_profile: node-norris
authoritative_surface: src/adapters/skills
create_intent:
- src/adapters/skills/diff-evidence.ts
- tests/unit/skills-diff-evidence.test.ts
execution_mode: code_change
model: gpt-6.2-astra
owned_files:
- src/adapters/skills/diff-evidence.ts
- tests/unit/skills-diff-evidence.test.ts
role: implementer
tags: []
shell_pid: "57218"
---
# WP01 · Validate native routing evidence

Load .claude/agents/node-norris.md and the signed mission spec, plan, research, data model, quickstart and tasks index. Work only in the orchestrator-materialized lane with its dependencies integrated. Use owned_files for edit scope.

## T001 · Probe and pin native v1

Run node examples/skills-compare/scripted.mjs after build and confirm a completed native v1 with 2 correct of 3 scored across four attempts. Write red-first tests reading native JSON and malformed inputs.

## T002 · Validate identities, controls and references

Validate unknown input against data-model.md. Check exact origin/path semantics without echoing sensitive URLs, names and hashes, candidate order, schedule bounds, unique IDs/repeat positions and typed synthetic controls. Diagnostic names need no offered-name match.

## T003 · Reconstruct native echoes

Recompute route and four error counts, confusions, totals, accuracy and attempted-based labeled scores. Distinguish synthetic partial completed rows from missing IDs. Plant a bypass of duplicate-repeat rejection in scratch and verify the negative fails, restore, then run targeted tests and both typechecks.

## Required proof at the reviewed boundary

T001 must feed the exact stdout from the native scripted probe to the new parser. T003 must accept a synthetic partial completed query with three scheduled, two attempted, two echoed scored and one correct. Change only its scored echo to three and require rejection.

## Acceptance and hand-back

Criteria: SC-002, SC-003, SC-004. Report red-first failure, targeted commands, negative mutation failure, restoration and green counts, affected files and uncertainties. Use disposable scratch for plants. Reviewer Renata independently replays the meaningful failing and passing cases. Hand back before Git writes, publishing or state transitions.

## Activity Log

Orchestrator records hand-back and independent review here.
- 2026-11-30T16:29:24Z – codex – shell_pid=54686 – Assigned agent via action command

The implementer exercised the exact native collector output (2 correct of 3 scored over 4 attempts), accepted a partial native score of 2 and rejected a contradictory score of 3. Removing the duplicate-repeat check failed the negative test. The restored focused suite passed all 32 tests, both strict typechecks and the build.
- 2026-11-30T16:32:38Z – codex – shell_pid=54686 – Native fixture, partial denominator, duplicate-repeat mutation, 32 tests and strict checks verified.
- 2026-11-30T16:32:40Z – codex – shell_pid=55568 – Started review via action command
- 2026-11-30T16:34:07Z – codex – shell_pid=55568 – Independent review requires a committed regression using genuine native JSON.
- 2026-11-30T16:34:10Z – codex – shell_pid=56476 – Started implementation via action command

Cycle 2 adds a committed integration regression which passes the source CLI collector’s JSON directly to the parser. A scratch collector schema change made it fail. Restoration passed 33 tests, both strict typechecks and the build. The separate packaged loopback probe also passed.
- 2026-11-30T16:35:44Z – codex – shell_pid=56476 – Collector regression now consumes native JSON, cycle 2.
- 2026-11-30T16:35:46Z – codex – shell_pid=57218 – Started review via action command
- 2026-11-30T16:37:01Z – codex – shell_pid=57218 – Independent GPT review approved, with evidence in kitty-specs/skill-description-comparison-01M8PKP0/reviews/WP01-review.md.
