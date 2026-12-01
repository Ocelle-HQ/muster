---
work_package_id: WP01
title: Skills raw tool cassette and private session
dependencies: []
requirement_refs:
- FR-001
- FR-002
- FR-004
- FR-005
- FR-006
tracker_refs: []
planning_base_branch: feat/cassette-skills-heartbeat
merge_target_branch: feat/cassette-skills-heartbeat
branch_strategy: Planning artifacts for this mission were generated on feat/cassette-skills-heartbeat. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/cassette-skills-heartbeat unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
history: []
agent_profile: node-norris
authoritative_surface: src/cli/skill-heartbeat-cassette.ts
create_intent:
- src/cli/skill-heartbeat-cassette.ts
- tests/cassette/skills.test.ts
execution_mode: code_change
model: gpt-6.2-astra
owned_files:
- src/cli/skill-heartbeat-cassette.ts
- src/adapters/skills/trigger.ts
- src/cli/index.ts
- tests/cassette/skills.test.ts
role: implementer
tags: []
agent: "codex"
shell_pid: "215981"
---

# WP01

Own a new src/cli/skill-heartbeat-cassette.ts helper, src/adapters/skills/trigger.ts, skills run-specific CLI registration/action and dispatch, and focused tests. Start with baseline real CLI flag rejection and no-env skip capture.

## T001 — Validate mode, counts, IDs and M16 metadata. Distinguish absent recordings from malformed or unexpected I/O. Use write-once staged exclusive publication, index-last commit, identity-guarded precommit rollback and postcommit cleanup warning with unchanged native verdict. Inspect raw JSON keys and values for credential, key environment name and full endpoint echo. Implement explicit replay source preflight.
## T002 — Decorate raw tool calls before the existing name mapper. Set effective run and stale results while preserving native grading and default factory/control behavior. Do not call a provider factory or read endpoint/alias/key in replay.
## T003 — Test exact raw tool and no-call round-trip, identical messages with different tools, an absent directory, a middle stale miss and later case, indexed count/conflict, invalid metadata and raw tool JSON key/value secret sentinel refusal. Inject one precommit publication fault after a case is linked. Prove owned additions are removed, foreign files and an existing suite are not changed, and an existing target cannot be replaced. Inject a postcommit cleanup fault and verify a safe warning plus unchanged native verdict and exit. Assert that --replay alone marks attempted behavioral playback in human and JSON output, including stale, and that static-only and no-flags outputs are unmarked. Use a near-miss query for which a no-call would otherwise be compliant and assert a miss fails it; compare an unaffected sibling’s native result. Run focused tests and both strict type checks and hand back the case-session API.

## Activity Log
- 2026-11-30T18:34:33Z – codex – shell_pid=207667 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Both strict checks and both canonical docs gates passed. Focused cassette, skills and invariants passed 64 tests with 2 existing skips. Real CLI absent-cassette replay fails with no skips or transport fallback. Loopback recording and two replay attempts preserve native verdicts and raw tool variants. Unflagged streams, statuses and alias warning match baseline. The two rubric allowances update citation numbers only.
- 2026-11-30T18:42:21Z – codex – shell_pid=207667 – Both strict checks and both canonical docs gates passed. Focused cassette, skills and invariants passed 64 tests with 2 existing skips. Real CLI absent-cassette replay fails with no skips or transport fallback. Loopback recording and two replay attempts preserve native verdicts and raw tool variants. Unflagged streams, statuses and alias warning match baseline. The two rubric allowances update citation numbers only.
- 2026-11-30T18:42:25Z – codex – shell_pid=215981 – Started review via action command
- 2026-11-30T18:45:36Z – user – shell_pid=215981 – Independent exact archive of 869c0d3 passed ten tests. Removing nested member name screening failed four privacy controls. Raw call and no-call payloads, stale over passing native axes, static/absent cases, unaffected sibling, prior byte preservation, rollback and safe postcommit warning were verified. Twelve no-flags and alias file comparisons matched. Numeric-only citation allowances reviewed.
