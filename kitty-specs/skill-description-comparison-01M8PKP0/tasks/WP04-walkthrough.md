---
work_package_id: WP04
title: Ship and verify the package-direction walkthrough
dependencies:
- WP03
requirement_refs:
- FR-001
- FR-005
- FR-006
- FR-007
- NFR-002
- C-001
tracker_refs: []
planning_base_branch: feat/skill-description-comparison
merge_target_branch: feat/skill-description-comparison
branch_strategy: Planning artifacts for this mission were generated on feat/skill-description-comparison. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/skill-description-comparison unless the human explicitly redirects the landing branch.
subtasks:
- T010
- T011
- T012
- T013
agent: "codex"
history: []
agent_profile: node-norris
authoritative_surface: examples
create_intent:
- examples/skills-diff/README.md
- examples/skills-diff/scripted.mjs
- examples/skills-diff/tuning-splits.json
- examples/skills-diff/held-out-splits.json
- examples/skills-diff/saved/baseline-tuning.json
- examples/skills-diff/saved/revision-tuning.json
- examples/skills-diff/baseline/tuning.yaml
- examples/skills-diff/baseline/held-out.yaml
- examples/skills-diff/baseline/track-order/SKILL.md
- examples/skills-diff/baseline/manage-return/SKILL.md
- examples/skills-diff/revision/tuning.yaml
- examples/skills-diff/revision/held-out.yaml
- examples/skills-diff/revision/track-order/SKILL.md
- examples/skills-diff/revision/manage-return/SKILL.md
execution_mode: code_change
model: gpt-6.2-astra
owned_files:
- examples/skills-diff/README.md
- examples/skills-diff/scripted.mjs
- examples/skills-diff/tuning-splits.json
- examples/skills-diff/held-out-splits.json
- examples/skills-diff/saved/baseline-tuning.json
- examples/skills-diff/saved/revision-tuning.json
- examples/skills-diff/baseline/tuning.yaml
- examples/skills-diff/baseline/held-out.yaml
- examples/skills-diff/baseline/track-order/SKILL.md
- examples/skills-diff/baseline/manage-return/SKILL.md
- examples/skills-diff/revision/tuning.yaml
- examples/skills-diff/revision/held-out.yaml
- examples/skills-diff/revision/track-order/SKILL.md
- examples/skills-diff/revision/manage-return/SKILL.md
- README.md
- docs/rubric/skills-compare.md
- site/src/content/docs/reference/cli.md
role: implementer
tags: []
shell_pid: "83960"
---
# WP04 · Ship and verify the package-direction walkthrough

Load .claude/agents/node-norris.md and the signed mission spec, plan, research, data model, quickstart and tasks index. Work only in the orchestrator-materialized lane with its dependencies integrated. Use owned_files for edit scope.

## T010 · Pin saved-fixture arithmetic

Write the example driver checks red first. Ship completed saved tuning reports with independently pinned expected literals, split maps and the documented names under examples/skills-diff. Validate both per-query changes and the equal 3/6 tuning totals through the real command.

## T011 · Verify capture chronology and payloads

Build separate tuning and pre-authored held-out manifests for both versions. Script four captures on one loopback server; verify exact texts/descriptions/order/settings of received requests, grading exits 0/1 and abort on 2, freeze checkpoint and no held-out payload during tuning. Cover two skill directions, address abstention, ambiguity and held-out paraphrases. Use explicit independent fixture expectations. Plant a wrong revision description or premature held-out payload in scratch; the driver must fail; restore.

## T012 · Document and package the walkthrough

Document exact diff and capture commands, split schema, defaults, shell fail-fast behavior, evidence denominators and indeterminate endpoint behavior in shipped example, README, CLI site reference and rubric. Explain exact-payload collection/replay, predetermined observations and editorial trade-offs.

## T013 · Verify outside the checkout

Run pnpm build, typecheck, typecheck:tests, test, separately build the site and run the existing CLI documentation gate. Pack, inspect all example members and run the saved diff and scripted driver from another directory against that tarball. No live credentials for acceptance.

## Required proof at the reviewed boundary

T011 saves all four fresh reports, runs public diff on both fresh pairs with their respective split maps and checks independent literal expectations. Verify opposite tuning movements with 3/6 both sides and pinned held-out results including address abstention and zero contribution from ambiguity. Keep the canned comparison independent. T012 instructs live operators to copy the installed example to a writable directory, preserving its relative manifests before editing and saving reports. T013 installs the freshly produced tarball into a disposable consumer before restricting network. Resolve binary, inputs and driver from that installation. Unset both credential aliases and run the saved-file diff under the WP03 child restriction. Identify any fetch-only trap precisely. Run the installed loopback driver separately.

## Acceptance and hand-back

Criteria: SC-001, SC-004, SC-005. Report red-first failure, targeted commands, negative mutation failure, restoration and green counts, affected files and uncertainties. Use disposable scratch for plants. Reviewer Renata independently replays the meaningful failing and passing cases. Hand back before Git writes, publishing or state transitions.

## Activity Log

Orchestrator records hand-back and independent review here.
- 2026-11-30T16:55:48Z – codex – shell_pid=75505 – Assigned agent via action command

The freshly installed tarball contained all 14 example files. The offline saved comparison yielded 3/6 for each tuning run. The separate installed driver verified 36 request payloads and the freeze boundary, then observed 8/9 to 9/9 on the scripted held-out cases. A scratch description mismatch failed the payload assertion and restoration passed. The site built 21 pages and the full lane suite passed 2,324 tests with three skips.
- 2026-11-30T17:01:36Z – codex – shell_pid=75505 – 36 request payloads, frozen held-outs, installed saved and loopback examples, site build and full suite verified.
- 2026-11-30T17:01:38Z – codex – shell_pid=78337 – Started review via action command
- 2026-11-30T17:03:58Z – codex – shell_pid=78337 – Separate executable live walkthrough stages at author edit and freeze.
- 2026-11-30T17:04:20Z – codex – shell_pid=83150 – Started implementation via action command

Cycle 2 split the live instructions into separately executed stages. In a fresh installed consumer, an operator changed the revision after tuning, early held-out capture sent zero requests, and post-freeze edits never reached held-out payloads. The separate ready-made driver and exit handling remained green.
- 2026-11-30T17:06:18Z – codex – shell_pid=83150 – Staged live walkthrough tested with a real edit in fresh consumer; early held-out capture blocked.
- 2026-11-30T17:06:20Z – codex – shell_pid=83960 – Started review via action command
- 2026-11-30T17:07:20Z – codex – shell_pid=83960 – Independent GPT review approved, with evidence in kitty-specs/skill-description-comparison-01M8PKP0/reviews/WP04-review.md.
