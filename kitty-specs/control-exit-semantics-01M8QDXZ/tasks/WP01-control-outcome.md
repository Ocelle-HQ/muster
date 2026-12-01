---
work_package_id: WP01
title: Count verified Skills discrimination controls as passed
dependencies: []
requirement_refs:
- FR-001
- FR-002
- FR-003
- FR-004
- FR-005
- C-001
- NFR-001
tracker_refs: []
planning_base_branch: feat/control-exit-semantics
merge_target_branch: feat/control-exit-semantics
branch_strategy: Planning artifacts for this mission were generated on feat/control-exit-semantics. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/control-exit-semantics unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
history: []
agent_profile: node-norris
authoritative_surface: src/cli/index.ts
create_intent: []
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- src/cli/index.ts
- tests/skills/cli.test.ts
- tests/report/fixtures/legacy-expected.json
- site/src/content/docs/reference/cli.md
tags: []
agent: "codex"
shell_pid: "327313"
---

# WP01

- **T001.** Run the original CLI with a healthy positive sibling and clean/no-call control, a deliberately raw-passing control, and high-trigger near misses as a wrong-axis control. Record native counts/exit and the actual report v1 outcome. Add offline red cases for these, injected transport failure, partial errors on either axis, zero observed runs on either axis and stale/missing replay. Verify absence and A2A controls through existing fixtures.
- **T002.** Apply the shipped #76 guard only for manifest-declared Skills controls with a graded verdict, requiring no cassette staleness. Preserve raw and axis observations, expose native `graderRawPassed` and `controlDiscriminated` and their same-named boolean values in report case `evidence.measurements`, and assert effective case status, counts and exit. Compute `controlDiscriminated = checkControlDiscriminated(raw).discriminated && !hasStale`; prove false on stale or axis errors with a raw verdict, and omit both fields for ungraded, skipped or undeclared cases. Preserve original aggregate rates. Preserve direct grading and A2A.
- **T003.** Update bounded CLI tests and scoped legacy Skills rows when byte comparison shows affected outcomes. Keep #73's approach and direct CTS checks. Document the compatibility delta. Run focused, type, build and canonical gates and hand back evidence.

## Activity Log

- 2026-11-30T23:58:06Z – codex – shell_pid=311435 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Seven baseline reds; targeted 145 passed with two live skips, 76 legacy cases, strict build, canonical docs and 21-page site passed. Ruling: allow only numeric relocation of the three existing register anchors displaced by the Skills insertion. Intentional tracked outcomes affect exactly four legacy outputs.
- 2026-12-01T00:05:18Z – codex – shell_pid=311435 – Seven baseline reds; targeted 145 passed with two live skips, 76 legacy cases, strict build, canonical docs and 21-page site passed. Ruling: allow only numeric relocation of the three existing register anchors displaced by the Skills insertion. Intentional tracked outcomes affect exactly four legacy outputs.
- 2026-12-01T00:05:20Z – codex – shell_pid=327313 – Started review via action command
