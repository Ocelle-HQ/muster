---
work_package_id: WP04
title: Connect behavioral and crosslayer evidence
dependencies:
- WP03
requirement_refs:
- FR-003
- FR-004
- FR-012
- FR-013
- FR-014
- FR-016
- FR-017
- FR-018
- FR-021
- FR-023
- FR-024
- C-001
- C-002
- C-003
- C-004
- C-005
- NFR-001
- NFR-002
tracker_refs: []
planning_base_branch: feat/unified-report-envelope
merge_target_branch: feat/unified-report-envelope
branch_strategy: Planning artifacts for this mission were generated on feat/unified-report-envelope. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/unified-report-envelope unless the human explicitly redirects the landing branch.
subtasks:
- T014
- T015
- T016
- T017
- T018
agent: "codex"
history: []
agent_profile: node-norris
authoritative_surface: src/crosslayer/manifest-runner.ts
create_intent:
- src/cli/report/behavioral.ts
- src/cli/report/privacy.ts
- tests/report/behavioral.test.ts
- tests/report/privacy.test.ts
- tests/report/crosslayer-shape.test.ts
execution_mode: code_change
model: gpt-6.2-astra
owned_files:
- src/cli/index.ts
- src/crosslayer/manifest-runner.ts
- src/cli/report/behavioral.ts
- src/cli/report/privacy.ts
- tests/report/behavioral.test.ts
- tests/report/privacy.test.ts
- tests/report/crosslayer-shape.test.ts
role: implementer
tags: []
shell_pid: "77110"
---
# WP04 — Connect behavioral and crosslayer evidence

## ⚡ Do This First: Load Agent Profile

Load node-norris using the approved profile loader. Read the approved spec, plan, research and task hand-back rules. Work in the materialized lane only. Reviewer is reviewer-renata / gpt-6.2-astra.

## Branch strategy

The orchestrator invokes `spec-kitty agent action implement WP04 --agent codex --mission unified-report-envelope-01M8PCZ0` after dependency approval. Work only in the lane assigned by lanes.json, with no Git/GitHub writes. Feature integration targets feat/unified-report-envelope; the release PR targets main.

## T014 — Expose the private evidence channel

Collect {result,evidence} before findings are reduced. Preserve default CaseResult and ManifestRunSummary field sets and public runner signature via a compatibility wrapper. Collect full CrossLayerFinding, RuleSurvivalResult and PrecedenceObservation for actual eligible cases. Test filtered/skipped cases, one actual execution/request sequence and exact field-set type assertions.

## T015 — Wire behavior and cassette modes

Project behave normal/record/replay and static-gate abort, heartbeat, skills, SOP, A2A, crosslayer including no-endpoint fallback. Preserve fatal stderr and exit 2, stale replay exit 1, replay wrapper, alias warning counts, skip semantics, cassette files and existing #109 discrimination controls. Register flags on the remaining commands only with complete mode coverage.

## T016 — Verify measured and unavailable evidence

Test a genuinely measured three-arm crosslayer fixture, a legitimately absent adversarial observation, single composed groups for behave/skills and aggregate-only skills. Preserve run and turn order, native verdicts, and absence of unexecuted trials. Compare evidence-enabled and default call counts.

## T017 — Enforce privacy and timing isolation

Allowlist projected structures. Omit model and endpoint identities in every mode; transcripts default absent. Scrub distinct synthetic full URL, hostname and credential markers in free text, nested diagnostics and opted-in turns. Test all four timing/transcript combinations and confirm a permitted finding/help link survives. Route actual clocks including SOP ranAt into the sole optional nondeterministic object.

## T018 — Run the three red-first controls

In scratch populate a widened CaseResult in a real emitted result: both strict typecheck and raw legacy bytes must fail. Bypass timing routing and require two independently scripted advancing clocks on a graded multi-step SOP case. Prove both scripts ran and changed raw legacy ranAt and nested elapsed measurements. Bypass redaction and prove the credential assertion fails. Restore. Two-root/two-clock runs must match defaults and match outside the timing block when opted in. Static fixtures may be identical. Save exact commands and statuses for WP05.

## Hand-back and review

Use a single heavy wrapper per heavy command and run jobs sequentially. Retain local raw proof in unique scratch paths. Return an Activity Log entry for the orchestrator to append with owned files, exceptions, exact control outputs and restored clean gates. Orchestrator owns staging, scope/key checks, Git/GitHub actions and integration. Reviewer independently repeats acceptance and red controls.

## Activity Log
- 2026-11-30T15:10:56Z – codex – shell_pid=47551 – Started implementation via action command

- 2026-11-30 · delegated implementer · Six remaining command groups, gather evidence in the same execution, retain private metadata only for redaction, and update numeric rubric anchors. Final 76 exact plain/opt-in legacy triples, 66 report files, two advancing SOP clocks, three restored controls, both strict typechecks, build and full coverage 2158 passed with 3 skips.
- 2026-11-30T15:23:52Z – codex – shell_pid=47551 – Six remaining command groups, gather evidence in the same execution, retain private metadata only for redaction, and update numeric rubric anchors. Final 76 exact plain/opt-in legacy triples, 66 report files, two advancing SOP clocks, three restored controls, both strict typechecks, build and full coverage 2158 passed with 3 skips.
- 2026-11-30T15:23:55Z – codex – shell_pid=69263 – Started review via action command
- 2026-11-30T15:26:02Z – user – shell_pid=69263 – Request changes on input identity redaction, distinct rule identifiers and invented adversarial measurement.
- 2026-11-30T15:26:05Z – codex – shell_pid=70676 – Started implementation via action command

- 2026-11-30 · delegated implementer · Cycle 2: opaque private inputs and collision-safe rule references, omit unsupported composed-context adversarial threshold. 35 targeted, full coverage 2161 passed and 3 skipped, source/test strict plus build, 456 exact stream/status comparisons and 66 valid artifacts. Three restored negative controls distinguish review defects.
- 2026-11-30T15:30:58Z – codex – shell_pid=70676 – Cycle 2: opaque private inputs and collision-safe rule references, omit unsupported composed-context adversarial threshold. 35 targeted, full coverage 2161 passed and 3 skipped, source/test strict plus build, 456 exact stream/status comparisons and 66 valid artifacts. Three restored negative controls distinguish review defects.
- 2026-11-30T15:31:00Z – codex – shell_pid=77110 – Started review via action command
- 2026-11-30T15:33:42Z – user – shell_pid=77110 – Cycle 2 independently approved da4efe7. 29 targeted tests, repeated private-name CLI writes, distinct stable rule references, 456 legacy comparisons and native crosslayer measurements.
