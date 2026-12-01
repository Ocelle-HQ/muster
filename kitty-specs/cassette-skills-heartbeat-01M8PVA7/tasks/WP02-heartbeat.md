---
work_package_id: WP02
title: Heartbeat per-case session and effective outcomes
dependencies:
- WP01
requirement_refs:
- FR-001
- FR-003
- FR-004
- FR-005
tracker_refs: []
planning_base_branch: feat/cassette-skills-heartbeat
merge_target_branch: feat/cassette-skills-heartbeat
branch_strategy: Planning artifacts for this mission were generated on feat/cassette-skills-heartbeat. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/cassette-skills-heartbeat unless the human explicitly redirects the landing branch.
subtasks:
- T004
- T005
- T006
history: []
agent_profile: node-norris
authoritative_surface: src/adapters/heartbeat/index.ts
create_intent:
- src/cli/skill-heartbeat-cassette.ts
- tests/cassette/heartbeat.test.ts
execution_mode: code_change
model: gpt-6.2-astra
owned_files:
- src/cli/skill-heartbeat-cassette.ts
- src/adapters/heartbeat/index.ts
- src/cli/index.ts
- tests/cassette/heartbeat.test.ts
role: implementer
tags: []
agent: "codex"
shell_pid: "231112"
---

# WP02

Own src/adapters/heartbeat/index.ts, heartbeat CLI registration/action and doHeartbeatRun, and focused tests. Minimal heartbeat extension of WP01 helper is allowed. Capture baseline before implementing.

## T004 — Dispatch only the three behavioral families with per-case replay/record sessions. Keep one client across each grader's original sequential requests. Apply indexed counts through native threshold logic. Static and interval remain native.
## T005 — Bypass endpoint/provider/alias work for replay. Capture typed stale before native catch, keep observations, mark the effective case failed and non-skipped and continue. Preserve default paths and exact warning/skip bytes.
## T006 — Focused controls cover ordered responses for the three families, effective altered count, indexed conflict, static/interval byte parity, partial and empty replay, and no provider construction. Construct a quiet-ack case where the native threshold still passes despite one miss. Effective outcome must fail, and an unaffected sibling must retain its result bytes. Assert native human and JSON replay markers with --replay alone, including stale, and no marker for static-only and no-flags selections. Run focused tests and both strict checks.

## Activity Log
- 2026-11-30T18:45:41Z – codex – shell_pid=221439 – Started implementation via action command

- 2026-11-30 · delegated implementer · Both strict checks and canonical checks passed. Ten focused suites passed 300 tests with one existing skip. The actual unflagged console triples match baseline. Missing quiet-ack ordinal 2 fails the case despite native 2 of 3 quorum, preserving siblings and provenance. Actual absent replay fails with no skips or transport. One rubric file has only numeric citation changes.
- 2026-11-30T18:49:40Z – codex – shell_pid=221439 – Both strict checks and canonical checks passed. Ten focused suites passed 300 tests with one existing skip. The actual unflagged console triples match baseline. Missing quiet-ack ordinal 2 fails the case despite native 2 of 3 quorum, preserving siblings and provenance. Actual absent replay fails with no skips or transport. One rubric file has only numeric citation changes.
- 2026-11-30T18:49:45Z – codex – shell_pid=231112 – Started review via action command
- 2026-11-30T18:51:16Z – user – shell_pid=231112 – Independent exact archive of 6db7217 passed 128 heartbeat tests. Disabling the stale override produced incorrect exit 0 on the quiet-ack missing ordinal; restoring it passed. Indexed run counts, native quorum, unchanged siblings, flags-free/static parity and no provider fallback were verified. The rubric change is numeric only.
