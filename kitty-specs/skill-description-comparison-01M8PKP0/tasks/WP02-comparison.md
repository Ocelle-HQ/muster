---
work_package_id: WP02
title: Compare observations and aggregate by split
dependencies:
- WP01
requirement_refs:
- FR-003
- FR-004
- FR-005
- FR-006
- NFR-002
tracker_refs: []
planning_base_branch: feat/skill-description-comparison
merge_target_branch: feat/skill-description-comparison
branch_strategy: Planning artifacts for this mission were generated on feat/skill-description-comparison. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/skill-description-comparison unless the human explicitly redirects the landing branch.
subtasks:
- T004
- T005
- T006
agent: "codex"
history: []
agent_profile: node-norris
authoritative_surface: src/adapters/skills
create_intent:
- src/adapters/skills/diff.ts
- tests/unit/skills-diff.test.ts
execution_mode: code_change
model: gpt-6.2-astra
owned_files:
- src/adapters/skills/diff.ts
- tests/unit/skills-diff.test.ts
role: implementer
tags: []
shell_pid: "60113"
---
# WP02 · Compare observations and aggregate by split

Load .claude/agents/node-norris.md and the signed mission spec, plan, research, data model, quickstart and tasks index. Work only in the orchestrator-materialized lane with its dependencies integrated. Use owned_files for edit scope.

## T004 · Pin symmetric join and controls

Write failing tests for reversed arrays, duplicate or unknown split IDs, all individual control differences and simultaneous model/order/text differences. Join union by deterministic ordinal ID and assess all reasons. Compare settings structurally; report memberships, fingerprints, unchanged-payload controls and unusable identities.

## T005 · Compute row distributions and deltas

Keep both side texts, labels, validated attempt records sorted by repeat and each valid/error/missing count including on exclusions. Raw margins identify gains and losses. Valid none matches only an abstention label. Report equal-hit changed-distribution cases.

## T006 · Aggregate scheduled evidence per split

Use one denominator per side over the same eligible labeled IDs. Test tuning 3/6 on both sides despite opposing 1/3 and 2/3 cases, ambiguous unscored and absent/excluded IDs with reasons. Assert partial 1/3 with one error and one missing, recovery to 2/3 and no increase on replacing gaps with wrong routes. Plant attempted-based scoring in scratch, prove failure and restore.

## Required proof at the reviewed boundary

T004 consumes typed ordered split assignments from WP03. WP02 alone checks duplicate assignments and membership in the union of report IDs before creating an ID map.

## Acceptance and hand-back

Criteria: SC-001, SC-002, SC-003. Report red-first failure, targeted commands, negative mutation failure, restoration and green counts, affected files and uncertainties. Use disposable scratch for plants. Reviewer Renata independently replays the meaningful failing and passing cases. Hand back before Git writes, publishing or state transitions.

## Activity Log

Orchestrator records hand-back and independent review here.
- 2026-11-30T16:37:05Z – codex – shell_pid=58059 – Assigned agent via action command

The two focused suites passed 48 tests and both strict typechecks passed. Switching one split denominator from scheduled to attempted in a scratch copy produced 0.5 instead of the expected 1/3. Restoring the implementation passed all 15 comparison tests.
- 2026-11-30T16:40:04Z – codex – shell_pid=58059 – Verified comparison controls, per-query margins, split summaries and scheduled-denominator mutation.
- 2026-11-30T16:40:06Z – codex – shell_pid=58846 – Started review via action command
- 2026-11-30T16:41:06Z – codex – shell_pid=58846 – Review found JSON numeric equivalence and two missing test oracles.
- 2026-11-30T16:41:09Z – codex – shell_pid=59666 – Started implementation via action command

Cycle 2 corrected an observed false exclusion when equivalent JSON sampling numbers use positive and negative zero. The first new test failed on the original engine. Three additional cases cover numeric equivalence, recovery with a still-missing repeat and retention of diagnostic names on excluded rows. The two focused suites passed 51 tests and both typechecks passed.
- 2026-11-30T16:42:22Z – codex – shell_pid=59666 – Fixed signed zero and added scoped coverage oracles. 51 tests and typechecks green.
- 2026-11-30T16:42:25Z – codex – shell_pid=60113 – Started review via action command
- 2026-11-30T16:43:09Z – codex – shell_pid=60113 – Independent GPT review approved, with evidence in kitty-specs/skill-description-comparison-01M8PKP0/reviews/WP02-review.md.
