---
work_package_id: WP06
title: Wire per-suite evidence and model opt-in
dependencies:
- WP03
- WP04
- WP05
requirement_refs:
- FR-002
- FR-003
- FR-004
- FR-005
- C-001
tracker_refs: []
planning_base_branch: feat/report-v1-binding
merge_target_branch: feat/report-v1-binding
branch_strategy: Planning artifacts for this mission were generated on feat/report-v1-binding. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/report-v1-binding unless the human explicitly redirects the landing branch.
subtasks:
- T016
- T017
- T018
history: []
agent_profile: node-norris
authoritative_surface: src/cli/report/options.ts
create_intent:
- tests/report/binding-cli.test.ts
- tests/report/binding-privacy.test.ts
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- src/cli/index.ts
- src/cli/report/options.ts
- src/cli/report/privacy.ts
- src/cli/report/static.ts
- src/cli/report/behavioral.ts
- src/cli/report/writer.ts
- src/cli/request-plan.ts
- src/cli/memory-cassette.ts
- src/cli/sop-crosslayer-cassette.ts
- src/cli/skill-heartbeat-cassette.ts
- src/core/cassette/store.ts
- tests/report/binding-cli.test.ts
- tests/report/binding-privacy.test.ts
tags: []
agent: "codex"
shell_pid: "469514"
---

# Wire per-suite evidence and model opt-in

- **T016** Reproduce the baseline limitation at this scope with a focused offline control, record exact observed inputs and outputs, and check contract and source preconditions.
- **T017** Wire the twelve command groups through normal handlers, shared CLI finalizer, cassette and projection path. Attach binding, ruleRevisions, method and role records only to their source suites, join executions to final suite case order using zero-based caseIndex even for duplicate IDs and skipped cases, preserve privacy transformations and reference integrity. Keep write ownership reads out. Exercise every combination of transcript,timing,model, nested secret collisions, static/live/replay observations and fatal handling. Preserve unmodified privacy controls and process-level native output.
- **T018** Demonstrate the corrected green and a relevant targeted mutation, run typechecks and applicable existing tests; hand back exact modified paths and observed results. Leave integration and remote actions to orchestration.

## Activity Log

- 2026-12-01T11:46:26Z – codex – shell_pid=455294 – Started implementation via action command

- 2026-11-30 · delegated implementer · Twenty-six CLI/privacy controls and combined 232 tests pass, with one Windows-only skip. New evidence includes consumed bytes, admitted methods and scoped replay. Both strict typechecks, build, canonical docs checks and numeric anchors pass. Native output and installed package proofs run separately. Matched replay provenance and numeric-only citations authorized.
- 2026-12-01T11:57:26Z – codex – shell_pid=455294 – Twenty-six CLI/privacy controls and combined 232 tests pass, with one Windows-only skip. New evidence includes consumed bytes, admitted methods and scoped replay. Both strict typechecks, build, canonical docs checks and numeric anchors pass. Native output and installed package proofs run separately. Matched replay provenance and numeric-only citations authorized.
- 2026-12-01T11:57:28Z – codex – shell_pid=462513 – Started review via action command
- 2026-12-01T11:59:07Z – codex – shell_pid=462513 – Moved to planned
- 2026-12-01T11:59:09Z – codex – shell_pid=464775 – Started implementation via action command

- 2026-11-30 · delegated implementer · Four red controls detect false CTS grading, replacement external identity, protected fingerprint dependence and absent-model option shape. Corrected runtime observes graded CTS slots only, binds existing external input ID to first captured bytes, omits private fingerprint components, preserves absent options and scope. One hundred focused and both strict/build/canonical checks pass.
- 2026-12-01T12:02:10Z – codex – shell_pid=464775 – Four red controls detect false CTS grading, replacement external identity, protected fingerprint dependence and absent-model option shape. Corrected runtime observes graded CTS slots only, binds existing external input ID to first captured bytes, omits private fingerprint components, preserves absent options and scope. One hundred focused and both strict/build/canonical checks pass.
- 2026-12-01T12:02:12Z – codex – shell_pid=466003 – Started review via action command
- 2026-12-01T12:03:25Z – codex – shell_pid=466003 – Moved to planned
- 2026-12-01T12:03:28Z – codex – shell_pid=466967 – Started implementation via action command

- 2026-11-30 · delegated implementer · Red Heartbeat regression shows digest identity changes when an external manifest path includes a dot segment. Corrected matching preserves native path traversal while using the known captured digest; raw identity and report remain exact. Ninety-eight focused tests passed with one skip; strict, build and canonical gates passed.
- 2026-12-01T12:05:05Z – codex – shell_pid=466967 – Red Heartbeat regression shows digest identity changes when an external manifest path includes a dot segment. Corrected matching preserves native path traversal while using the known captured digest; raw identity and report remain exact. Ninety-eight focused tests passed with one skip; strict, build and canonical gates passed.
- 2026-12-01T12:05:08Z – codex – shell_pid=467779 – Started review via action command
- 2026-12-01T12:06:52Z – codex – shell_pid=467779 – Moved to planned
- 2026-12-01T12:06:55Z – codex – shell_pid=468664 – Started implementation via action command

- 2026-11-30 · delegated implementer · Red detects separator and parent spelling identity mismatches. Heartbeat passes its actual native loader path, exact capture matching is restored for other readers, and raw traversal semantics are retained. One hundred five focused tests passed with one skip; strict, build and canonical gates clean.
- 2026-12-01T12:08:31Z – codex – shell_pid=468664 – Red detects separator and parent spelling identity mismatches. Heartbeat passes its actual native loader path, exact capture matching is restored for other readers, and raw traversal semantics are retained. One hundred five focused tests passed with one skip; strict, build and canonical gates clean.
- 2026-12-01T12:08:33Z – codex – shell_pid=469514 – Started review via action command
- 2026-12-01T12:09:25Z – user – shell_pid=469514 – Independent arbiter and correctness cleared exact 3a4591e. Heartbeat uses its native canonical manifest for capture, including three verified alias spellings with replacement. Other raw reader semantics retained. Approved earlier CTS, disclosure-safe fingerprints and byte-accurate external IDs. Final 33 focused, 105 broader one skip and strict type/build/canonical green; 304 native compatibility invocations and offline tarball proof retained.
