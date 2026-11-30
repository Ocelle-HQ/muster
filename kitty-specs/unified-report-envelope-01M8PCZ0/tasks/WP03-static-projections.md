---
work_package_id: WP03
title: Project static and aggregate verdicts
dependencies:
- WP02
requirement_refs:
- FR-002
- FR-005
- FR-006
- FR-007
- FR-008
- FR-009
- FR-016
- FR-017
- FR-019
- FR-020
- C-001
- C-002
- C-007
tracker_refs: []
planning_base_branch: feat/unified-report-envelope
merge_target_branch: feat/unified-report-envelope
branch_strategy: Planning artifacts for this mission were generated on feat/unified-report-envelope. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/unified-report-envelope unless the human explicitly redirects the landing branch.
subtasks:
- T010
- T011
- T012
- T013
agent: "codex"
history: []
agent_profile: node-norris
authoritative_surface: src/cli/report/static.ts
create_intent:
- src/cli/report/static.ts
- tests/report/static-projections.test.ts
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- src/cli/index.ts
- src/cli/report/static.ts
- tests/report/static-projections.test.ts
role: implementer
tags: []
shell_pid: "44842"
---
# WP03 — Project static and aggregate verdicts

## ⚡ Do This First: Load Agent Profile

Load node-norris using the approved profile loader. Read the approved spec, plan, research and task hand-back rules. Work in the materialized lane only. Reviewer is reviewer-renata / gpt-6.2-astra.

## Branch strategy

The orchestrator invokes `spec-kitty agent action implement WP03 --agent codex --mission unified-report-envelope-01M8PCZ0` after dependency approval. Work only in the lane assigned by lanes.json, with no Git/GitHub writes. Feature integration targets feat/unified-report-envelope; the release PR targets main.

## T010 — Project check and conformance cases

Group RFC-1 findings by rubric section and one (unsectioned) fallback per input. Include multiple findings within a section. Project heartbeat/A2A check canonical modes unchanged on stdout. Exercise optional coordinates and logical paths separately.

## T011 — Map suites and findings

Project CTS filtered/pass/fail and memory, memory-utilization, tools and skprofile. Memory uses one synthetic case with its original findings. Cover native severity, absent severity, warning-only output, skipped and errored status, rule references, stable fingerprint and source-supported locations. Use pure inputs from the real command run.

## T012 — Integrate completed static command surfaces

Attach to approved check, CTS, memory, memory-utilization, tools and skprofile branches only when each supports all of its modes. Provide static projections for the mixed commands consumed by WP04. Keep option registration for incomplete mixed groups private until WP04.

## T013 — Prove static compatibility

Run table-driven fixture tests through actual CLI, with both structural and semantic validation. Compare relevant baseline stdout/stderr/status controls against shared harness; verify no duplicate warning, no report unless requested and stable paths for two same-basename inputs. Run CI typechecks plus build.

## Hand-back and review

Use a single heavy wrapper per heavy command and run jobs sequentially. Retain local raw proof in unique scratch paths. Return an Activity Log entry for the orchestrator to append with owned files, exceptions, exact control outputs and restored clean gates. Orchestrator owns staging, scope/key checks, Git/GitHub actions and integration. Reviewer independently repeats acceptance and red controls.

## Activity Log
- 2026-11-30T15:01:55Z – codex – shell_pid=30097 – Started implementation via action command

- 2026-11-30 · delegated implementer · Static projections and five numeric rubric anchors. Final focused 79, full 2149 passed and 3 skipped, strict source/test checks, build, exact parity across 76 original and report-enabled triples. Tools diagnostics omit upstream error text with verified negative control.
- 2026-11-30T15:09:38Z – codex – shell_pid=30097 – Static projections and five numeric rubric anchors. Final focused 79, full 2149 passed and 3 skipped, strict source/test checks, build, exact parity across 76 original and report-enabled triples. Tools diagnostics omit upstream error text with verified negative control.
- 2026-11-30T15:09:41Z – codex – shell_pid=44842 – Started review via action command
- 2026-11-30T15:10:52Z – user – shell_pid=44842 – Independent review approved 4abdfd3. Focused 22 passed and both strict compilers passed. Scratch mutation restored raw provider error and failed on leaked sentinel. Side report preserves outcomes, legacy providers and bytes, and approved rubric edits update only numeric anchors.
