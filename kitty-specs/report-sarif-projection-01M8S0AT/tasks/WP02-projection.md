---
work_package_id: WP02
title: Render deterministic local SARIF from shared report evidence
dependencies:
- WP01
requirement_refs:
- FR-001
- FR-003
- FR-004
- FR-005
- FR-006
- FR-008
- FR-009
- FR-010
- FR-011
- FR-012
- FR-013
- C-002
- C-003
- C-005
- NFR-001
tracker_refs: []
planning_base_branch: feat/wave-3-96
merge_target_branch: feat/wave-3-96
branch_strategy: Planning artifacts for this mission were generated on feat/wave-3-96. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/wave-3-96 unless the human explicitly redirects the landing branch.
subtasks:
- T004
- T005
- T006
- T007
history: []
agent_profile: node-norris
authoritative_surface: src/core/report/projections/sarif.ts
create_intent:
- src/core/report/projections/sarif.ts
- tests/report/sarif.test.ts
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- src/core/report/projections/sarif.ts
- src/core/report/index.ts
- tests/report/sarif.test.ts
tags: []
agent: "codex"
shell_pid: "615421"
---

# Render deterministic local SARIF from shared report evidence

- **T004** Start red for fabricated line 1, logical-only mistaken URI, behavioral-only/mixed/unknown historical grades, unioned rules and fabricated passing result. Include distinct case indices with duplicate IDs, suite lint plus trials and mixed nested merge.
- **T005** Implement shared pure renderer and identity/integrity check with versioned marker in allowed run.properties. Canonical serialization only, no adapters, I/O or clock. Test tampered output and wrong input/command separately.
- **T006** Implement typed static attribution, explicit exclusions, truthful URI/region, normalized levels, native severity, cases, stable partialFingerprints, external waivers and supplied baseline states. Exercise all three levels, unchanged+waiver together, all four historical baselineState values and optional fields.
- **T007** Verify two generations, frozen input unchanged, multi-source location isolation, path segment encoding, line movement versus renamed path and paired duplicates using actual public fingerprints. Use approved privacy-projected sentinel report construction, verify free-text/URLs never rebound to private sources.

T004/T006 acceptance includes one Memory case index with both passive lint and behavioral execution. Assert the exact catalog-backed memory/staleness or memory/contradiction result retains its fingerprint and supplied waiver, recall/privacy and an unknown mixed-case rule are excluded, no physical URI is fabricated, and an invocation warning survives merge. Compare native CTS conformance findings with expectation-mismatch grading.

## Activity Log

- 2026-12-01T14:42:39Z – codex – shell_pid=597778 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Thirty-eight focused tests passed. Exact native fingerprint and suppression, mixed Memory, missing location and privacy controls passed. Strict and build gates running separately.
- 2026-12-01T14:46:29Z – codex – shell_pid=597778 – Thirty-eight focused tests passed. Exact native fingerprint and suppression, mixed Memory, missing location and privacy controls passed. Strict and build gates running separately.
- 2026-12-01T14:46:32Z – codex – shell_pid=606432 – Started review via action command
- 2026-12-01T14:47:52Z – codex – shell_pid=606432 – Moved to planned
- 2026-12-01T14:47:54Z – codex – shell_pid=611135 – Started implementation via action command

- 2026-11-30 · delegated implementer · Actual mixed Tools output reproduced dropped lint before fix. Static catalog findings preserved through merge, with behavioral and unknown exclusions visible. Thirty-nine focused tests passed.
- 2026-12-01T14:49:50Z – codex – shell_pid=611135 – Actual mixed Tools output reproduced dropped lint before fix. Static catalog findings preserved through merge, with behavioral and unknown exclusions visible. Thirty-nine focused tests passed.
- 2026-12-01T14:49:54Z – codex – shell_pid=615421 – Started review via action command
- 2026-12-01T14:51:22Z – user – shell_pid=615421 – Independent exact archive reproduced mixed native Tools lint directly and after merge. All six focused tests passed. Behavioral details excluded, warning remains, no added public fields.
