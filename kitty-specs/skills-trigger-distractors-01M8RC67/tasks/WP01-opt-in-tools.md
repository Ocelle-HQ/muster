---
work_package_id: WP01
title: Offer ordered opt-in competing descriptions to the legacy Skills grader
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
planning_base_branch: feat/skills-trigger-distractors
merge_target_branch: feat/skills-trigger-distractors
branch_strategy: Planning artifacts for this mission were generated on feat/skills-trigger-distractors. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/skills-trigger-distractors unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
- T004
history: []
agent_profile: node-norris
authoritative_surface: src/adapters/skills/schema.ts
create_intent: []
execution_mode: code_change
model: gpt-6.2-astra
owned_files:
- src/adapters/skills/schema.ts
- src/cli/index.ts
- tests/skills/cli.test.ts
- tests/cassette/skills.test.ts
- site/src/content/docs/reference/cli.md
tags: []
agent: "codex"
shell_pid: "385710"
---

# WP01

- **T001.** Read the issue, contract and #169 controls. Add an actual CLI red using complete benign axes and injected exact tool list capture. Capture absent-field parity artifacts including no-field provider payload and hash.
- **T002.** Validate shape and allowed flags, preflight names and existing target for opted-in cases only, and append competitors after slot zero. Prove malformed later cases never start a client. Cover an effective target named `rigged-impossible-control` with `isControl: false` in opted-in live and replay configurations; assert exit 2 before provider selection or cassette loading. Preserve absent-field behavior. Test competitor collisions and reserved names, and require an invalid item with a synthetic description marker to keep it out of AJV stderr. Assert exact ordered tools on both axes. Demonstrate red under an order/omission plant and restore.
- **T003.** Test target false positives, competitor selection, abstention and transport accounting. Exercise an opted-in synthetic cassette through real CLI, confirm full tools/hash and no replay transport, and show a changed description fails closed as stale. Keep the existing raw-manifest suite-ID calculation; independently compare the tool-bearing request hashes. If metadata gates that proof at implementation time, use an identity-aligned copy in scratch only. Preserve and verify no-field behavior and #169 controls.
- **T004.** Describe syntax, count semantics and recording compatibility at the CLI reference. Run the scoped tests, strict checks, canonical citations, site build, fixture byte compatibility and diff scope checks. Freeze and hand back before any Git, status or hosted work.

## Activity Log

- 2026-12-01T08:43:01Z – codex – shell_pid=382369 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Red without distractors and with target-only mutant, 164 focused tests pass and two live tests skipped. Real CLI archive comparison preserves 108 legacy request bodies, hashes and native output bytes. Changed competitor replay reports stale with zero live provider creation. Strict source and test types, citation checks and 21-page site build pass.
- 2026-12-01T08:48:12Z – codex – shell_pid=382369 – Red without distractors and with target-only mutant, 164 focused tests pass and two live tests skipped. Real CLI archive comparison preserves 108 legacy request bodies, hashes and native output bytes. Changed competitor replay reports stale with zero live provider creation. Strict source and test types, citation checks and 21-page site build pass.
- 2026-12-01T08:48:14Z – codex – shell_pid=385710 – Started review via action command
