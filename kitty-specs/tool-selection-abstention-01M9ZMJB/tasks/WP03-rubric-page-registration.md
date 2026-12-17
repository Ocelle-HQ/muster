---
work_package_id: WP03
title: Rubric page + index registration for the tool-selection contract
dependencies: []
requirement_refs:
- FR-005
planning_base_branch: feat/tool-selection-abstention
merge_target_branch: feat/tool-selection-abstention
branch_strategy: Planning artifacts for this mission were generated on feat/tool-selection-abstention. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/tool-selection-abstention unless the human explicitly redirects the landing branch.
base_branch: kitty/mission-tool-selection-abstention-01M9ZMJB
base_commit: c469e773700d1f69a935814b3c86343c245fa1d3
created_at: '2026-12-16T20:37:53.932176+00:00'
subtasks:
- T011
- T012
- T013
history: []
agent_profile: ''
authoritative_surface: docs/rubric/
create_intent:
- docs/rubric/tools-selection.md
execution_mode: code_change
model: sonnet
owned_files:
- docs/rubric/tools-selection.md
- docs/rubric/index.md
tags: []
tracker_refs: []
---

# WP03 — Rubric page + index registration (FR-005)

## Objective

IC-05: new `docs/rubric/tools-selection.md` documenting the capability-evidence + wire-shape contract (aligned with `docs/rubric/skills-compare.md:13`), registered in the index; `scripts/check-rubric-citations.mjs` green. Parallel lane with WP01 (disjoint owned_files); page content references the IC-01/02/03 outcomes.

## Subtasks

- **T011** — Write `docs/rubric/tools-selection.md`: the DQ-4 safe-reason vocabulary table, the BD-005 wire-shape validity contract (abstention = `tool_calls` absent/`null`/empty AND nonblank content; `finish_reason` enforced only when supplied), the case-scoped capability evidence + one-probe mechanism (DQ-1) with the stable `tool-calling capability unproven` outcome (DQ-2), and the E-5/X-06 operational consequence (stubborn-capable abstainer whose probe never elicits the key → the abstain case fails — reads as a regression; documented). Check the archived tools-adapter rubric (`kitty-specs/tools-adapter-01KTYMCB/spec.md` FR-006 `:122`, FR-007 `:123`, FR-008 `:124`, FR-010 `:126`): k-of-n aggregation, control invariant and probe surfaces are unchanged; do NOT edit the archived spec (C-006).
- **T012** — Register in `docs/rubric/index.md`: row AFTER `tools-mcp-pinning.md` (alphabetical: `mcp-pinning` < `selection`); `citation-count` 0 / `drift-check-status` "populated by script" per the index's own convention.
- **T013** — Citation grammar + guide review: all citations use the canonical `` `symbol` (`file:line[-line]`) `` grammar and resolve (`checkIndexCompleteness` rejects unindexed files; non-grammar citations are invisible to the checker); guide review only (E-7, X-08) — `docs/guides/spec-kitty-conformance.md:90-91` and `docs/guides/report-diff.md:19` statements remain true, no edits.

## Verification

`scripts/check-rubric-citations.mjs` green; `pnpm build` unaffected.

## Stop conditions

- No new CLI surface; no edits to archived mission specs.
- Do not touch guide files beyond review.

## Rules

- Agents never commit, merge, or push; the orchestrator commits after scope + key checks.
- Edits confined to `owned_files` (plus the frontmatter-listed `authoritative_surface` / `create_intent` surfaces).
- No network access in the offline suite.
- Any pin drift outside the named deliberate-update sets is a stop, not a re-pin.

## Activity Log — implement (M48WP03, 2026-12-16)

- **Files changed (owned):** `docs/rubric/tools-selection.md` (new — DQ-4 safe-reason table, BD-005 wire-shape validity, DQ-1 case-scoped evidence + one-probe, DQ-2 `tool-calling capability unproven`, E-5/X-06 consequence, archived-rubric check), `docs/rubric/index.md` (row after `tools-mcp-pinning.md`: cited-by `src/adapters/tools/`, `citation-count` 0 / `drift-check-status` "populated by script" per the plan's explicit instruction and the index's own informational-column convention). No out-of-map edits. Guide review only: `docs/guides/spec-kitty-conformance.md:90-91` ("behavioral selection probes need MUSTER_ENDPOINT") and `docs/guides/report-diff.md:19` (paired-count statements) remain true — no edits. Archived `kitty-specs/tools-adapter-01KTYMCB/spec.md` unedited (C-006); FR-006 `:122` / FR-007 `:123` / FR-008 `:124` / FR-010 `:126` checked and recorded as unchanged on the page.
- **Gate counts:** `node scripts/check-rubric-citations.mjs` exit 0 — "OK — all citations resolve, all files indexed"; `pnpm vitest run tests/scripts/check-rubric-citations.test.ts` 1 file / 20 tests passed (includes "exits 0 against the real docs/rubric/ corpus"); `pnpm build` exit 0 (tsc + schema copy + report authorities). `pnpm install --frozen-lockfile` run first (node_modules missing in lane-c).
- **Red-first evidence:** baseline checker green at lane-c HEAD; after writing `docs/rubric/tools-selection.md` WITHOUT the index row: exit 1 with `UNINDEXED FILE (FR-002): docs/rubric/tools-selection.md has zero index entries pointing at it` — fails for the right reason (registration only; zero STALE CITATION lines, so all 12 canonical-grammar citations resolved even pre-registration); after adding the index row: exit 0.
- **Regression coverage:** not applicable — no assertion changed or removed; docs-only WP.
- **Interpretations:** page cites only stable anchors (`skills-compare.md:13`, `compare-outcome.ts:33-40`, archived spec lines) — no `selection.ts` line citations, which WP01's rewrite would shift; `citation-count` column written as 0 per plan/T012 (column is informational per the index's own text; page actually makes 12 canonical citation occurrences / 6 unique anchors).