---
work_package_id: WP03
title: Bind checked inputs across check and static/mixed suites
dependencies:
- WP02
requirement_refs:
- FR-002
- FR-003
- FR-004
tracker_refs: []
planning_base_branch: feat/report-v1-binding
merge_target_branch: feat/report-v1-binding
branch_strategy: Planning artifacts for this mission were generated on feat/report-v1-binding. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/report-v1-binding unless the human explicitly redirects the landing branch.
subtasks:
- T007
- T008
- T009
history: []
agent_profile: node-norris
authoritative_surface: src/adapters/tools/index.ts
create_intent:
- tests/report/binding-static-sources.test.ts
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- src/adapters/rfc1/index.ts
- src/adapters/rfc1/resolve.ts
- src/adapters/rfc1/soul-yaml.ts
- src/core/cts/manifest.ts
- src/core/cts/runner.ts
- src/adapters/skills/index.ts
- src/adapters/skills/layout.ts
- src/adapters/skills/trigger.ts
- src/adapters/heartbeat/index.ts
- src/adapters/heartbeat/lint.ts
- src/adapters/heartbeat/tick.ts
- src/adapters/heartbeat/graders/quiet-ack.ts
- src/adapters/tools/index.ts
- src/adapters/tools/drift.ts
- src/adapters/tools/lint.ts
- src/adapters/tools/mcp.ts
- src/adapters/spec-kitty-profile/index.ts
- src/adapters/spec-kitty-profile/manifest.ts
- src/adapters/spec-kitty-profile/profile.ts
- src/adapters/spec-kitty-profile/schema.ts
- src/adapters/spec-kitty-profile/references.ts
- src/adapters/spec-kitty-profile/context-sources.ts
- tests/report/binding-static-sources.test.ts
tags: []
agent: "codex"
shell_pid: "452935"
---

# Bind checked inputs across check and static/mixed suites

- **T007** Reproduce the baseline limitation at this scope with a focused offline control, record exact observed inputs and outputs, and check contract and source preconditions.
- **T008** Instrument actually consumed bytes in check/CTS/skprofile/tools/skills/heartbeat native readers: project-relative IDs, lexical and privacy-safe references, filtered paths omitted, no duplicate reads or IO on ordinary invocations. Exercise both live and nonexecuted native selection observations via injected offline clients. Return shared-CLI wiring paths to WP06, including MCP descriptor/pin and #82 distractors.
- **T009** Demonstrate the corrected green and a relevant targeted mutation, run typechecks and applicable existing tests; hand back exact modified paths and observed results. Leave integration and remote actions to orchestration.

## Activity Log

- 2026-12-01T11:34:43Z – codex – shell_pid=449226 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Red Skills missing-capture and MCP single-read bypass controls; 65 focused tests, both strict gates, citations and register pass. Native wrappers retain actual raw file reads and ignore unselected paths. Tools selection and Heartbeat observable admitted dispatch evidence remain tied to native results. Two exact allowances cover already-existing referenced Soul and profile projection reads.
- 2026-12-01T11:43:30Z – codex – shell_pid=449226 – Red Skills missing-capture and MCP single-read bypass controls; 65 focused tests, both strict gates, citations and register pass. Native wrappers retain actual raw file reads and ignore unselected paths. Tools selection and Heartbeat observable admitted dispatch evidence remain tied to native results. Two exact allowances cover already-existing referenced Soul and profile projection reads.
- 2026-12-01T11:43:32Z – codex – shell_pid=452935 – Started review via action command
- 2026-12-01T11:44:38Z – user – shell_pid=452935 – Independent exact e479bc5 review approved. Native reader inputs and byte digests preserved without reopen, filtered and unreadable paths omitted. Native Heartbeat/Tools admitted attempts and partial budgets observed. Sixty-five focused tests, independent 29 targeted, strict and canonical checks pass.
