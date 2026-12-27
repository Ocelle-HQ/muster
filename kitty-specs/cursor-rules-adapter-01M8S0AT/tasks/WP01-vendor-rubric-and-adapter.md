---
work_package_id: WP01
title: Document and classify Cursor project rule files
dependencies: []
requirement_refs:
- FR-001
- FR-002
- FR-003
- FR-004
- C-001
- NFR-001
tracker_refs: []
planning_base_branch: feat/wave-3-153
merge_target_branch: feat/wave-3-153
branch_strategy: Planning artifacts for this mission were generated on feat/wave-3-153. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/wave-3-153 unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
- T004
history: []
agent_profile: node-norris
authoritative_surface: src/adapters/cursor-rules/index.ts
create_intent:
- docs/rubric/cursor-rules.md
- src/adapters/cursor-rules/index.ts
- tests/cursor-rules/static.test.ts
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- docs/rubric/cursor-rules.md
- docs/rubric/index.md
- docs/rubric/recorded-gaps.md
- site/src/content/docs/rubric/index.md
- site/src/content/docs/rubric/recorded-gaps.md
- tests/scripts/check-register-schema.test.ts
- src/adapters/cursor-rules/index.ts
- tests/cursor-rules/static.test.ts
tags: []
agent: "codex"
shell_pid: "595602"
---

# Document and classify rules

- **T001.** Verify vendor date, actual redirected surface, exact excerpts, URLs and digests against research.md. Cover version ambiguity and local severity/default/parse decisions. Add current next-free RG-014 entry, its exact-ID companion and mirrors; run citation/register checks.
- **T002.** Red first: one table with each public rule/disposition and opposing control (including true + both fields and false + both). Include missing header, empty mapping, empty/duplicate/list/nonstring trigger fields, malformed UTF-8/opening and safe multi-pattern examples, plus quoted malformed comma-list. Check each rubric anchor exists and clean cases remain present.
- **T003.** Implement deterministic passive directory scanner and classification in the contracted native shape, read actual selected inputs once with report input capture, return native inventory independent of report flags. No rule instructions, hooks or linked files loaded; no new dependencies. Do not reject fields outside the declared checks.
- **T004.** Run native fixtures, shuffled/nested folders, path roots, identical basenames, unreadable/empty directories and no-body-disclosure controls. Run both strict compilers and canonicals; show no new import into src/core or runtime package. Freeze with dated source and red/green evidence.

## Activity Log

- 2026-12-01T14:36:51Z – codex – shell_pid=590954 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Seventy Cursor, Claude, and register tests pass. Both typechecks, citations and register validation pass. Missing adapter and mode precedence controls reproduced red.
- 2026-12-01T14:40:53Z – codex – shell_pid=590954 – Seventy Cursor, Claude, and register tests pass. Both typechecks, citations and register validation pass. Missing adapter and mode precedence controls reproduced red.
- 2026-12-01T14:40:55Z – codex – shell_pid=595602 – Started review via action command
- 2026-12-01T14:42:33Z – user – shell_pid=595602 – Independent exact review passed 42 tests. Verified vendor citations, passive traversal, rules modes and prior register parity.
