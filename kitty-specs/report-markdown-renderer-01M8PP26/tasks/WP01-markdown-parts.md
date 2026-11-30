---
work_package_id: WP01
title: Render shared evidence parts as literal Markdown
dependencies: []
requirement_refs:
- FR-003
- FR-006
- FR-007
- FR-008
- NFR-002
tracker_refs: []
planning_base_branch: feat/report-markdown-renderer
merge_target_branch: feat/report-markdown-renderer
branch_strategy: Planning artifacts for this mission were generated on feat/report-markdown-renderer. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/report-markdown-renderer unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
- T004
history: []
agent_profile: node-norris
authoritative_surface: src/core/report/markdown/parts.ts
create_intent:
- src/core/report/markdown/parts.ts
- tests/report/markdown-parts.test.ts
execution_mode: code_change
model: gpt-6.2-astra
owned_files:
- src/core/report/markdown/parts.ts
- tests/report/markdown-parts.test.ts
tags: []
agent: "codex"
shell_pid: "116694"
---

# WP01 — Shared evidence rendering

Read the approved spec/plan, [Markdown contract](../contracts/markdown.md), frozen M10 evidence model and orchestration rules. Only work in the assigned lane.

## T001 — Establish evidence controls

Verify the committed M10 report revision and identify native examples of every common structure. Create focused cases for (a) line and column variations and logical-only values, (b) absent/zero/boolean measurements, (c) observed, aggregate and unavailable group variants, and (d) literal hostile-shaped strings across all output contexts. Start from red and record why the failure is expected.

## T002 — Define inert literal encoding and locations

Implement a pure literal formatter and reuse it in every text position. No raw data may become heading, table separator, URL/autolink, image, fence, HTML or closing details syntax. Renderer-owned rows handle multiline values predictably. Test both safe ordinary punctuation and nested/newline input. Preserve relative file display, logical labels and only supplied region components; omit nonportable file paths.

## T003 — Compose common evidence

Implement shared measurement, threshold, finding and trial/group rendering. Read observed native flags/fields as supplied. Preserve native trial and turn order; use controlled collapsed transcript details. Missing group information must be visibly different from a measured zero. Preserve finding severity, partial locations, nested contradictions and native citations as literal text.

## T004 — Verify shared parts and communicate seam

Run strict production/test typechecks and focused tests. Run a disposable control disabling escaping and require specific literal protection failures. Give WP02 the parts interfaces, required indentation invariant and fixture interpretation. No independent consumption API promises for helper exports.

## Hand-back

Report exact owned files, red/green commands, scope and local limitations. No Git/GitHub writes. Independent reviewer repeats controls.

## Activity Log
- 2026-11-30T17:05:25Z – codex – shell_pid=110085 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Both strict checks and 26 focused tests passed. Disabling escaping failed four intended controls. A separate GFM parser verified that untrusted strings create no links, images or headings. Shared trial fragments leave findings to the envelope owner walk.
- 2026-11-30T17:11:24Z – codex – shell_pid=110085 – Both strict checks and 26 focused tests passed. Disabling escaping failed four intended controls. A separate GFM parser verified that untrusted strings create no links, images or headings. Shared trial fragments leave findings to the envelope owner walk.
- 2026-11-30T17:11:29Z – codex – shell_pid=116694 – Started review via action command
- 2026-11-30T17:13:01Z – user – shell_pid=116694 – Independent scratch review of b731370 passed 18 Markdown parts and 8 frozen report contract tests and both strict compilers. Reversing punctuation escaping failed four activation controls. The two owned paths preserve observed, aggregate-only and unavailable evidence and leave trial findings to the envelope traversal.
