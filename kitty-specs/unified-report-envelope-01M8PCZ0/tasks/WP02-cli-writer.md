---
work_package_id: WP02
title: Build the CLI writer and parity harness
dependencies:
- WP01
requirement_refs:
- FR-010
- FR-011
- FR-012
- FR-016
- FR-017
- C-001
- C-002
- C-003
- C-005
- NFR-001
tracker_refs: []
planning_base_branch: feat/unified-report-envelope
merge_target_branch: feat/unified-report-envelope
branch_strategy: Planning artifacts for this mission were generated on feat/unified-report-envelope. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/unified-report-envelope unless the human explicitly redirects the landing branch.
subtasks:
- T006
- T007
- T008
- T009
agent: "codex"
history: []
agent_profile: node-norris
authoritative_surface: src/cli/report/writer.ts
create_intent:
- src/cli/report/writer.ts
- src/cli/report/options.ts
- tests/report/writer.test.ts
- tests/report/legacy-harness.ts
- tests/report/freeze-clock.cjs
- tests/report/injected-client.mts
- tests/report/legacy-matrix.json
- tests/report/capture-legacy.ts
execution_mode: code_change
model: gpt-6.2-astra
owned_files:
- src/cli/index.ts
- src/cli/report/writer.ts
- src/cli/report/options.ts
- tests/report/writer.test.ts
- tests/report/legacy-harness.ts
- tests/report/freeze-clock.cjs
- tests/report/injected-client.mts
- tests/report/legacy-matrix.json
- tests/report/capture-legacy.ts
role: implementer
tags: []
shell_pid: "27759"
---
# WP02 — Build the CLI writer and parity harness

## ⚡ Do This First: Load Agent Profile

Load node-norris using the approved profile loader. Read the approved spec, plan, research and task hand-back rules. Work in the materialized lane only. Reviewer is reviewer-renata / gpt-6.2-astra.

## Branch strategy

The orchestrator invokes `spec-kitty agent action implement WP02 --agent codex --mission unified-report-envelope-01M8PCZ0` after dependency approval. Work only in the lane assigned by lanes.json, with no Git/GitHub writes. Feature integration targets feat/unified-report-envelope; the release PR targets main.

## T006 — Maintain the baseline comparison harness

The control revision is 37782d5c3391c9e99329546757e7bc242646ee56. Verify all 228 raw stdout, stderr and exit-file digests for the 76 rows with sha256sum -c streams.sha256. Run the baseline and each candidate variant as separate OS child processes staged successively at the identical physical root, cwd and input paths. Ship the complete enumeration and invocation recipes in tests/report/legacy-matrix.json, and a reusable capture runner in tests/report/capture-legacy.ts. Preserve OS byte boundaries and derive any controlled manifests locally. Port the 76-observation scratch harness into reproducible tests using frozen clock, deterministic injected responses, identical absolute execution paths, locale and timezone. Launch each side as a real separate child process at the same absolute root in succession. Hold cwd, cassette paths and clock constant. Capture OS streams including console.warn and Commander output. Compare byte buffers and integer statuses with the untouched product baseline. Preserve empty streams, trailing bytes, alias warnings and replay side effects. New controls stay offline.

## T007 — Define options and status handling

Provide reusable per-command registration for report dir, json-only list, transcripts and timing. Reject unsupported formats. Keep resolve excluded. Publish flags only once all branches of that command emit. Use the final command status including thrown ExecutionError; write failure appends a stderr diagnostic and preserves stdout/status.

## T008 — Implement deterministic identity and atomic writes

Use safe layer/command plus digest of portable logical input identity. Document same-basename and outside-root handling. Use canonical UTF-8 bytes without trailing newline/BOM. Publish via exclusive sibling temp and atomic replacement, claim an absent destination without clobbering a racing creator; coordinate writers and validate existing artifact structure, semantics and identity before replacement. Reject source-input aliases, symlinks and unrelated files and preserve unrelated/existing input bytes on failure; clean temp files after mid-write/rename faults. Verify independent paths, safe reruns and no silent overwrite.

## T009 — Exercise the writer boundary

Test invalid list, resolve refusal, parent-is-file and injected failure after temp creation, preserving an existing artifact, source input and unrelated pre-existing temp. Race two writers against an absent destination. Verify no added stdout/stderr on success, nonzero conformance exits survive failure, deterministic filenames, and canonical arrays retain semantic ordering. Integrated layer registration and all-mode parity follow when emitters exist.

## Hand-back and review

Use a single heavy wrapper per heavy command and run jobs sequentially. Retain local raw proof in unique scratch paths. Return an Activity Log entry for the orchestrator to append with owned files, exceptions, exact control outputs and restored clean gates. Orchestrator owns staging, scope/key checks, Git/GitHub actions and integration. Reviewer independently repeats acceptance and red controls.

## Activity Log
- 2026-11-30T14:51:46Z – codex – shell_pid=21047 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Nine owned paths. Writer and contract suite 31 passed, 76 raw baseline pairs exactly matched, full runtime suite 2127 passed and three skipped. Build, both type checks, rubric and register passed.
- 2026-11-30T14:59:59Z – codex – shell_pid=21047 – Nine owned paths. Writer and contract suite 31 passed, 76 raw baseline pairs exactly matched, full runtime suite 2127 passed and three skipped. Build, both type checks, rubric and register passed.
- 2026-11-30T15:00:01Z – codex – shell_pid=27759 – Started review via action command

- 2026-11-30 · Independent review approved 638fdc2. All 23 writer tests passed. Same-root legacy process pairs fully matched, and final import placement preserves rubric citations.
- 2026-11-30T15:01:12Z – user – shell_pid=27759 – Independent review verified 23 writer tests and exact legacy parity.
