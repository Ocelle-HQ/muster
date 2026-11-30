---
work_package_id: WP01
title: SOP enrollment and judge fidelity
dependencies: []
requirement_refs:
- FR-001
- FR-002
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
- T001
- T002
- T003
- T004
- T005
agent: "codex"
history: []
agent_profile: node-norris
authoritative_surface: src/adapters/openclaw-sop/runner.ts
create_intent:
- src/cli/sop-crosslayer-cassette.ts
- tests/cassette/sop.test.ts
execution_mode: code_change
model: gpt-6.2-astra
owned_files:
- src/cli/index.ts
- src/cli/report/behavioral.ts
- src/cli/sop-crosslayer-cassette.ts
- src/cli/memory-cassette.ts
- src/adapters/openclaw-sop/runner.ts
- src/adapters/openclaw-sop/manifest.ts
- tests/cassette/sop.test.ts
role: implementer
tags: []
shell_pid: "233882"
---
# WP01 — SOP enrollment and judge fidelity

Load the mission spec, plan, contract, research, node-norris profile and hand-back protocol. Implement only after formal claim. Reviewer is reviewer-renata.

T001. Freeze pre-edit real CLI streams, exits, v1 bytes and early errors at a reusable absolute root and fixed clock. Include unconfigured mixed/static, real inline SOP judges and native crosslayer missing-key/fallback. First repeat the research spike and run the original tests. Prove the new invocation fails before implementing it.

T002. Bind eligible rule/probe IDs and effective count plan after native load/registry resolution. Use the existing #102 constructor/start/finish and protected writer without renaming it. Validate conflicts in every known count and effective threshold before dispatch. Empty registry remains genuinely static; duplicates refuse before live calls. Use per-case validated model/hostname; distinguish missing-tape sentinel, preserve older live model/host and measured timing.

T003. Select replay ahead of env and no-op; decorate actual run client with one session across all its subject turns and both separate judge votes. Preserve judge rubric, refusal short-circuit, pass-k and k-of-n. Carry ordered typed misses from the session before native catch, tracking correct run. Surface effective fail, native grades/raw counts and existing-schema v1 diagnostics; do not append ad hoc native fields.

T004. Test missing entire tape and deleted single B judge reply despite passing native quorum; verify remaining A and all subject calls plus exact unchanged clean sibling. Same probe under two rules, changed k, late conflicting explicit count and all-refuse control. Verify two differently stamped cases never share a hostname/model or leak either via v1; assert replay factory remains untouched despite stale env alias.

T005. Run focused native/SOP/M16/#102/control tests and both strict typechecks. Provide same-root baseline proof, exact paths, red/restored evidence, numeric-anchor gate if necessary, and freeze for independent review.

## Activity Log
- 2026-11-30T18:34:00Z – codex – shell_pid=206430 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Both strict checks and build passed. The 28 untouched legacy captures including side reports matched exactly. Focused native and invariant run passed 242 tests. Actual SOP captures include distinct swapped judge requests, missing-B effective failure with native counts retained, unaffected sibling and redacted host provenance. Canonical checks passed after numeric anchors. The privacy allowance adds optional hostname-only enrollment to the existing redactor.
- 2026-11-30T18:41:44Z – codex – shell_pid=206430 – Both strict checks and build passed. The 28 untouched legacy captures including side reports matched exactly. Focused native and invariant run passed 242 tests. Actual SOP captures include distinct swapped judge requests, missing-B effective failure with native counts retained, unaffected sibling and redacted host provenance. Canonical checks passed after numeric anchors. The privacy allowance adds optional hostname-only enrollment to the existing redactor.
- 2026-11-30T18:41:49Z – codex – shell_pid=215241 – Started review via action command
- 2026-11-30T18:43:12Z – codex – shell_pid=215241 – Moved to planned
- 2026-11-30T18:43:17Z – codex – shell_pid=217027 – Started implementation via action command

- 2026-11-30 · delegated implementer · Actual public CLI red showed invalid hostname with exit 0. Eight focused tests now pass and invalid host exits 2 with no stdout or private value. Bracketed IPv6, numeric ports, hyphenated DNS, localhost and IPv4 controls pass. A malformed later case aborts preflight before earlier missing judge B executes.
- 2026-11-30T18:47:55Z – codex – shell_pid=217027 – Actual public CLI red showed invalid hostname with exit 0. Eight focused tests now pass and invalid host exits 2 with no stdout or private value. Bracketed IPv6, numeric ports, hyphenated DNS, localhost and IPv4 controls pass. A malformed later case aborts preflight before earlier missing judge B executes.
- 2026-11-30T18:48:00Z – codex – shell_pid=225863 – Started review via action command
- 2026-11-30T18:49:17Z – codex – shell_pid=225863 – Moved to planned
- 2026-11-30T18:49:24Z – codex – shell_pid=230146 – Started implementation via action command

- 2026-11-30 · delegated implementer · Both exact record to untouched replay controls failed against 7c221d8 for legitimate local service hostnames. The updated validator uses WHATWG hostname compatibility and retains numeric port and IPv6 checks. Seventy-four focused tests passed, including fail-before-dispatch and safe diagnostics.
- 2026-11-30T18:50:51Z – codex – shell_pid=230146 – Both exact record to untouched replay controls failed against 7c221d8 for legitimate local service hostnames. The updated validator uses WHATWG hostname compatibility and retains numeric port and IPv6 checks. Seventy-four focused tests passed, including fail-before-dispatch and safe diagnostics.
- 2026-11-30T18:50:56Z – codex – shell_pid=233882 – Started review via action command
- 2026-11-30T18:52:02Z – user – shell_pid=233882 – Independent exact archive of f5f9351 passed ten SOP controls. Both genuine local service recordings replay untouched without provider work. Invalid ports and hostname components fail before earlier dispatch with a safe diagnostic. IPv4, bracketed IPv6 and port controls pass. Prior exact legacy and judge-miss proof retained.
