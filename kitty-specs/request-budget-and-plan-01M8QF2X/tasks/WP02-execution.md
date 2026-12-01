---
work_package_id: WP02
title: Enforce budgets and preserve ungraded case outcomes
dependencies:
- WP01
requirement_refs:
- FR-001
- FR-002
- FR-003
- FR-005
- FR-006
- NFR-001
- C-001
tracker_refs: []
planning_base_branch: feat/request-budget-and-plan
merge_target_branch: feat/request-budget-and-plan
branch_strategy: Planning artifacts for this mission were generated on feat/request-budget-and-plan. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/request-budget-and-plan unless the human explicitly redirects the landing branch.
subtasks:
- T004
- T005
- T006
- T007
history: []
agent_profile: node-norris
authoritative_surface: src/cli/index.ts
create_intent:
- tests/integration/capped-record.test.ts
- src/cli/request-options.ts
- tests/integration/request-budget.test.ts
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- src/core/cassette/store.ts
- tests/integration/capped-record.test.ts
- src/cli/index.ts
- src/cli/skills-compare.ts
- src/cli/memory-cassette.ts
- src/cli/sop-crosslayer-cassette.ts
- src/cli/skill-heartbeat-cassette.ts
- src/cli/report/behavioral.ts
- src/cli/report/static.ts
- src/core/behavioral/runner.ts
- src/core/behavioral/types.ts
- src/crosslayer/rule-survival.ts
- src/crosslayer/manifest-runner.ts
- src/adapters/memory/index.ts
- src/adapters/memory/recall.ts
- src/adapters/memory/privacy.ts
- src/adapters/memory-utilization/index.ts
- src/adapters/memory-utilization/judge.ts
- src/adapters/openclaw-sop/runner.ts
- src/adapters/openclaw-sop/judge.ts
- src/adapters/skills/trigger.ts
- src/adapters/skills/compare.ts
- src/adapters/heartbeat/index.ts
- src/adapters/tools/index.ts
- src/adapters/tools/selection.ts
- src/cli/request-options.ts
- tests/integration/request-budget.test.ts
tags: []
agent: "codex"
shell_pid: "363659"
---

# WP02

- T004. Record baseline native and v1 outputs on scripted inputs and rejected option invocation. Enumerate direct/create-on-demand factories, case enrollment and catches from research. Register cap through shared options and validate integers before I/O.
- T005. Thread a shared counter through all actual live factories and Tools private dispatch, preserving redactor, adapter wire payloads, and dead/replay isolation. Retain provider-failure handling and catch only the named denial.
- T006. At selected-case boundaries preserve completed results, report truncated and remaining budget-cut cases with identities and safe reason, and stop scheduling. Retain ordinary skips, compare native contract and cassette atomicity. Exercise report validation and exact summary counts.
- T007. Exercise five-case acceptance, cap zero/at-limit, all method variants, nested judges, conditional controls, stale/missing replay, denied record and ordinary failures. Mutate a judge bypass and wrapper order to prove controls. Return overlap reconciliation and evidence.

T006/T007 additionally enforce the capped-record transaction and identity/counter matrix in contracts/request-accounting.md. Exercise both fresh and prefilled targets after a successful case and inject a publication failure. Compare complete file inventory and raw bytes; uncapped publication keeps its original contract.

## Activity Log

- 2026-12-01T00:23:20Z – codex – shell_pid=344480 – Assigned agent via action command

- 2026-11-30 · delegated implementer · All nine model routes, temporary provider-free red mutations, exact raw cut and v1 error evidence, replay zero, judges and transactional recorder proven. Final focused 24/24, full 2688/3 skips, strict typechecks and canonical pass. Ruling: numeric-only existing rubric offsets.
- 2026-12-01T00:42:16Z – codex – shell_pid=344480 – All nine model routes, temporary provider-free red mutations, exact raw cut and v1 error evidence, replay zero, judges and transactional recorder proven. Final focused 24/24, full 2688/3 skips, strict typechecks and canonical pass. Ruling: numeric-only existing rubric offsets.
- 2026-12-01T00:42:17Z – codex – shell_pid=363659 – Started review via action command
