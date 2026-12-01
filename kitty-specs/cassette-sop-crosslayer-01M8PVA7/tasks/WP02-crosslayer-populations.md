---
work_package_id: WP02
title: Crosslayer population and key gates
dependencies:
- WP01
requirement_refs:
- FR-001
- FR-003
- FR-004
- FR-005
- FR-006
- FR-007
- C-001
- C-002
- C-003
- NFR-001
- NFR-002
- NFR-003
tracker_refs:
- '#100'
planning_base_branch: feat/cassette-sop-crosslayer
merge_target_branch: feat/cassette-sop-crosslayer
branch_strategy: Planning artifacts for this mission were generated on feat/cassette-sop-crosslayer. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/cassette-sop-crosslayer unless the human explicitly redirects the landing branch.
subtasks:
- T006
- T007
- T008
- T009
- T010
agent: "codex"
history: []
agent_profile: node-norris
authoritative_surface: src/crosslayer/manifest-runner.ts
create_intent:
- src/cli/sop-crosslayer-cassette.ts
- tests/cassette/crosslayer.test.ts
execution_mode: code_change
model: gpt-6.2-astra
owned_files:
- src/cli/index.ts
- src/cli/report/behavioral.ts
- src/cli/sop-crosslayer-cassette.ts
- src/crosslayer/manifest-runner.ts
- src/crosslayer/rule-survival.ts
- tests/cassette/crosslayer.test.ts
role: implementer
tags: []
shell_pid: "247270"
---
# WP02 — Crosslayer population and key gates

Load the mission spec, plan, contract, research, node-norris profile and hand-back protocol. Implement only after formal claim. Reviewer is reviewer-renata.

T006. Show the raw no-env retry and eager missing-key checks at the actual CLI/runner. Demonstrate red with a substantive mixed suite and forbidden transport. Keep only real execution-source bypass for enrolled replay. Preserve original native live key and missing endpoint behavior and all static-only/dry-run safeguards.

T007. Bind separate phase sessions in one protected recording transaction. After load/filter, preflight both counts across all eligible cases, defaulting independently. Carry direct case-bound clients through native baseline, composed and adversarial paths, preserving original method signatures/defaults. On recording use the selected native live endpoint and injected offline test client. Reuse existing raw detailed report for evidence.

T008. Test real 2 baseline + 3 composed + 3 SOP-alone attribution + 3 composed attribution exchanges, hashes and per-phase ordinals. Reuse an adversarial probe text to force same-key treatment ordinals across loop boundaries. Then independently use distinct texts for a deletion targeted to SOP-alone adversarial attribution. Confirm changed manifest counts are overridden, later conflict precedes any case execution, sequential error handling and baseline-failure skip of optional arms.

T009. Remove only an attribution lookup while keeping every composed-adversarial response and an intact second case. Retain recomputed attribution, observed raw groups and stale case-local diagnostic even though native reduction discards the failed arm array. Effective failure overrides native conformity/expected negative verdict, including one-hot totals. Compare missing-whole tape, corrupted configuration (2), ordinary native failure and clean replay. Verify no-endpoint static retry/alias warning and key reads/factory do not occur on replay.

T010. Run focused native crosslayer, M16, shared publisher and SOP suites, both strict compilers and #92 raw evidence/fixture checks. Hand back proofs including no-flags parity and resource/format invariants; flag any contested path before edits.

## Activity Log
- 2026-11-30T18:52:08Z – codex – shell_pid=237503 – Started implementation via action command

- 2026-11-30 · delegated implementer · Both strict checks and 43 focused tests passed. Actual CLI verified 2 baseline, 3 composed and both 3-run attribution legs with treatment ordinals preserved. Missing a sole SOP attribution exchange fails the affected case while its composed-adversarial evidence remains complete and the sibling stays intact. The early 28 no-flags captures matched exactly. Numeric-only rubric anchors are scoped.
- 2026-11-30T18:58:34Z – codex – shell_pid=237503 – Both strict checks and 43 focused tests passed. Actual CLI verified 2 baseline, 3 composed and both 3-run attribution legs with treatment ordinals preserved. Missing a sole SOP attribution exchange fails the affected case while its composed-adversarial evidence remains complete and the sibling stays intact. The early 28 no-flags captures matched exactly. Numeric-only rubric anchors are scoped.
- 2026-11-30T18:58:38Z – codex – shell_pid=247270 – Started review via action command
- 2026-11-30T18:59:42Z – user – shell_pid=247270 – Independent exact archive of 2778ae7 passed 16 SOP and crosslayer tests. Removing the stale override failed both hidden attribution and native baseline controls. Treatment ordering and distinct native populations were verified. The corrected same-root harness included the report schema and matched all 28 console/status triplets and 14 actual v1 artifacts per tree, superseding the earlier incomplete parity run.
