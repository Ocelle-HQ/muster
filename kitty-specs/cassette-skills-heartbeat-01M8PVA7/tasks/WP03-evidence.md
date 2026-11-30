---
work_package_id: WP03
title: Synthetic fixtures and acceptance evidence
dependencies:
- WP01
- WP02
requirement_refs:
- FR-005
- FR-006
tracker_refs: []
planning_base_branch: feat/cassette-skills-heartbeat
merge_target_branch: feat/cassette-skills-heartbeat
branch_strategy: Planning artifacts for this mission were generated on feat/cassette-skills-heartbeat. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/cassette-skills-heartbeat unless the human explicitly redirects the landing branch.
subtasks:
- T007
- T008
- T009
history: []
agent_profile: node-norris
authoritative_surface: scripts/generate-skills-heartbeat-cassettes.mts
create_intent:
- fixtures/cassettes/skills/
- fixtures/cassettes/heartbeat/
- scripts/generate-skills-heartbeat-cassettes.mts
- docs/guides/skills-heartbeat-cassettes.md
- tests/cassette/skills-heartbeat-fixtures.test.ts
execution_mode: code_change
model: gpt-6.2-astra
owned_files:
- fixtures/cassettes/skills/**
- fixtures/cassettes/heartbeat/**
- scripts/generate-skills-heartbeat-cassettes.mts
- docs/guides/skills-heartbeat-cassettes.md
- tests/cassette/skills-heartbeat-fixtures.test.ts
role: implementer
tags: []
agent: "codex"
shell_pid: "244135"
---

# WP03

Own skills and heartbeat fixtures under fixtures/cassettes, their regeneration script/provider, scoped real CLI evidence tests and relevant reference documentation. No external provider.

## T007 — Use actual CLI record against a scripted loopback provider for structured tool and no-call skills cases and all three behavioral heartbeat families with static and interval controls. Document the regeneration command, write-once destination rule and controlled provenance time. Generate twice under separate fresh roots with identical synthetic inputs and fixed time. Compare the exact relative path sets and bytes, including suite indexes.
## T008 — Replay each twice with endpoint, alias and key absent. Assert exact verdict bytes, tool payload equivalence, order, effective count, absent/empty failure, middle stale failure and later-case execution. Assert unused transport, invalid input exit 2 and clean recordings including credential, env-name and endpoint sentinels. For each CLI verify native human and JSON replay markers without --report, including stale, and their absence in static-only and no-flags output. Retain evidence that a postcommit cleanup fault emits only a safe warning and preserves native verdict and exit.
## T009 — Compare baseline and candidate no-flags stdout, stderr and status including alias warning and native skips. Compare heartbeat static/interval results. Run build, both strict checks, one full coverage run including NI and both canonical docs checks. Hand back exact commands and await hosted SonarCloud at consolidated head.

## Activity Log
- 2026-11-30T18:51:26Z – codex – shell_pid=235706 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Five focused real fixture tests passed. Build, both strict checks, separate generator compilation and canonical gates passed. Two fresh roots regenerate identical paths and bytes. Compiled no-environment replay matches exact native fixture verdicts, including raw tool and no-call; flags-free child process parity matched. The frozen full coverage run is underway.
- 2026-11-30T18:57:28Z – codex – shell_pid=235706 – Five focused real fixture tests passed. Build, both strict checks, separate generator compilation and canonical gates passed. Two fresh roots regenerate identical paths and bytes. Compiled no-environment replay matches exact native fixture verdicts, including raw tool and no-call; flags-free child process parity matched. The frozen full coverage run is underway.
- 2026-11-30T18:57:33Z – codex – shell_pid=244135 – Started review via action command
