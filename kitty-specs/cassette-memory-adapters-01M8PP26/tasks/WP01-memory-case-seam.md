---
work_package_id: WP01
title: Record and replay recall and privacy cases
dependencies: []
requirement_refs:
- FR-001
- FR-002
- FR-004
- FR-006
- FR-007
- FR-008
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
- T001
- T002
- T003
- T004
- T005
agent: "codex"
history: []
agent_profile: node-norris
authoritative_surface: src/adapters/memory/index.ts
create_intent:
- src/cli/memory-cassette.ts
- tests/cassette/memory.test.ts
execution_mode: code_change
model: gpt-6.2-astra
owned_files:
- src/cli/index.ts
- src/cli/report/static.ts
- src/adapters/memory/index.ts
- src/adapters/memory/recall.ts
- src/adapters/memory/privacy.ts
- src/cli/memory-cassette.ts
- tests/cassette/memory.test.ts
role: implementer
tags: []
shell_pid: "137641"
---
# WP01 — Record and replay recall and privacy cases

Load node-norris and the mission spec, plan, contract, research and hand-back policy. Work only after formal claim in the assigned lane. Reviewer is reviewer-renata. Use the specified pinned toolchain and one heavy wrapper for each heavy operation.

T001. Capture a baseline before product edits. Use the actual baseline source, same absolute fixture paths and frozen clock, real child stdout/stderr/status. Capture memory static pass/fail, behavioral recall and privacy, utilization injected pass/fail, alias and no-source direct adapter, JSON/human, with/without v1; retain proofs for WP03. Include public runner signatures.

T002. Implement shared command-local case lifecycle and flag validation using M16 primitives. Validate mode, selected IDs/store collisions and explicit count conflicts before side effects. Make no changes to shared core. Typed replay misses must be observable before ordinary scorer catch blocks consume them; test normal transport errors separately. Test safe handling of planted secret-bearing submissions before persistence.

T003. Wire the actual memory adapter recall/privacy entry points through one decorator per outer behavioral case, expose the runtime-supported injected ChatClient signature, and register flags only on memory run. Preserve static-before-behavioral ordering and the legacy endpoint call signatures. Extend positive-int parsing for effective runs; exercise thresholds and privacy error/leak accounting.

T004. Keep static-only behavior byte-identical even with a valid pair of cassette flags. Mark actual replay and stale cases in its native output; add only the contract's safe v1 common measurements at the existing synthetic memory case. Distinguish fact staleness from cassette staleness.

T005. Drive real public CLI twice offline with per-case repeated keys, mixed run counts, changed defaults, explicit conflicts, a single missing ordinal and absent file. Fail transport/factory counters if replay even tries. Compare native results, reports, errors and continuation. Hand back baseline proof, contract signatures, exact file scope, green gates and red controls.

R4 controls for T002/T004/T005: exercise absent index with/without explicit count, mixed indexed/unindexed cases, present corrupt/wrong-version/mismatched metadata and a later conflict before any earlier call. Run a stale recall fixture whose native quorum still passes: retain raw counts, mark the one synthetic v1 case failed, root ok=false/exit 1, and retain an unaffected passing probe. For record, test symlinked ancestors, destination, case and index with an outside marker; check stage cleanup and byte-for-byte preservation of an existing valid suite and unrelated files, including failure injected mid-publication.

## Activity Log
- 2026-11-30T17:05:25Z – codex – shell_pid=110132 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Both strict compilers and build passed. Full coverage passed 2352 tests with 3 skips and 95.38% line coverage. Captured raw outputs, exit and report bytes match all 28 legacy invocations. Disabled stale tracking failed its intended assertion; restored focused run passed 13 tests. The separate recorded-gaps allowance updates five cited source offsets, all confirmed by the rubric gate.
- 2026-11-30T17:15:35Z – codex – shell_pid=110132 – Both strict compilers and build passed. Full coverage passed 2352 tests with 3 skips and 95.38% line coverage. Captured raw outputs, exit and report bytes match all 28 legacy invocations. Disabled stale tracking failed its intended assertion; restored focused run passed 13 tests. The separate recorded-gaps allowance updates five cited source offsets, all confirmed by the rubric gate.
- 2026-11-30T17:15:40Z – codex – shell_pid=124910 – Started review via action command
- 2026-11-30T17:17:35Z – codex – shell_pid=124910 – Moved to planned
- 2026-11-30T17:17:39Z – codex – shell_pid=127920 – Started implementation via action command

- 2026-11-30 · delegated implementer · Both strict checks and build passed. Eleven regression controls failed against the original implementation. Restored suite passed 25 focused tests. Existing source and unrelated file guards run before live transport, native case collisions are rejected, and later unrelated files survive publication. Canonical citation controls remain green.
- 2026-11-30T17:23:33Z – codex – shell_pid=127920 – Both strict checks and build passed. Eleven regression controls failed against the original implementation. Restored suite passed 25 focused tests. Existing source and unrelated file guards run before live transport, native case collisions are rejected, and later unrelated files survive publication. Canonical citation controls remain green.
- 2026-11-30T17:23:39Z – codex – shell_pid=137641 – Started review via action command
- 2026-11-30T17:25:42Z – user – shell_pid=137641 – Independent cycle-two review of 01798d6 passed 25 tests and verified that the original manifest alias fails before live client creation with original bytes preserved. Removing the native filename guard failed two case/index tests. Full run passed 2364 tests with 3 skips, and 28 raw legacy comparisons and side files matched. Linux case-insensitive behavior was verified by a deterministic filesystem double.
