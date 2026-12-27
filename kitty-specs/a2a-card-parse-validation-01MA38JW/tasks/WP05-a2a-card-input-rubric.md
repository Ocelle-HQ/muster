---
work_package_id: WP05
title: Published a2a card-input rubric + index row (FR-005)
dependencies:
- WP01
- WP02
- WP03
requirement_refs:
- FR-005
planning_base_branch: kitty/mission-a2a-card-parse-validation-01MA38JW
merge_target_branch: dev
branch_strategy: Planning artifacts for this mission were generated on kitty/mission-a2a-card-parse-validation-01MA38JW. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into kitty/mission-a2a-card-parse-validation-01MA38JW unless the human explicitly redirects the landing branch; the mission branch reaches its merge target dev by pull request (plan branch contract).
subtasks:
- T019
- T020
- T021
history:
- at: "2026-12-18T18:05:45Z"
  actor: system
  action: "Prompt generated via /spec-kitty.tasks"
agent_profile: generic-agent
role: implementer
agent: omp
model: sonnet
execution_mode: planning_artifact
owned_files:
- docs/rubric/a2a-card-input.md
- docs/rubric/index.md
authoritative_surface: docs/rubric/
create_intent:
- docs/rubric/a2a-card-input.md
---

# WP05 — Published a2a card-input rubric (FR-005)

## ⚡ Do This First: Load Agent Profile

Use the `/spk-charter-profile-load` skill to load the agent profile specified in the frontmatter (or any user-defined profile), and behave according to its guidance before parsing the rest of this prompt.

- **Profile**: `generic-agent`
- **Role**: `implementer`
- **Agent/tool**: `omp`

If no profile is specified, run `spec-kitty agent profile list` and select the best match for this work package's `task_type` and `authoritative_surface`.

## Objective

IC-05 (plan.md): the charter cite-a-normative-source rule is satisfied by this mission's own output — author the NEW published rubric `docs/rubric/a2a-card-input.md` (PD-8; M-07 option (a), DM `01MA4K8XSAYR6RP7K87H2S7AWG`) and add its row to `docs/rubric/index.md` via the sanctioned index mechanism, so the parse-failure diagnostic and its exit code have a normative source (FR-005). Docs-only lane; `node scripts/check-rubric-citations.mjs` stays clean.

## Context & Constraints (read first)

- `plan.md` PD-8 + IC-05 row; `spec.md` FR-005 + M-07 carried item; `contracts/a2a-card-parse.md` §Exit-code mapping + §Rubric citation — the normative content this document publishes.
- **Do NOT assume RG-006 closure** (PD-8): RG-006 (`docs/rubric/recorded-gaps.md:74-82`) lists tools/memory/heartbeat/crosslayer with status accepted-tradeoff — a2a is NOT among them. This is a NEW gap closure; `recorded-gaps.md` is not edited.
- Dependency note: claimed after WP01–WP03 — the diagnostic wording is final only once `formatInvalidCardDiagnostic` (`src/adapters/a2a/card.ts`) has landed, and every `file:line` citation must be re-derived from the current (post-WP03) lane base: the contract exit table's `src/cli/index.ts` anchors are pre-WP03 and shift under the guard insertion — do not transcribe them verbatim. Quote the ACTUAL landed output, not a paraphrase.
- Index mechanism: `docs/rubric/index.md` main (non-vendor) table; `citation-count` is informational (0 for a new file), `drift-check-status` is "populated by script" — neither column is hand-maintained beyond the new row; canonical citation grammar is `` `symbol` (`file:line[-line]`) `` with the symbol and the `(`file:line`)` group adjacent and both backtick-quoted (non-canonical citations are invisible to the checker — index "Known blind spot" section).
- Out of scope: `scripts/check-rubric-citations.mjs` (run only, never edited), `docs/guides/*` (review only), `recorded-gaps.md`.

## Subtasks

### T019 — Author `docs/rubric/a2a-card-input.md`

- **Purpose**: the normative source the diagnostic cites (FR-005; issue WP-3 documentation half).
- **Steps**: write the document with these sections (content per the contract + PD-3/PD-8):
  1. **Readable Agent Card** — the top level must parse as a JSON object; readable-but-minimal objects (`{}`) are readable (deep card-schema validation is delegated to a2a-tck and out of scope);
  2. **Failure classes** — `empty-file` (content empty or whitespace-only), `malformed-json` (`JSON.parse` throws), `non-object-top-level` (parsed value is `null`, an array, or a scalar) — exact conditions per PD-3;
  3. **The diagnostic** — quote the landed `formatInvalidCardDiagnostic` output (WP01): names the class, carries the fixture path, cites this rubric; deterministic (fixed strings per class); present on BOTH surfaces — human output (single-file stdout line; suite FAIL-line suffix) and structured results (`detail.error`, carried by `--json` and projected via `src/cli/report/static.ts`);
  4. **Exit-code mapping** — reproduce the contract table: 0 = all conform (`src/cli/index.ts:1985`); 1 = any case failed, including invalid-input (`erroredResult` path); 2 = manifest load/run error (ExecutionError-raised; per-case fixture read failures are failed cases → exit 1); single-file unparseable card → 1 (new guard);
  5. **Gap status** — explicit statement that this is a new gap closure and RG-006 is NOT closed (a2a is not one of its four adapters).
- **Files**: `docs/rubric/a2a-card-input.md` (new).
- **Validation**: every check the document describes cites a source with the canonical grammar; no unwritten opinions (charter Testing policy).

### T020 — Index row in `docs/rubric/index.md`

- **Purpose**: the sanctioned registration mechanism (an unindexed rubric is a defect the index exists to surface).
- **Steps**: add one row to the main (non-vendor) table at the alphabetical position (`a2a-card-input` sorts before `crosslayer-contradiction-gate`): rubric-file link, cited-by naming the a2a adapter's invalid-card diagnostic (`src/adapters/a2a/card.ts` `formatInvalidCardDiagnostic`, consumed by the suite grader and the single-file guard), `citation-count` 0, `drift-check-status` "populated by script".
- **Files**: `docs/rubric/index.md`
- **Validation**: row shape matches the existing rows exactly (column count, link form).

### T021 — Checker clean + guide review

- **Purpose**: the mechanical gate + the no-side-effects confirmation.
- **Steps**: `node scripts/check-rubric-citations.mjs` passes with the new row (run the script; do not edit it). Guide review only: confirm the statements in `docs/guides/spec-kitty-conformance.md` and `docs/guides/report-diff.md` that touch rubric indexing remain true — no edits anywhere outside `owned_files`. Record the checker output via `spec-kitty agent tasks add-history WP05 --note "..."` and the Activity Log.
- **Files**: none (validation only).
- **Validation**: checker exit 0; no other file touched (`git status` in the lane shows exactly the two owned files).

## Test Strategy

- No unit tests (docs-only WP; the checker script is the gate). `pnpm build` unaffected.

## Definition of Done

- `docs/rubric/a2a-card-input.md` documents all five sections above, quoting the landed diagnostic; index row registered; checker clean; `recorded-gaps.md` untouched.

## Risks & Mitigations

- Wording drift from the landed implementation → T019 quotes the actual `formatInvalidCardDiagnostic` output post-WP01.
- Invisible citations → canonical grammar only (T021 checker run is the proof).
- RG-006 conflation → explicit gap-status section (T019 item 5).

## Rules

- Agents never commit, merge, rebase, check out, stash, reset or push — the orchestrator commits after scope + key checks.
- Edits confined to `owned_files`; nothing else in the tree may change.
- `recorded-gaps.md` and `scripts/check-rubric-citations.mjs` are never edited by this WP.