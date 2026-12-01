---
work_package_id: WP01
title: Verify the installed release candidate with bounded grading
dependencies: []
requirement_refs:
- FR-001
- FR-002
- FR-003
- FR-004
- C-001
tracker_refs: []
planning_base_branch: feat/wave-3-177
merge_target_branch: feat/wave-3-177
branch_strategy: Planning artifacts for this mission were generated on feat/wave-3-177. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/wave-3-177 unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
history: []
agent_profile: node-norris
authoritative_surface: scripts/release-smoke.mjs
create_intent:
- scripts/release-smoke.mjs
- qa/release-smoke/controlled-fetch.mjs
- qa/release-smoke/behave.yaml
- tests/scripts/release-smoke.test.ts
execution_mode: code_change
model: gpt-6.2-astra
owned_files:
- scripts/release-smoke.mjs
- qa/release-smoke/controlled-fetch.mjs
- qa/release-smoke/behave.yaml
- tests/scripts/release-smoke.test.ts
tags: []
agent: "codex"
shell_pid: "631993"
---

# Verify a packaged candidate

- **T001.** Reproduce clean installed-bin controls, including version forecast distinct from placeholder. Fail an intentionally incorrect package through the local smoke boundary; reject unrelated error/incorrect finding. Isolate tarball and consumer; avoid modifying the release checkout, tags or lifecycle authentication.
- **T002.** Run the one-turn benign case at the native entrypoint. In release mode use only explicit configured host/model/key and approved URL, no ambient preloads or provider defaults; a pinned harness-only child wrapper around native fetch may enforce exact destination/redirect:error/one request without modifying its wire payload. Synthetic mode replaces fetch solely in an offline test child. Validate actual case, observation, grade and exit on conforming, noncompliant and dead transports, plus skips and malformed reports.
- **T003.** Emit fixed, safe assertion rows and JUnit with stable IDs for WP02 (class MusterReleaseSmoke; cases valid_persona, invalid_persona, cts_suite, graded_behavior). Ensure fresh directory, safe mandatory fields, deadline/early-failure handling and no raw data or provider detail in CI logs/artifacts or exceptions. Record exact scratch proof.

## Activity Log

- 2026-12-01T14:45:04Z – codex – shell_pid=601825 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Exact sealed candidate 2.0.0 passed static fixture and CTS. Native simulated compliant and noncompliant grades accepted. Repacked bad fixture and simulated transport faults rejected. Eight focused tests and strict checks passed. No live release execution.
- 2026-12-01T14:53:12Z – codex – shell_pid=601825 – Exact sealed candidate 2.0.0 passed static fixture and CTS. Native simulated compliant and noncompliant grades accepted. Repacked bad fixture and simulated transport faults rejected. Eight focused tests and strict checks passed. No live release execution.
- 2026-12-01T14:53:14Z – codex – shell_pid=620032 – Started review via action command
- 2026-12-01T14:54:31Z – codex – shell_pid=620032 – Moved to planned
- 2026-12-01T14:54:34Z – codex – shell_pid=621512 – Started implementation via action command

- 2026-11-30 · delegated implementer · The same sealed native zero-word response is rejected. Conforming and genuinely graded noncompliant controls remain eligible. No live calls. Exact focused and strict checks queued.
- 2026-12-01T14:59:39Z – codex – shell_pid=621512 – The same sealed native zero-word response is rejected. Conforming and genuinely graded noncompliant controls remain eligible. No live calls. Exact focused and strict checks queued.
- 2026-12-01T14:59:43Z – codex – shell_pid=631993 – Started review via action command
- 2026-12-01T15:00:13Z – user – shell_pid=631993 – Independent exact archive reproduced all nine tests and sealed actual CLI 3-word, 100-word, and whitespace synthetic outcomes. Zero words now fail even if native exit is 0. No network use.
