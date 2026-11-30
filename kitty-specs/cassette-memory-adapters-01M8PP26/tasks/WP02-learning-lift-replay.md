---
work_package_id: WP02
title: Record and replay learning-lift subjects and blinded judges
dependencies:
- WP01
requirement_refs:
- FR-003
- FR-004
- FR-005
- FR-006
- FR-007
- FR-008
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
- T006
- T007
- T008
- T009
- T010
agent: "codex"
history: []
agent_profile: node-norris
authoritative_surface: src/adapters/memory-utilization/index.ts
create_intent:
- tests/cassette/memory-utilization.test.ts
execution_mode: code_change
model: gpt-6.2-astra
owned_files:
- src/cli/index.ts
- src/cli/report/static.ts
- src/adapters/memory-utilization/index.ts
- tests/cassette/memory-utilization.test.ts
role: implementer
tags: []
shell_pid: "161078"
---
# WP02 — Record and replay learning-lift subjects and blinded judges

Load node-norris and the mission spec, plan, contract, research and hand-back policy. Work only after formal claim in the assigned lane. Reviewer is reviewer-renata. Use the specified pinned toolchain and one heavy wrapper for each heavy operation.

T006. Inherit the approved WP01 helper contract and no-flags baseline. First reproduce native judge permutation/repeat-key discrimination from research.md; prove the asserted orders differ and that equal orders can have distinct seeds. Exercise the typed direct adapter entry with no source and ensure it fails loudly.

T007. Wire resolveClient and its per-case use so one case-scoped decorated client feeds both subject turns and the blinded judge, including abstention probes. Keep runCase/rubric/statistics/control logic unchanged. Replay selects M16 cassette mode before a live factory or alias resolution. Register utilization CLI options and per-case preflight.

T008. Propagate typed misses into case-local ordered evidence before native error reduction while preserving raw paired/arm/control results; publish actual replay and safe stale indicators via native CLI and the two documented v1 measurements. Ensure the missing judge response grades failed, the suite exits 1, and a subsequent case still executes. Confirm malformed judge verdict, transport error and native cap/no-lift classifications stay distinct.

T009. Record a real subject+judge workload with heterogeneous counts; compare exchange requests, hashes, ordinals, per-case reset and unblinded native scores. Add a red-first collision control by substituting pre-blinding identity in scratch and prove it fails. Delete exactly one recorded judge exchange and verify an exact miss event; exempt no case by optimistic expected counts. Test no live factory/transport, alias selection precedence, conflicts before first case, replayed payloads with and without side files.

T010. Run affected adapter, CLI, report, M16 and invariant tests plus both strict typechecks and build. Hand back scoped changes, raw distinguishing proofs, a stable fixture recipe and any remaining concerns for WP03. Do not claim release gates.

R4 controls for T008/T009: construct two truly passing utilization cases, then delete a single judge exchange from one case whose measured native quorum still passes. Assert the intact report has two passed, the stale report one passed and one failed with root ok=false/exitCode=1, and the unaffected sibling is identical. The native lift verdict, statistics, controls and factual failed attempt remain observable.

## Activity Log
- 2026-11-30T17:25:47Z – codex – shell_pid=144561 – Started implementation via action command

- 2026-11-30 · delegated implementer · Both strict checks, build and canonical rubric checks passed. Focused run passed 126 tests and full coverage passed 2369 with 3 skips. All 28 original CLI stdout, stderr, exit and side-report comparisons matched. The pre-blinding key plant failed the intended assertion and the restored source passed. The numeric citation allowance updates four shifted source ranges.
- 2026-11-30T17:35:29Z – codex – shell_pid=144561 – Both strict checks, build and canonical rubric checks passed. Focused run passed 126 tests and full coverage passed 2369 with 3 skips. All 28 original CLI stdout, stderr, exit and side-report comparisons matched. The pre-blinding key plant failed the intended assertion and the restored source passed. The numeric citation allowance updates four shifted source ranges.
- 2026-11-30T17:35:34Z – codex – shell_pid=161078 – Started review via action command
- 2026-11-30T17:36:55Z – user – shell_pid=161078 – Independent review of 343ab45 passed 74 cassette tests. Letting stale native passes retain a passing effective state failed the expected exit 1 test. Real blinded judge requests produced two distinct hashes and ordinals 1,2,1; effective replay 3/2 overrides changed defaults, excludes transport and preserves the sibling. All 28 original process and report captures matched; citation offsets were numeric only.
