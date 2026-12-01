---
work_package_id: WP02
title: Connect opt-in tools runs and regenerate report evidence
dependencies:
- WP01
requirement_refs:
- FR-001
- FR-003
- FR-004
- FR-005
- C-001
- C-002
- NFR-001
tracker_refs: []
planning_base_branch: feat/mcp-tool-pinning
merge_target_branch: feat/mcp-tool-pinning
branch_strategy: Planning artifacts for this mission were generated on feat/mcp-tool-pinning. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/mcp-tool-pinning unless the human explicitly redirects the landing branch.
subtasks:
- T005
- T006
- T007
- T008
- T009
history: []
agent_profile: node-norris
authoritative_surface: src/adapters/tools/index.ts
create_intent:
- src/adapters/tools/mcp.ts
- tests/tools/unit/mcp.test.ts
- tests/tools/mcp-run-cli.test.ts
- examples/tools/mcp/README.md
- examples/tools/mcp/manifest.yaml
- examples/tools/mcp/baseline-tools.json
- examples/tools/mcp/current-tools.json
- examples/tools/mcp/tools.pin.json
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- src/adapters/tools/mcp.ts
- tests/tools/unit/mcp.test.ts
- src/adapters/tools/drift.ts
- src/adapters/tools/index.ts
- src/cli/index.ts
- src/cli/report/static.ts
- tests/tools/mcp-run-cli.test.ts
- examples/tools/mcp/README.md
- examples/tools/mcp/manifest.yaml
- examples/tools/mcp/baseline-tools.json
- examples/tools/mcp/current-tools.json
- examples/tools/mcp/tools.pin.json
- site/src/content/docs/reference/cli.md
- docs/guides/report-merge.md
- scripts/generate-report-fixtures.mts
- fixtures/report/tools.json
- fixtures/report/tools.md
- fixtures/report/tools.junit.xml
- fixtures/report/merged/stack.json
- fixtures/report/merged/stack.junit.xml
- tests/report/merge-release.test.ts
- CHANGELOG.md
tags: []
agent: "codex"
shell_pid: "355536"
---

# WP02

- **T005.** Capture unmodified legacy human/JSON/status controls in separate real child processes with network disabled and no credentials. Exercise ordinary JSON and optional report on the current legacy example. Add red CLI tests for shape-only, one-field pin changes, invalid config and retained legacy results.
- **T006.** Connect the optional manifest mcp mapping with the runner's shared raw descriptor snapshot. Extend the WP01 helper with checks for malformed or duplicate pin entries and exact added/removed/changed-field comparison. Keep existing unmodified cases untouched. Reject selection on opted-in cases and ensure their failures do not invert as legacy expected-fail. Assert no network even with synthetic ambient endpoint variables.
- **T007.** Project the new native findings under tools, with stable semantic rule IDs and logical locations. Check schema validity, status and named fingerprints under mutation/reordering. Add published reference and bundled example, and regenerate its approved pin with the new command.
- **T008.** Point the tools golden generator row at the opted-in example. Regenerate the exact five allowed report outputs and update the tied existing merged-stack count assertion/documented count. Compare all other fixture bytes and rerun their consumers. Coordinate with #144 in hand-back.
- **T009.** Run scoped adapter/CLI and side-file/renderer/merge tests, legacy byte comparisons, both strict typechecks, build, canonical docs checks, and site build with the existing lock. Keep source proof offline. Record draft status and #143 merge/publish hold to the orchestrator. No Git/hosted writes.

- Prove shape-only validation accepts the specification’s string-valued empty name, independently of the stricter nonempty name policy for pins. Keep the two source attributions distinct.

## Activity Log

- 2026-12-01T00:29:30Z – codex – shell_pid=351262 – Started implementation via action command

- 2026-11-30 · delegated implementer · Legacy actual CLI streams and side report match baseline byte-for-byte. Opt-in file validation, no fetch, pin mismatch and stable fingerprint controls plus exact example and five report derivatives verified. Both strict checks, build, 241 focused tests, canonical and site green.
- 2026-12-01T00:37:56Z – codex – shell_pid=351262 – Legacy actual CLI streams and side report match baseline byte-for-byte. Opt-in file validation, no fetch, pin mismatch and stable fingerprint controls plus exact example and five report derivatives verified. Both strict checks, build, 241 focused tests, canonical and site green.
- 2026-12-01T00:37:58Z – codex – shell_pid=355536 – Started review via action command
