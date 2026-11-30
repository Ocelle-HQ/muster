---
work_package_id: WP02
title: Assemble the complete stable report Markdown
dependencies:
- WP01
requirement_refs:
- FR-001
- FR-003
- FR-004
- FR-005
- FR-006
- FR-008
- NFR-001
tracker_refs: []
planning_base_branch: feat/report-markdown-renderer
merge_target_branch: feat/report-markdown-renderer
branch_strategy: Planning artifacts for this mission were generated on feat/report-markdown-renderer. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/report-markdown-renderer unless the human explicitly redirects the landing branch.
subtasks:
- T005
- T006
- T007
- T008
history: []
agent_profile: node-norris
authoritative_surface: src/core/report/markdown.ts
create_intent:
- src/core/report/markdown.ts
- tests/report/markdown-envelope.test.ts
- docs/guides/report-markdown.md
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- src/core/report/markdown.ts
- tests/report/markdown-envelope.test.ts
- docs/guides/report-markdown.md
tags: []
agent: "codex"
shell_pid: "144054"
---

# WP02 — Pure report renderer

Read the approved spec/plan, [Markdown contract](../contracts/markdown.md) and WP01 interfaces. Import shared parts. Do not modify the frozen contract or Markdown parts without a recorded hand-back.

## T005 — Pin leading block, nested layout and statuses

Use the root verdict/exit status and all five counts. Keep each case under its suite, error/failure first in a stable copied sort. Render case, suite and root identity and locations; do not increase totals from nested evidence. Unit-test mixed outcomes and multi-trial cases and ensure freezing the input does not prevent rendering.

## T006 — Render every frozen variant through the shared parts

Build an exhaustive evidence discriminator switch, grouping variants that expose the same shared fields. Use at most two layer-specific render functions: crosslayer survival and crosslayer contradiction. Record their exact count and explain why each needs unique fields by referencing the shipped #92 evidence-model composition table (crosslayer row, AC-9). Render the observed baseline/composed/adversarial and aggregate/unavailable cases, optional observations and carefully distinguish zero vs absent. Temporary type widening must fail strict compilation at the never guard.

## T007 — Group findings by rule and add artifact identity

Gather all finding owners in one traversal, preserve relative occurrence order, render against the run-level catalog and retain original owner paths. Cover suite, case and both forms of nested trial. Render metadata and optional timing. Add deterministic same-identity artifact footer and pure verification helper, pinned exact checksum behavior and identity mismatch rejection. Document the dedicated installed module, public content, format behavior and regeneration command in the operator guide.

## T008 — Verify the renderer and hand off public entry

Exercise all frozen discriminants and round-trip deterministic rendering across two identical calls. Verify no environment/filesystem/time dependencies or raw object dump. Run source/test TypeScript and focused renderer tests. Hand off the pure single-envelope renderer and allowed same-identity predicate to WP03.

## Hand-back

Report models/interfaces, test counts, negative controls and scope. No Git/GitHub writes. Review independently.

## Activity Log
- 2026-11-30T17:13:10Z – codex – shell_pid=119545 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Both strict checks and all 35 focused tests passed. The 12 versioned envelopes validate and render deterministically. Widening the evidence union failed the never check as intended. Byte-identity tests cover changed verdicts, edited, foreign and malformed artifacts, and strict footer checks.
- 2026-11-30T17:18:37Z – codex – shell_pid=119545 – Both strict checks and all 35 focused tests passed. The 12 versioned envelopes validate and render deterministically. Widening the evidence union failed the never check as intended. Byte-identity tests cover changed verdicts, edited, foreign and malformed artifacts, and strict footer checks.
- 2026-11-30T17:18:42Z – codex – shell_pid=129220 – Started review via action command
- 2026-11-30T17:20:28Z – codex – shell_pid=129220 – Moved to planned
- 2026-11-30T17:20:34Z – codex – shell_pid=132026 – Started implementation via action command

- 2026-11-30 · delegated implementer · Repeated canonical suite and case IDs now carry original positional references shared by headings and catalog owners. The same test fails before the fix. Both strict checks and all 36 focused tests passed with ordinal positions preserved across status sorting and the byte witness intact.
- 2026-11-30T17:25:46Z – codex – shell_pid=132026 – Repeated canonical suite and case IDs now carry original positional references shared by headings and catalog owners. The same test fails before the fix. Both strict checks and all 36 focused tests passed with ordinal positions preserved across status sorting and the byte witness intact.
- 2026-11-30T17:25:51Z – codex – shell_pid=144054 – Started review via action command
- 2026-11-30T17:26:59Z – user – shell_pid=144054 – Independent cycle-two review of 579f1be passed 28 focused tests. Findings retain visible original positions through sorted cases and separator-shaped identifiers. Reinstating the prior renderer failed the new regression as intended. The exact raw-byte witness stayed unchanged.
