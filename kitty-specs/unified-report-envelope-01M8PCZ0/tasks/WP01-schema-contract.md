---
work_package_id: WP01
title: Freeze the report-v1 contract
dependencies: []
requirement_refs:
- FR-001
- FR-002
- FR-003
- FR-004
- FR-005
- FR-006
- FR-007
- FR-008
- FR-009
- FR-013
- FR-014
- FR-015
- C-003
- C-006
- NFR-003
tracker_refs: []
planning_base_branch: feat/unified-report-envelope
merge_target_branch: feat/unified-report-envelope
branch_strategy: Planning artifacts for this mission were generated on feat/unified-report-envelope. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/unified-report-envelope unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
- T004
- T005
agent: "codex"
history: []
agent_profile: node-norris
authoritative_surface: schemas/report-v1.json
create_intent:
- schemas/report-v1.json
- src/core/report/types.ts
- src/core/report/index.ts
- src/core/report/validate.ts
- docs/rubric/report-evidence-model.md
- tests/report/contract.test.ts
execution_mode: code_change
model: gpt-6.2-astra
owned_files:
- schemas/report-v1.json
- src/core/report/types.ts
- src/core/report/index.ts
- src/core/report/validate.ts
- docs/rubric/report-evidence-model.md
- tests/report/contract.test.ts
- docs/rubric/index.md
role: implementer
tags: []
shell_pid: "20433"
---
# WP01 — Freeze the report-v1 contract

## ⚡ Do This First: Load Agent Profile

Load node-norris using the approved profile loader. Read the approved spec, plan, research and task hand-back rules. Work in the materialized lane only. Reviewer is reviewer-renata / gpt-6.2-astra.

## Branch strategy

The orchestrator invokes `spec-kitty agent action implement WP01 --agent codex --mission unified-report-envelope-01M8PCZ0` after dependency approval. Work only in the lane assigned by lanes.json, with no Git/GitHub writes. Feature integration targets feat/unified-report-envelope; the release PR targets main.

## T001 — Verify the baseline and freeze the structural boundary

The control revision is 37782d5c3391c9e99329546757e7bc242646ee56. Verify all 228 raw stdout, stderr and exit-file digests for the 76 rows with sha256sum -c streams.sha256. Run the baseline and each candidate variant as separate OS child processes staged successively at the identical physical root, cwd and input paths. Before editing product files verify the pre-edit capture revision and all 76 raw stdout/stderr/status triples. Do not regenerate expected data using the candidate. Build a red contract fixture for one passing case with three children and one nested finding. Add draft-07 schema and pure core types with schemaVersion only at root, toolVersion, exitCode, declared outcomes, counters and optional location. Preserve src/core/report.ts and the core/adapter boundary.

## T002 — Implement portable semantic checks

Ship the BD-001 semantic validator beside the standard structural schema. Test one structurally invalid input, a valid canonical fixture and four structurally valid independent mutations: children counted as cases, unchanged total with the wrong outcome bucket, dangling nested ruleId, duplicate rule ID. For the wrong-bucket control, accept two top-level cases (one passed, one errored) with mixed nested outcomes; move one errored count to failed keeping total=2 and the bucket sum unchanged. Require a precise field path and the expected failure stage at each affected aggregation level.

## T003 — Freeze evidence mappings and identity

Define rules, native and normalized severity including native absence, fingerprints, case outcome priority, measured paths and optional physical coordinates. Specify ordering/tie-breakers, counted populations, denominator/zero observations, and field-by-field mapping from the two existing envelopes. Preserve optional and unavailable evidence without fabricating values.

## T004 — Prove group representations

Map all layer variants to the shared structures, give written justification for each extension. Label measured baseline/composed/adversarial arms, represent an unexecuted crosslayer adversarial arm explicitly with no invented runs/rate/threshold. Skills uses one aggregate-only composed group when only counts survive. Behave uses one composed group.

## T005 — Pass the independent design gate

Publish normative rubric with status and source tags, location degradation and public installed validator/schema usage. Publish the normative rubric and its docs/rubric/index.md entry together. Require node scripts/check-rubric-citations.mjs to pass on this WP. Run contract tests, production and test typechecks and build. Record the failed mutations and restored green evidence. Stop for independent WP01 review and acceptance before materializing dependent implementation.

## Hand-back and review

Use a single heavy wrapper per heavy command and run jobs sequentially. Retain local raw proof in unique scratch paths. Return an Activity Log entry for the orchestrator to append with owned files, exceptions, exact control outputs and restored clean gates. Orchestrator owns staging, scope/key checks, Git/GitHub actions and integration. Reviewer independently repeats acceptance and red controls.

## Activity Log
- 2026-11-30T14:43:11Z – codex – shell_pid=18433 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Seven owned files. Eight contract tests passed, including stock-schema and wrong-bucket, child inflation, duplicate and dangling rule negatives. Both TypeScript checks, build and rubric checks passed.
- 2026-11-30T14:50:26Z – codex – shell_pid=18433 – Seven owned files. Eight contract tests passed, including stock-schema and wrong-bucket, child inflation, duplicate and dangling rule negatives. Both TypeScript checks, build and rubric checks passed.
- 2026-11-30T14:50:28Z – codex – shell_pid=20433 – Started review via action command

- 2026-11-30 · Independent review approved ec7ccba. Eight contract tests and both strict compiler checks passed. Structural and semantic negative controls, exact layer groups and location parity verified.
- 2026-11-30T14:51:42Z – user – shell_pid=20433 – Independent review passed contract tests and both strict compilers.
