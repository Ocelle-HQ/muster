---
work_package_id: WP01
title: Validate local MCP descriptors and write canonical pins
dependencies: []
requirement_refs:
- FR-001
- FR-002
- FR-005
- C-001
- C-002
- NFR-001
tracker_refs: []
planning_base_branch: feat/mcp-tool-pinning
merge_target_branch: feat/mcp-tool-pinning
branch_strategy: Planning artifacts for this mission were generated on feat/mcp-tool-pinning. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/mcp-tool-pinning unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
- T004
history: []
agent_profile: node-norris
authoritative_surface: src/adapters/tools/mcp.ts
create_intent:
- src/adapters/tools/mcp.ts
- src/cli/tools-pin.ts
- tests/tools/unit/mcp.test.ts
- tests/tools/mcp-pin-cli.test.ts
- docs/rubric/tools-mcp-pinning.md
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- src/adapters/tools/mcp.ts
- src/cli/tools-pin.ts
- src/cli/index.ts
- tests/tools/unit/mcp.test.ts
- tests/tools/mcp-pin-cli.test.ts
- docs/rubric/tools-mcp-pinning.md
- docs/rubric/index.md
- site/src/content/docs/rubric/index.md
tags: []
agent: "codex"
shell_pid: "350221"
---

# WP01

- **T001.** Reproduce the baseline actual CLI controls and verify the official release-tag field definitions. Author the rubric with distinct pin-policy reasons. Add index links and run the canonical scripts. Capture red validation/generation tests before implementation.
- **T002.** Implement the MCP local descriptor shape, canonical hashes and versioned pin format. Supply new native finding kinds for each shape error. Exercise passing and malformed field fixtures, separate description/schema digests, duplicate names, absent/empty description, full input schema and reordering. Pin parsing and comparison land in WP02 together with their caller.
- **T003.** Dispatch `tools pin` from the tools section after existing canonical anchors. Use explicit output and atomic exclusive publication. Fail closed on bad descriptor or colliding path. Test pin bytes, exit and preservation without a provider.
- **T004.** Run the new focused tests, existing legacy tests, both typechecks and canonical scripts. Retain the proven descriptor/pin CLI as a callable production entry point. Hand back interface and restored controls for independent review. No Git/hosted writes.

- Prove shape-only validation accepts the specification’s string-valued empty name, independently of the stricter nonempty name policy for pins. Keep the two source attributions distinct.

## Activity Log

- 2026-12-01T00:19:39Z – codex – shell_pid=340348 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Unknown pin CLI was red first. Approved descriptor shape and stricter pin policy distinct. All 161 tools tests, both typechecks, build, canonical docs and concurrent one-winner no-clobber controls passed.
- 2026-12-01T00:25:52Z – codex – shell_pid=340348 – Unknown pin CLI was red first. Approved descriptor shape and stricter pin policy distinct. All 161 tools tests, both typechecks, build, canonical docs and concurrent one-winner no-clobber controls passed.
- 2026-12-01T00:25:54Z – codex – shell_pid=346253 – Started review via action command
- 2026-12-01T00:27:17Z – codex – shell_pid=346253 – Moved to planned
- 2026-12-01T00:27:20Z – codex – shell_pid=348983 – Started implementation via action command

- 2026-11-30 · delegated implementer · Prior decode accepted malformed encoding; red regression now exits 2 and leaves source/output untouched. Valid U+FFFD remains valid. 163 tools tests, both typechecks and whitespace passed.
- 2026-12-01T00:28:41Z – codex – shell_pid=348983 – Prior decode accepted malformed encoding; red regression now exits 2 and leaves source/output untouched. Valid U+FFFD remains valid. 163 tools tests, both typechecks and whitespace passed.
- 2026-12-01T00:28:43Z – codex – shell_pid=350221 – Started review via action command
