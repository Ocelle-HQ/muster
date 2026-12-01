---
work_package_id: WP01
title: Verify candidate migrations and supply shared cassette client
dependencies: []
requirement_refs:
- FR-001
- FR-002
- NFR-001
- C-001
tracker_refs: []
planning_base_branch: feat/cassette-fixture-migration-and-docs
merge_target_branch: feat/cassette-fixture-migration-and-docs
branch_strategy: Planning artifacts for this mission were generated on feat/cassette-fixture-migration-and-docs. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/cassette-fixture-migration-and-docs unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
- T004
history: []
agent_profile: node-norris
authoritative_surface: tests/cassette/replay-client.ts
create_intent:
- tests/cassette/replay-client.ts
- tests/cassette/replay-client.test.ts
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- tests/cassette/replay-client.ts
- tests/cassette/replay-client.test.ts
- tests/unit/memory/recall.test.ts
- tests/unit/memory/privacy.test.ts
- tests/adapters/openclaw-sop/runner.test.ts
- tests/adapters/openclaw-sop/judge.test.ts
- tests/adapters/memory-utilization/index.test.ts
- tests/memory-utilization/cli.test.ts
tags: []
agent: "codex"
shell_pid: "290332"
---

# WP01

Own new tests/cassette/replay-client.ts and tests/cassette/replay-client.test.ts. Eligible existing edit paths only: tests/unit/memory/recall.test.ts, tests/unit/memory/privacy.test.ts, tests/adapters/openclaw-sop/runner.test.ts, tests/adapters/openclaw-sop/judge.test.ts, tests/adapters/memory-utilization/index.test.ts and tests/memory-utilization/cli.test.ts. Read the explicitly retained tests/behavioral/runner.test.ts. No new corpus assumed or permitted without reviewed source and authorization.

- T001. Capture test/invariant baselines, inspect all named factories and individual call sites, and dry-run exact case matches. Distinguish genuine model evidence from the existing documented scripted-provider recordings. Retain indispensable scripted behavior with a one-line reason; record mismatches explicitly. Hand back the concrete list.
- T002. Use M16 readCassetteCase, SCHEMA_VERSION, computeRequestHash and makeCassetteClient. Reuse an accessible production case-validation entry point when applicable; validate expected schema version, exact requested caseId and every stored request/digest. Do not rely on readCassetteCase’s parse-and-cast. Reject an independently swapped document, incorrect schemaVersion, and tampered stored request with unchanged recorded digest before client construction. Do not export new production functions. Make the inner transport fail closed. Verify a known recorded request succeeds, mutated input misses and new helper instances reset ordinals. No payload-list adapter or fallback.
- T003. Swap verified eligible client constructions without touching test inputs or expectations. Keep existing counterfactuals. Exercise supported migrations twice in separate offline runs and compare output evidence; retain restored negative control, exact assertions and corpus provenance for review. If no eligible match exists, explicitly hand back the gap, never claim a helper smoke test migrated the listed mock.
- T004. Run focused candidate and cassette suites plus strict production/test checks, document touched paths and baseline/candidate results. Independent review challenges the criteria, proves stale mismatch and checks the retained exhaustion/error behavior.

## Activity Log

- 2026-11-30T23:43:25Z – codex – shell_pid=275010 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Migrated one matching recall case using a documented scripted-provider recording. Disclosed all retained cases. Four restored preflight plants failed red, 14 tests passed twice offline with stable verdict bytes; 286 focused tests and both strict checks passed.
- 2026-11-30T23:49:34Z – codex – shell_pid=275010 – Migrated one matching recall case using a documented scripted-provider recording. Disclosed all retained cases. Four restored preflight plants failed red, 14 tests passed twice offline with stable verdict bytes; 286 focused tests and both strict checks passed.
- 2026-11-30T23:49:36Z – codex – shell_pid=290332 – Started review via action command
- 2026-11-30T23:50:35Z – user – shell_pid=290332 – Independent exact product commit e6ead77 confirms one matching recall migration, unchanged probe and expectations and preserved counterfactuals. 51/51 offline checks with denied socket and cleared credentials; twice-equal verdict bytes. Schema, case, digest and ordinal preflight and typed stale failure passed.
