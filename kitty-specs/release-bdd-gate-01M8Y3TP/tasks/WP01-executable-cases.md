---
work_package_id: WP01
title: Execute packaged release assertions as Gherkin scenarios
dependencies: []
requirement_refs:
- FR-001
- FR-002
- FR-003
- FR-004
- C-001
- NFR-001
tracker_refs: []
planning_base_branch: feat/wave-3-177
merge_target_branch: feat/wave-3-177
branch_strategy: Planning artifacts for this mission were generated on feat/wave-3-177. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/wave-3-177 unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
- T004
history: []
agent_profile: node-norris
authoritative_surface: scripts/release-smoke.mjs
create_intent:
- qa/release-smoke/features/candidate.feature
- qa/release-smoke/steps/candidate.mjs
execution_mode: code_change
model: gpt-6.2-astra
owned_files:
- qa/release-smoke/features/candidate.feature
- qa/release-smoke/steps/candidate.mjs
- scripts/release-smoke.mjs
- tests/scripts/release-smoke.test.ts
- package.json
- pnpm-lock.yaml
tags: []
agent: "codex"
shell_pid: "5243"
---

# Execute the candidate

- T001. Pin Cucumber.js as dev dependency, test real Node 22 invocation and fixed feature discovery. Write controls for undefined/skipped/duplicate and wrong native outcome. Require exactly four measured unique tags. No dry-run or scenario selection bypass.
- T002. Author four Gherkin scenarios. Reuse prepared isolated consumer and existing individual assertions as real executable steps. Preserve prior package, CLI, validator, transport and grade controls. Isolate runner framework from installed candidate and its production deps.
- T003. Provide closed sanitized result+facts for WP02 including non-run/failure and candidate SRI. Add the fixed observation-sha256 property to each runner JUnit case using the gate contract canonical fields. Export a small shared encoder where needed. Preserve guard compatibility and fail-closed baseline while WP02 follows. Support prescribed fixed single mutation confined to rehearsal candidate build immediately before tarball packing; never affect healthy/controlled checkout. Record mutation ID and distinct actual SRI.
- T004. Run short/long/dead synthetic cases and native expected-negative. In regressed candidate flip only direct missing-persona check exit 1 to 0; isolate from CTS. Verify other three pass, wrong native exit recorded and expected-failure step alone fails. Hand off command and four ID mapping. No external model or release operation.

## Activity Log

- 2026-12-03T14:15:57Z – codex – shell_pid=2505 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Delegated freeze on six owned paths. Fifteen focused, strict production/test and build passed. Genuine offline candidate test distinguished healthy and wrong native exit with subsequent scenarios, long completed noncompliance and dead transport. Independent exact-commit rehearsal follows. Controlled hold preserved.
- 2026-12-03T14:22:06Z – codex – shell_pid=2505 – Delegated freeze on six owned paths. Fifteen focused, strict production/test and build passed. Genuine offline candidate test distinguished healthy and wrong native exit with subsequent scenarios, long completed noncompliance and dead transport. Independent exact-commit rehearsal follows. Controlled hold preserved.
- 2026-12-03T14:22:09Z – codex – shell_pid=5243 – Started review via action command
- 2026-12-03T14:23:27Z – user – shell_pid=5243 – Independent exact 0858ec3 correctness and boundary pass. Packaged mutation executed all four and failed only named invalid persona while CTS and behavior finished. Independent 11 and 3 controls, unchanged production surface and controlled hold.
