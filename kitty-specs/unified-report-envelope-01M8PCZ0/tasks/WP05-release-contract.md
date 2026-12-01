---
work_package_id: WP05
title: Publish fixtures and verify installed contracts
dependencies:
- WP04
requirement_refs:
- FR-001
- FR-010
- FR-011
- FR-012
- FR-015
- FR-016
- FR-018
- FR-022
- FR-023
- FR-024
- FR-025
- FR-026
- C-001
- C-002
- C-003
- C-004
- C-005
- C-006
- NFR-001
- NFR-002
- NFR-003
tracker_refs: []
planning_base_branch: feat/unified-report-envelope
merge_target_branch: feat/unified-report-envelope
branch_strategy: Planning artifacts for this mission were generated on feat/unified-report-envelope. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/unified-report-envelope unless the human explicitly redirects the landing branch.
subtasks:
- T019
- T020
- T021
- T022
- T023
agent: "codex"
history: []
agent_profile: node-norris
authoritative_surface: package.json
create_intent:
- scripts/generate-report-fixtures.mts
- tests/report/release-contract.test.ts
- tests/report/legacy-compatibility.test.ts
- fixtures/report/control/sop-time.json
- fixtures/report/control/privacy-transcript.json
- fixtures/report/check.json
- fixtures/report/cts.json
- fixtures/report/behave.json
- fixtures/report/memory.json
- fixtures/report/memory-utilization.json
- fixtures/report/crosslayer.json
- fixtures/report/a2a.json
- fixtures/report/heartbeat.json
- fixtures/report/skills.json
- fixtures/report/sop.json
- fixtures/report/tools.json
- fixtures/report/skprofile.json
- tests/report/fixtures/legacy-expected.json
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- src/cli/output.ts
- package.json
- scripts/generate-report-fixtures.mts
- tests/report/release-contract.test.ts
- tests/report/legacy-compatibility.test.ts
- tests/unit/invariants.test.ts
- fixtures/report/control/sop-time.json
- fixtures/report/control/privacy-transcript.json
- fixtures/report/check.json
- fixtures/report/cts.json
- fixtures/report/behave.json
- fixtures/report/memory.json
- fixtures/report/memory-utilization.json
- fixtures/report/crosslayer.json
- fixtures/report/a2a.json
- fixtures/report/heartbeat.json
- fixtures/report/skills.json
- fixtures/report/sop.json
- fixtures/report/tools.json
- fixtures/report/skprofile.json
- tests/report/fixtures/legacy-expected.json
role: implementer
tags: []
shell_pid: "95779"
---
# WP05 — Publish fixtures and verify installed contracts

## ⚡ Do This First: Load Agent Profile

Load node-norris using the approved profile loader. Read the approved spec, plan, research and task hand-back rules. Work in the materialized lane only. Reviewer is reviewer-renata / gpt-6.2-astra.

## Branch strategy

The orchestrator invokes `spec-kitty agent action implement WP05 --agent codex --mission unified-report-envelope-01M8PCZ0` after dependency approval. Work only in the lane assigned by lanes.json, with no Git/GitHub writes. Feature integration targets feat/unified-report-envelope; the release PR targets main.

## T019 — Publish separate CLI contracts

Amend only the output.ts header in the lane and prepare the canonical existing CLI contract amendment in scratch for legacy JSON and versioned side files. Verify the WP01 rubric index link and document normative schema, semantic validation, filename and regeneration commands for downstream users.

## T020 — Generate and pin report fixtures

Create twelve schema-valid report goldens plus SOP clock and synthetic privacy controls. Use deterministic generation in separate roots/clocks; compare clean regeneration bytes. Extend NI-001 over fixtures/report while retaining NI-002 and NI-003. Never commit raw logs with local paths or credentials.

## T021 — Verify installed artifacts

