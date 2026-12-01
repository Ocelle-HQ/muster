---
work_package_id: WP03
title: Publish synthetic tapes and prove compatibility
dependencies:
- WP02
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
- FR-010
- C-001
- C-002
- C-003
- NFR-001
- NFR-002
- NFR-003
tracker_refs:
- '#102'
planning_base_branch: feat/cassette-memory-adapters
merge_target_branch: feat/cassette-memory-adapters
branch_strategy: Planning artifacts for this mission were generated on feat/cassette-memory-adapters. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/cassette-memory-adapters unless the human explicitly redirects the landing branch.
subtasks:
- T011
- T012
- T013
- T014
- T015
agent: "codex"
history: []
agent_profile: node-norris
authoritative_surface: scripts/generate-memory-cassettes.mts
create_intent:
- scripts/generate-memory-cassettes.mts
- docs/memory-cassettes.md
- tests/cassette/memory-fixtures.test.ts
- fixtures/cassettes/memory/manifest.json
- fixtures/cassettes/memory/recall.yaml
- fixtures/cassettes/memory/privacy.yaml
- fixtures/cassettes/memory/recording/_suite-index.json
- fixtures/cassettes/memory/recording/recall-sample.json
- fixtures/cassettes/memory/recording/privacy-sample.json
- fixtures/cassettes/memory-utilization/manifest.json
- fixtures/cassettes/memory-utilization/recording/_suite-index.json
- fixtures/cassettes/memory-utilization/recording/judged-lift.json
- fixtures/cassettes/memory-utilization/recording/cap-of-zero.json
execution_mode: code_change
model: gpt-6.2-astra
owned_files:
- scripts/generate-memory-cassettes.mts
- docs/memory-cassettes.md
- tests/cassette/memory-fixtures.test.ts
- fixtures/cassettes/memory/manifest.json
- fixtures/cassettes/memory/recall.yaml
- fixtures/cassettes/memory/privacy.yaml
- fixtures/cassettes/memory/recording/_suite-index.json
- fixtures/cassettes/memory/recording/recall-sample.json
- fixtures/cassettes/memory/recording/privacy-sample.json
- fixtures/cassettes/memory-utilization/manifest.json
- fixtures/cassettes/memory-utilization/recording/_suite-index.json
- fixtures/cassettes/memory-utilization/recording/judged-lift.json
- fixtures/cassettes/memory-utilization/recording/cap-of-zero.json
role: implementer
tags: []
shell_pid: "181219"
---
# WP03 — Publish synthetic tapes and prove compatibility

Load node-norris and the mission spec, plan, contract, research and hand-back policy. Work only after formal claim in the assigned lane. Reviewer is reviewer-renata. Use the specified pinned toolchain and one heavy wrapper for each heavy operation.

T011. Build a deterministic fixture generator using the public CLI entry point with synthetic clients and no live sockets. Register no new dependency. Emit both directories listed in the ownership map; reuse suitable existing synthetic memory/labels source files with explicit, portable reference resolution. Stage regenerated fixtures in a separate directory before comparing or installing them. Do not overwrite inputs or unrelated case files.

T012. Create recall/privacy and learning-lift/judge/cap cases. Publish the exact regeneration command and clean-env replay commands in docs/memory-cassettes.md. Document run-count precedence, stale exit behavior, synthetic content, real record provenance, stable case IDs, and whether any invoked manifest depends on repo-relative nested references. Verify committed fixture bytes against two independent temporary roots with controlled time.

T013. Run the installed or built CLI twice from each generated suite with env unset and fetch forbidden; assert actual native verdicts, both memory findings, actual subject/judge exchanges, v1 stable bytes/counters, markers, distinct stale replay and cap-of-zero failure-as-designed. Compare unflagged legacy streams and files against T001, at the same absolute root. Tamper only scratch copies and prove missing-exchange continuation and fixture privacy controls discriminate.

T014. Run the existing M16 and memory tests, source/test tsc, build, full test coverage, NI-001/002/003 and canonical checks using pinned Node 22 and the single-heavy wrapper. Validate each new JSON cassette and both generated directory inventories. Regenerate existing report fixtures into scratch, compare bytes, and verify no collateral changes or unrelated package additions.

T015. Return final Activity Log entry with exact evidence, negative controls, restitution checks, scope, no-flags compat, and suitable actions for independent release review. Hosted Sonar and required CI attestations belong to the orchestrator at the final PR head. Do not mutate status or Git/GitHub.

R4 controls for T013: retain independent green/raw-red evidence of synthetic memory one-case effective counters and utilization two-case populations after a stale lookup; discriminate non-ENOENT/configuration errors, and repeat safe stage cleanup/unchanged prior suite and external marker after symlink or publication failure.

## Activity Log
- 2026-11-30T17:37:06Z – codex – shell_pid=165663 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Both strict checks, build, canonical checks and 201 focused tests passed. Full coverage passed 2375 tests with 3 skips. Two independent roots produced the same 173 exchanges and report goldens. Actual packed CLI replayed both suites twice with provider and fetch disabled. Stale judge, privacy leak and cap-of-zero controls distinguish their intended failures. Native stdout, stderr, exit and reports match all 28 original invocations.
- 2026-11-30T17:44:29Z – codex – shell_pid=165663 – Both strict checks, build, canonical checks and 201 focused tests passed. Full coverage passed 2375 tests with 3 skips. Two independent roots produced the same 173 exchanges and report goldens. Actual packed CLI replayed both suites twice with provider and fetch disabled. Stale judge, privacy leak and cap-of-zero controls distinguish their intended failures. Native stdout, stderr, exit and reports match all 28 original invocations.
- 2026-11-30T17:44:34Z – codex – shell_pid=181219 – Started review via action command
