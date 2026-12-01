---
work_package_id: WP03
title: Offline per-layer request plans and operator guidance
dependencies:
- WP02
requirement_refs:
- FR-002
- FR-004
- FR-005
- FR-006
- NFR-001
- C-001
tracker_refs: []
planning_base_branch: feat/request-budget-and-plan
merge_target_branch: feat/request-budget-and-plan
branch_strategy: Planning artifacts for this mission were generated on feat/request-budget-and-plan. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/request-budget-and-plan unless the human explicitly redirects the landing branch.
subtasks:
- T008
- T009
- T010
- T011
history: []
agent_profile: node-norris
authoritative_surface: src/cli/request-plan.ts
create_intent:
- src/cli/request-options.ts
- src/cli/request-plan.ts
- tests/integration/request-plan.test.ts
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- src/cli/memory-cassette.ts
- src/cli/skill-heartbeat-cassette.ts
- src/cli/sop-crosslayer-cassette.ts
- src/cli/index.ts
- src/cli/request-options.ts
- site/src/content/docs/guides/behavioral-conformance.md
- src/cli/request-plan.ts
- tests/integration/request-plan.test.ts
tags: []
agent: "codex"
shell_pid: "373140"
---

# WP03

- T008. Freeze actual CLI plan-selection matrix and count formulae using research. Exercise local-only paths on all commands and preserve validation before claiming a successful plan.
- T009. Implement deterministic per-layer population, run and request breakdown, exact or bounded including judge/optional branches and A2A transport. Call crosslayer dryRun; counters and planners reuse effective selections, avoid fake clients or grading.
- T010. Compare deterministic manifest plan against a full scripted run; exercise SOP guard/swap, lift blinded judge, adversarial crosslayer and A2A conditional legs through fixtures and fake senders. Include mixed static/behavioral, option overrides, replay, and plan+cap. Assert zero factories, network and artifact writes.
- T011. Document coverage and limits; rerun canonical validators, typechecks, full suite, guide build and package checks. Reconcile dependencies before integration and hand back precise paths and independent evidence.

T008–T010 include local soul/fixture preflight and replay enrollment metadata validation without constructors, cursor consumption or commands that grade. Reuse prior lane readers; shared session edits are limited to extracting read-only preflight functions.

## Activity Log

- 2026-12-01T00:43:25Z – codex – shell_pid=364773 – Started implementation via action command

- 2026-11-30 · delegated implementer · All ten offline planning routes and nineteen focused tests passed with no dispatch, and site built 21 pages. Ruling: narrowly allow existing local SOP/crosslayer preflight access and numeric-only register offsets if needed. No new runtime dependency or release action.
- 2026-12-01T00:54:19Z – codex – shell_pid=364773 – All ten offline planning routes and nineteen focused tests passed with no dispatch, and site built 21 pages. Ruling: narrowly allow existing local SOP/crosslayer preflight access and numeric-only register offsets if needed. No new runtime dependency or release action.
- 2026-12-01T00:54:21Z – codex – shell_pid=373140 – Started review via action command