Publish schemas and fixtures/report only as additional data roots. Inspect real npm tarball, unpack/install it in scratch, resolve packaged schema and run documented validator on valid and invalid examples; run installed CLI. Assert no unrelated fixture root is packaged.

## T022 — Run final parity and evidence suite

Ship tests/report/fixtures/legacy-expected.json containing the deterministic expected corpus from the pinned original product for the checked-in matrix, including expected raw streams/status or lossless byte encodings. Run the offline regression from a clean checkout using only in-repo assets; no developer scratch, baseline Git fetch or private path is a CI prerequisite. For paths necessarily embedded in old output, reproduce baseline and candidate at identical physical roots; use fixture recipes with explicitly recorded path-dependent byte segments for portable expectations, compare concrete raw bytes without normalizing actual output. Repeat T018’s graded multi-step SOP control, verifying both scripted advancing clocks were consumed and both ranAt and nested elapsed measurements moved. Compare all 76 current baseline raw stream/status triples against candidate with and without report where supported. Resolve negative-option testing is independent of the no-flag parity test. Pin portable expected evidence generated only from untouched baseline; rerun at identical paths for host-dependent bytes. Verify full negative controls, both clocks and four privacy modes.

## T023 — Hand back release proof

Draft the mission acceptance evidence in scratch. Record exact base/candidate revisions, versions, commands, case counts, hashes, packaging and consumer proof, write-failure recovery, graded SOP advancing-clock observations for ranAt and nested elapsed values, 76 raw triples and their 228 verified pre-edit digests, expected mutation failures and restored exits in research/acceptance-evidence.md. Consumer interaction contract belongs in contracts/report-consumer.md. Run pnpm typecheck, pnpm typecheck:tests, build, full tests, coverage, rubric and invariants sequentially. Orchestrator records hosted run URL/PR head/Sonar conclusion when available. No intentional broken remote push.

## Planning-artifact hand-back

The implementer prepares three scratch drafts. Only the orchestrator installs these required files in the feature checkout, outside the lane and its owned_files/create_intent. Hand back each draft with its exact destination:

- kitty-specs/cts1-conformance-harness-01KTS86B/contracts/cli.md (amendment to the existing contract)
- kitty-specs/unified-report-envelope-01M8PCZ0/contracts/report-consumer.md
- kitty-specs/unified-report-envelope-01M8PCZ0/research/acceptance-evidence.md

Verify the installed copies during final feature review. The implementation lane carries the product changes and tests.

## Hand-back and review

Use a single heavy wrapper per heavy command and run jobs sequentially. Retain local raw proof in unique scratch paths. Return an Activity Log entry for the orchestrator to append with owned files, exceptions, exact control outputs and restored clean gates. Orchestrator owns staging, scope/key checks, Git/GitHub actions and integration. Reviewer independently repeats acceptance and red controls.

## Activity Log
- 2026-11-30T15:33:46Z – codex – shell_pid=77889 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Approved release candidate scope. Twenty-one owned paths, twelve schema-valid report goldens and two executable synthetic input recipes. Both strict typechecks, build, 53 focused, full and coverage 2184 passed / 3 skipped, 228 original digests, 76 parity rows in both modes, four negative controls and offline installed npm tarball.
- 2026-11-30T15:44:27Z – codex – shell_pid=77889 – Approved release candidate scope. Twenty-one owned paths, twelve schema-valid report goldens and two executable synthetic input recipes. Both strict typechecks, build, 53 focused, full and coverage 2184 passed / 3 skipped, 228 original digests, 76 parity rows in both modes, four negative controls and offline installed npm tarball.
- 2026-11-30T15:44:29Z – codex – shell_pid=95779 – Started review via action command
- 2026-11-30T15:45:49Z – user – shell_pid=95779 – Independent approval of 0af65ae. Exact 21 owned paths, installed tar digest and all 14 fixture bytes reproduced, 76-triple corpus matched, 5 focused release tests independently passed and final full/coverage 2184 passed with 3 skips.
