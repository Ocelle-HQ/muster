---
work_package_id: WP03
title: Apply policy at the CLI and publish files safely
dependencies:
- WP01
- WP02
requirement_refs:
- FR-001
- FR-002
- FR-003
- FR-004
- FR-005
- NFR-001
tracker_refs: []
planning_base_branch: feat/wave-2-147
merge_target_branch: feat/wave-2-147
branch_strategy: Planning artifacts for this mission were generated on feat/wave-2-147. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/wave-2-147 unless the human explicitly redirects the landing branch.
subtasks:
- T009
- T010
- T011
- T012
history: []
agent_profile: node-norris
authoritative_surface: src/cli/report/policy-options.ts
create_intent:
- src/cli/report/policy-options.ts
- tests/report/finding-policy-cli.test.ts
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- src/cli/report/policy-options.ts
- src/cli/report/options.ts
- src/cli/report/privacy.ts
- src/cli/index.ts
- tests/report/finding-policy-cli.test.ts
tags: []
agent: "codex"
shell_pid: "576162"
---

# Apply policy at the CLI and publish files safely

- **T009** Show old command rejects flags. Register explicit policy flags only on relevant existing report commands; enforce option combinations, read as-of once at CLI UTC boundary. Validate policy syntax and strict offline route eligibility before constructing a sender, then validate against whole indexed target population before mutation.
- **T010** Use existing in-memory projection with or without report output, #144 redactor, original gate and native statuses. Publish optional report annotations and unique suppressed occurrence counts; emit gate summary/diagnostics and return actual gate exit. Keep all existing report-only behavior unchanged.
- **T011** Create deterministic baseline and safe explicit prune. Refuse source/policy/report identity collisions, narrowed, incomplete or failed inventory, and malformed or ambiguous targets before replacement; recheck original snapshot under exclusive publication ownership; preserve surviving values/order and unchanged bytes on no-op. No write on ordinary evaluation. Fail explicit policy or requested report side-file I/O at exit 2; finish the requested side file before any mutation. Preserve report-only diagnostic behavior when policy flags are absent.
- **T012** Exercise child CLI JSON/human/no report/with report, stale/prune and expected exit 0/1/2, colliding filenames/aliases, narrowed prune, concurrent change, failed replacement, side-file failure, no provider/replay admission, report redaction of owner/reason, immutable no-flag capture, real unaffected error cause. Run each with fixed --as-of or injected fixed boundary clock.

## Activity Log

- 2026-12-01T13:19:00Z – codex – shell_pid=555806 – Started implementation via action command

- 2026-11-30 · delegated implementer · Both strict checks, build, 78 targeted tests and both canonical validators pass. Existing twelve report JSONs plus two controls remain byte-identical. Baseline red rejected the missing options. Policy uses passive-only admission and independent report/native exit.
- 2026-12-01T13:29:55Z – codex – shell_pid=555806 – Both strict checks, build, 78 targeted tests and both canonical validators pass. Existing twelve report JSONs plus two controls remain byte-identical. Baseline red rejected the missing options. Policy uses passive-only admission and independent report/native exit.
- 2026-12-01T13:29:57Z – codex – shell_pid=571875 – Started review via action command
- 2026-12-01T13:32:47Z – codex – shell_pid=571875 – Moved to planned
- 2026-12-01T13:32:50Z – codex – shell_pid=574826 – Started implementation via action command

- 2026-11-30 · delegated implementer · Exact prior permissive RFC check incorrectly pruned a strict waiver. Candidate exits 2 before report or waiver writes. Strict default and ordinary permissive paths retain expected behavior. Thirty-nine focused tests, both typechecks and citation passed.
- 2026-12-01T13:34:19Z – codex – shell_pid=574826 – Exact prior permissive RFC check incorrectly pruned a strict waiver. Candidate exits 2 before report or waiver writes. Strict default and ordinary permissive paths retain expected behavior. Thirty-nine focused tests, both typechecks and citation passed.
- 2026-12-01T13:34:21Z – codex – shell_pid=576162 – Started review via action command
- 2026-12-01T13:35:10Z – user – shell_pid=576162 – Independent exact archive reproduced the original narrowed prune. Corrected permissive RFC mode exits 2 before outputs, preserves original waiver bytes and leaves ordinary permissive and strict defaults unchanged. All 39 focused tests passed.
