---
work_package_id: WP02
title: Scope native layer execution to the repository invocation
dependencies:
- WP01
requirement_refs:
- FR-002
- FR-003
- FR-004
- FR-005
- FR-006
- C-001
- C-002
- NFR-001
tracker_refs: []
planning_base_branch: feat/wave-4-155
merge_target_branch: feat/wave-4-155
branch_strategy: Planning artifacts for this mission were generated on feat/wave-4-155. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/wave-4-155 unless the human explicitly redirects the landing branch.
subtasks:
- T005
- T006
- T007
- T008
- T009
history: []
agent_profile: node-norris
authoritative_surface: src/cli/repo-dispatch.ts
create_intent:
- src/cli/repo-dispatch.ts
- tests/repo/dispatch.test.ts
- tests/repo/budget.test.ts
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- src/cli/repo-dispatch.ts
- src/cli/index.ts
- src/cli/request-options.ts
- src/cli/report/options.ts
- src/cli/report/policy-options.ts
- src/cli/report/writer.ts
- src/adapters/heartbeat/index.ts
- src/adapters/a2a/index.ts
- src/adapters/openclaw-sop/runner.ts
- src/crosslayer/manifest-runner.ts
- tests/repo/dispatch.test.ts
- tests/repo/budget.test.ts
- docs/rubric/recorded-gaps.md
tags: []
agent: "codex"
shell_pid: "680904"
---

# Scope native layer execution to the repository invocation

- **T005** First reproduce native incompatibilities on benign offline inputs. Use failing assertions for missing behavior-only skips, inherited/manifest/local-default destination selection, unsafe transitive reads and two command-local limits multiplying one repository budget. Use real native input shapes and default-deny scripted IO, never a provider.
- **T006** Implement an optional internal repo-run context passed through runCli/buildProgram to native report/execution hooks, never process-global state. Use immutable captured inputs with logical root mapping (including RFC composition refs and exact consumed pack digests). Keep native direct calling conventions, stdout/stderr/status, no-policy behavior and model defaults.
- **T007** Implement contracts/routes.md, including validated per-case pre-dispatch skips, SOP suite-lint preservation, mixed native case omissions, A2A local-only, bounded benign existing model selection and refusal of unsafe native forms. Keep native projections and observations for actual work; zero live/replay binding for skips. Per-route typed tests, including no network/factory when offline and untrusted manifest endpoints/custom secret names.
- **T008** Thread one invocation-local RequestBudget through existing actual model-call admission and preserve once-only accounting on failures. Test 0 and 1, two distinct native routes, subject/judge, model absent/explicit, pure static and opt-in compatibility. Never count A2A HTTP or add a new remote capability.
- **T009** Expose a typed prepared/observed report + effective exit hand-back. Scope finding-policy route checks to the authorized source population, no blanket flag passing. Verify separate policy mappings, stale waivers and pack provenance, native gate-independent counts, and default direct paths. Recheck exact numeric citation anchors only if moved.

## Activity Log

- 2026-12-01T16:13:57Z – codex – shell_pid=666677 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Delegated product froze 14 paths, 95 focused and legacy assertions, both strict checks, build and rubric gates. Scoped root additions limited to Memory nested inputs and Markdown rule-pack matching. No real transport.
- 2026-12-01T16:48:38Z – codex – shell_pid=666677 – Delegated product froze 14 paths, 95 focused and legacy assertions, both strict checks, build and rubric gates. Scoped root additions limited to Memory nested inputs and Markdown rule-pack matching. No real transport.
- 2026-12-01T16:48:41Z – codex – shell_pid=672066 – Started review via action command
- 2026-12-01T16:50:09Z – codex – shell_pid=672066 – Moved to planned
- 2026-12-01T16:50:13Z – codex – shell_pid=674195 – Started implementation via action command

- 2026-11-30 · delegated implementer · Delegated corrections pass five reproduced red controls and 141 focused plus legacy assertions, both strict types, build and rubric gates. Additional exact request-plan allowance shares existing local readers. No client constructed for malformed scoped Memory.
- 2026-12-01T16:53:32Z – codex – shell_pid=674195 – Delegated corrections pass five reproduced red controls and 141 focused plus legacy assertions, both strict types, build and rubric gates. Additional exact request-plan allowance shares existing local readers. No client constructed for malformed scoped Memory.
- 2026-12-01T16:53:35Z – codex – shell_pid=680904 – Started review via action command
- 2026-12-01T16:54:35Z – user – shell_pid=680904 – Independent correctness and boundary pass at exact 6f167d3. Independent 31 and 30 focused, former false successes now fail safely or omit nonexistent IDs. 141 author checks, strict types, build and rubric. Capture bytes are used before offline skip or model factory.
