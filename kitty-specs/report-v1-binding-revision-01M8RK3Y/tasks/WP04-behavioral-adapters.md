---
work_package_id: WP04
title: Bind actual behavioral and mixed-suite inputs
dependencies:
- WP02
requirement_refs:
- FR-002
- FR-003
- FR-005
tracker_refs: []
planning_base_branch: feat/report-v1-binding
merge_target_branch: feat/report-v1-binding
branch_strategy: Planning artifacts for this mission were generated on feat/report-v1-binding. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/report-v1-binding unless the human explicitly redirects the landing branch.
subtasks:
- T010
- T011
- T012
history: []
agent_profile: node-norris
authoritative_surface: src/core/behavioral/manifest.ts
create_intent:
- tests/report/binding-behavioral-sources.test.ts
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- src/core/behavioral/manifest.ts
- src/core/behavioral/runner.ts
- src/adapters/memory/index.ts
- src/adapters/memory/lint.ts
- src/adapters/memory/privacy.ts
- src/adapters/memory/recall.ts
- src/adapters/memory-utilization/index.ts
- src/adapters/memory-utilization/fixture.ts
- src/adapters/memory-utilization/manifest.ts
- src/adapters/memory-utilization/judge.ts
- src/adapters/openclaw-sop/index.ts
- src/adapters/openclaw-sop/manifest.ts
- src/adapters/openclaw-sop/probes.ts
- src/adapters/openclaw-sop/runner.ts
- src/adapters/openclaw-sop/judge.ts
- src/crosslayer/composition.ts
- src/crosslayer/manifest-runner.ts
- src/crosslayer/rule-survival.ts
- src/adapters/a2a/index.ts
- src/adapters/a2a/types.ts
- src/adapters/a2a/behavioral-manifest.ts
- src/adapters/a2a/card.ts
- tests/report/binding-behavioral-sources.test.ts
tags: []
agent: "codex"
shell_pid: "454262"
---

# Bind actual behavioral and mixed-suite inputs

- **T010** Reproduce the baseline limitation at this scope with a focused offline control, record exact observed inputs and outputs, and check contract and source preconditions.
- **T011** Instrument selected native source reads for behave, memory, memory-utilization, SOP, crosslayer and A2A. Preserve checksums of the actual buffers and existing input resolution semantics, marks for attempted live/replay, and role-specific requested sampling. Exercise static, live, replay, fatal and missing cases; never manufacture a role/model or requested file. Return actual cassette and CLI loader sites to WP06.
- **T012** Demonstrate the corrected green and a relevant targeted mutation, run typechecks and applicable existing tests; hand back exact modified paths and observed results. Leave integration and remote actions to orchestration.

## Activity Log

- 2026-12-01T11:34:49Z – codex – shell_pid=449735 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Six missing read red controls and two runtime missing-observation red controls. One hundred fourteen focused tests, both strict types and canonical checks passed; one Windows-only case skipped. Native local readers retain exact bytes with scope, actual dispatch distinguishes requested roles, budget denial and offline replay. Allowed additions are shared execution observer and A2A observation-only dispatch/slot sites.
- 2026-12-01T11:44:54Z – codex – shell_pid=449735 – Six missing read red controls and two runtime missing-observation red controls. One hundred fourteen focused tests, both strict types and canonical checks passed; one Windows-only case skipped. Native local readers retain exact bytes with scope, actual dispatch distinguishes requested roles, budget denial and offline replay. Allowed additions are shared execution observer and A2A observation-only dispatch/slot sites.
- 2026-12-01T11:44:56Z – codex – shell_pid=454262 – Started review via action command
- 2026-12-01T11:46:23Z – user – shell_pid=454262 – Independent exact 8680b28 review approved. Existing native read arguments and parses unchanged; observed transport failure records a method, budget denial before dispatch does not. A2A maps native case order without inferring model. Final 114 focused passing with one Windows-only skip; independent 30 focused and canonical/type checks clean.
