---
work_package_id: WP02
title: Compare observed behavioral populations
dependencies:
- WP01
requirement_refs:
- FR-004
- FR-005
- FR-006
- C-001
- NFR-001
tracker_refs: []
planning_base_branch: feat/wave-2-151
merge_target_branch: feat/wave-2-151
branch_strategy: Planning artifacts for this mission were generated on feat/wave-2-151. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/wave-2-151 unless the human explicitly redirects the landing branch.
subtasks:
- T004
- T005
- T006
history: []
agent_profile: node-norris
authoritative_surface: src/core/report/diff-stats.ts
create_intent:
- src/core/report/diff-stats.ts
- tests/report/diff-statistics.test.ts
- src/core/report/diff.ts
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- src/core/report/diff-stats.ts
- src/core/report/diff.ts
- tests/report/diff-statistics.test.ts
tags: []
agent: "codex"
shell_pid: "548207"
---

# Compare observed behavioral populations

- **T004.** Prove the two real projection shapes in contracts/comparison.md. Use a deterministic scripted Tools selection manifest and recorded behave fixtures. Assert each emitted identity, denominator, per-case method and model/authority provenance; do not extend report schema.
- **T005.** Implement paired stats in head/base orientation, reversal, zero discordance, missing outcomes, plug-in MDE only for supported independent units. Unpaired aggregate/unequal/unknown schedules report proportions and reasons. Use real exported functions and hand-tallied four cells; confirm differences, weak and reverse controls.
- **T006.** Join settings per originating suite/case, never merger-wide. Surface unknown/different requested model, method, sample counts, role/setting mixtures and rule authority, including changed/no authority suppressing confirmed directions. Cover skipped/errors and stale partial reruns. Expose one result to both renderers.

WP01 owns creation of src/core/report/diff.ts. WP02 extends that file only after WP01 is approved and its dependency is merged into the lane. The create_intent entry permits primary-checkout preflight before WP01 creates the file.

## Activity Log

- 2026-12-01T13:03:16Z – codex – shell_pid=527921 – Started implementation via action command

- 2026-11-30 · delegated implementer · Both strict checks and 121 focused tests pass. Actual scripted local Tools reports prove paired regression and reverse improvement, while missing model, authority, changed schedules, stale and weak data suppress direction. Legacy Skills controls stay byte-identical.
- 2026-12-01T13:10:17Z – codex – shell_pid=527921 – Both strict checks and 121 focused tests pass. Actual scripted local Tools reports prove paired regression and reverse improvement, while missing model, authority, changed schedules, stale and weak data suppress direction. Legacy Skills controls stay byte-identical.
- 2026-12-01T13:10:19Z – codex – shell_pid=541802 – Started review via action command
- 2026-12-01T13:12:09Z – codex – shell_pid=541802 – Moved to planned
- 2026-12-01T13:12:11Z – codex – shell_pid=544280 – Started implementation via action command

- 2026-11-30 · delegated implementer · Two producer and model red controls pass after correction. Current saved trials with unproven stimuli retain descriptive paired statistics, omit MDE and stay inconclusive. Both strict TypeScript checks and 122 focused tests pass. Four native Skills controls stay byte-identical.
- 2026-12-01T13:14:08Z – codex – shell_pid=544280 – Two producer and model red controls pass after correction. Current saved trials with unproven stimuli retain descriptive paired statistics, omit MDE and stay inconclusive. Both strict TypeScript checks and 122 focused tests pass. Four native Skills controls stay byte-identical.
- 2026-12-01T13:14:10Z – codex – shell_pid=548207 – Started review via action command
- 2026-12-01T13:15:16Z – user – shell_pid=548207 – Independent exact re-review reproduced the prior same-stimulus and path-shaped model probes. The result is descriptive and inconclusive, with safe opacity and no MDE. Eighty-six independent tests passed and native Skills output remains byte-identical.
