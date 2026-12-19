---
work_package_id: WP02
title: Identify actionable static findings and native residual failures
dependencies:
- WP01
requirement_refs:
- FR-002
- FR-005
- FR-006
- C-001
tracker_refs: []
planning_base_branch: feat/wave-2-147
merge_target_branch: feat/wave-2-147
branch_strategy: Planning artifacts for this mission were generated on feat/wave-2-147. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/wave-2-147 unless the human explicitly redirects the landing branch.
subtasks:
- T005
- T006
- T007
- T008
history: []
agent_profile: node-norris
authoritative_surface: src/cli/report/finding-attribution.ts
create_intent:
- src/cli/report/finding-attribution.ts
- tests/report/finding-attribution.test.ts
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- src/cli/report/finding-attribution.ts
- src/cli/report/static.ts
- src/cli/report/behavioral.ts
- src/cli/index.ts
- tests/report/finding-attribution.test.ts
tags: []
agent: "codex"
shell_pid: "553201"
---

# Identify actionable static findings and native residual failures

- **T005** Inventory all twelve command groups against their existing native pass/fail conditions and suite/case/trial projection sites. Trace each static eligibility decision to native outcomes and the residual independent failures. Identify genuine missing owned surface before implementing.
- **T006** Implement a policy-only in-memory attribution map with occurrence selectors and residual causes. Carry native result evidence through projection including suite-level, mixed static/behavioral, preflight and expected-negative manifests. Avoid changes in ordinary serialized reports, case IDs, counts and fingerprint.
- **T007** Verify true Heartbeat advisory plus benign info, RFC static error, suite-only skprofile, mixed failed behavioral trial and a known errored case, CTS failure without a grade, positive and inverted expectations. A passed native case with an expected finding must never create a new gate failure.
- **T008** Compare unchanged no-policy native output and #144 fixtures; send native attribution table and exact uncovered paths to independent reviewer.

## Activity Log

- 2026-12-01T12:58:51Z – codex – shell_pid=516736 – Started implementation via action command

- 2026-11-30 · delegated implementer · Eighty-eight focused tests, both typechecks, build, canonical docs checks and twelve unchanged existing report JSON files. Exact no-attribution and Heartbeat native exit fail before implementation. Scope adds data-only existing-native observation and numeric citation offsets.
- 2026-12-01T13:13:18Z – codex – shell_pid=516736 – Eighty-eight focused tests, both typechecks, build, canonical docs checks and twelve unchanged existing report JSON files. Exact no-attribution and Heartbeat native exit fail before implementation. Scope adds data-only existing-native observation and numeric citation offsets.
- 2026-12-01T13:13:21Z – codex – shell_pid=546298 – Started review via action command
- 2026-12-01T13:15:06Z – codex – shell_pid=546298 – Moved to planned
- 2026-12-01T13:15:09Z – codex – shell_pid=549739 – Started implementation via action command

- 2026-11-30 · delegated implementer · The actual invalid descriptor and valid pin mismatch each failed the old attribution control. Ten exact focused tests and twelve unchanged existing report bytes pass. Reached drift and expected-negative behavior remain separate. Only projector and test changed.
- 2026-12-01T13:18:16Z – codex – shell_pid=549739 – The actual invalid descriptor and valid pin mismatch each failed the old attribution control. Ten exact focused tests and twelve unchanged existing report bytes pass. Reached drift and expected-negative behavior remain separate. Only projector and test changed.
- 2026-12-01T13:18:19Z – codex – shell_pid=553201 – Started review via action command
- 2026-12-01T13:18:53Z – user – shell_pid=553201 – Independent exact re-review reproduced invalid descriptor, bad pin and reached drift. Early failures mark only causes actually evaluated and no invented expected-negative residual. All twelve tracked report artifacts remain byte-identical. Exact broader verification passed 92 tests.
