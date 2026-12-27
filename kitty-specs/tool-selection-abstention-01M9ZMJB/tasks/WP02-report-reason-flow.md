---
work_package_id: WP02
title: Report reason flow — trial-level projections carry the safe reason
dependencies:
- WP01
requirement_refs:
- FR-004
planning_base_branch: feat/tool-selection-abstention
merge_target_branch: feat/tool-selection-abstention
branch_strategy: Planning artifacts for this mission were generated on feat/tool-selection-abstention. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/tool-selection-abstention unless the human explicitly redirects the landing branch.
base_branch: kitty/mission-tool-selection-abstention-01M9ZMJB
base_commit: 93718fabdf2875681df8c98bfbe27d2b80e357f6
created_at: '2026-12-16T21:59:34.044309+00:00'
subtasks:
- T008
- T009
- T010
history: []
agent_profile: ''
authoritative_surface: src/cli/report/
create_intent: []
execution_mode: code_change
model: sonnet
owned_files:
- src/cli/report/static.ts
- tests/report/static-projections.test.ts
tags: []
tracker_refs: []
---

# WP02 — Report reason flow (FR-004)

## Objective

IC-04: the two trial-level projections in `src/cli/report/static.ts` carry `run.error` (the IC-01 safe reason) instead of the fixed string "Tool selection trial failed to execute." (`:488` `toolsTrials`, `:540` cut-case trials); the case-level cut channel at `:542` (`error: result.reason`) stays unchanged (E-8, X-09). Depends on WP01 (the reason strings must exist for the pins).

## Red first

`tests/report/static-projections.test.ts` pins at `:144`/`:332` assert today's fixed string / sentinel behavior; they must be reworked to the safe-reason carry BEFORE the projection edit, so the failure is red for the right reason.

## Subtasks

- **T008** — `static.ts:488` (`toolsTrials`) and `:540` (cut-case trials): replace the fixed string with the verbatim `run.error` carry; leave `:542`'s `error: result.reason` untouched; `selectedTool` measurement recording (`:483-484`) unchanged.
- **T009** — `static-projections.test.ts:122-153` deliberate update: the fabricated-error test's fixture input is reworked to an adapter-authored safe reason (NOT a string swap); `:144` flips under IC-04's verbatim carry; `:135` sentinels and `:147-149` negative privacy assertions stay true — no provider payload in report/`--json` stdout (NFR-002).
- **T010** — `static-projections.test.ts:292-338` deliberate update: the legacy-retention pin's retention intent is superseded by NFR-002 — `:332` re-pins to `tool-selection request failed: HTTP 503`; `:322-323` (legacy stdout CONTAINS sentinel host+credential via the excerpt) and `:327-328` negatives reworked per the plan; no golden regen (`fixtures/report/tools.*` carry no selection trials, E-10); `tests/report/release-contract.test.ts:165` canonical-bytes pin re-run only, no edits.

## Verification

`pnpm vitest run tests/report/static-projections.test.ts tests/report/release-contract.test.ts`; `pnpm build`; `pnpm test` (full offline suite — NFR-001 / SC-006, spec Done-when bullet 5; WP02 is the last code WP and depends on WP01).

## Stop conditions

- `src/cli/index.ts` gets zero edits — `--json` already nests `run.error` inside `selectionVerdicts.runs`; no new CLI surface (M49 item (e) stays open by design).
- Any pin failing outside the `:122-153` / `:292-338` deliberate-update sets is a stop, not a re-pin.

## Rules

- Agents never commit, merge, or push; the orchestrator commits after scope + key checks.
- Edits confined to `owned_files` (plus the frontmatter-listed `authoritative_surface` / `create_intent` surfaces).
- No network access in the offline suite.
- Any pin drift outside the named deliberate-update sets is a stop, not a re-pin.

## Activity Log — implement (M48WP02, 2026-12-16)

- **Files changed (owned):** `src/cli/report/static.ts` (T008 — `:488` `toolsTrials` and `:540` cut-case trials now carry `run.error` verbatim instead of the fixed string "Tool selection trial failed to execute."; `:542` case-level cut channel `error: result.reason` untouched; `selectedTool` measurement recording untouched), `tests/report/static-projections.test.ts` (T009 — `:122-153` deliberate update: `:135` fixture input reworked from the fabricated `Could not request <endpoint> with <credential>` to the adapter-authored safe reason `tool-selection request failed: HTTP 503` (fixture rework, not a string swap); `:144` flipped to the verbatim safe reason; sentinel constants and `:147-149` negative privacy assertions unchanged and true. T010 — `:292-338` deliberate update: retention test retitled ("strips provider error text from legacy Tools JSON and out of the side report"; retention intent superseded by NFR-002); `:322-323` reworked to `not.toContain` on the legacy `--json` stdout (no sentinel host/credential); `:327-328` negatives unchanged and true; `:332` re-pinned to `tool-selection request failed: HTTP 503`). No out-of-map code edits. `src/cli/index.ts` zero edits (stop condition honored); no golden regen (E-10); `tests/report/release-contract.test.ts` unchanged — `:165` canonical-bytes pin re-run only.
- **Gate counts:** `pnpm install --frozen-lockfile` run first (node_modules missing in lane-b). `pnpm vitest run tests/report/static-projections.test.ts tests/report/release-contract.test.ts` — 2 files / 28 tests passed. `pnpm build` — exit 0 (tsc + schema copy + report authorities). `pnpm test` — full offline suite: 191 files / 3358 passed | 4 skipped (3362), green (NFR-001 / SC-006).
- **Red-first evidence:** baseline focused run at lane-b HEAD before rework: 1 failed | 22 passed — the stale `:322` `toContain(host)` pin failing on WP01's NFR-002 excerpt strip (the known expected failure). After T009/T010 rework, BEFORE the T008 projection edit: 2 failed | 21 passed — both reworked pins (`:144`, `:332`) failed for the right reason (`expected "tool-selection request failed: HTTP 503", received "Tool selection trial failed to execute."`); every sentinel/privacy assertion passed. After T008: 23/23 green.
- **Regression coverage (per changed assertion):** (1) `:144` + `:332` pins — original guarantee: trial-level errors surface in the report `trials[].error` (nested trial errors preserved); regression that would have failed the original test — the projection dropping the trial error key — temporarily planted (`run.error !== undefined` → `false` at `:488`/`:540`): both replacement tests failed on the intended assertions (trials `toMatchObject` missing `error`); the fixed-string regression (pre-WP02 production behavior) was demonstrated red-first against both pins; restored → 23/23 green. (2) `:322-323` — original guarantee: legacy `--json` stdout retains provider error text (retention intent superseded by NFR-002); replacement protects CLI-boundary privacy; regression planted by re-introducing the ≤300-char body excerpt into error construction at `selection.ts:336`: the replacement test failed on the intended assertion `:322` ("expected … not to contain 'provider-error-sentinel.invalid'"); `selection.ts` restored byte-identical → green. (3) `:135` fixture rework — covered by both plants above; the fixture now uses the adapter-authored vocabulary and the carry/privacy guarantees are pinned at the projection boundary (test 1) and the CLI boundary (test 2).
- **Interpretations:** test 1's sentinel constants (`endpoint`/`credential`) remain defined and are asserted absent from the serialized report; because the fixture input is now an adapter-authored safe reason carrying no host material, those negatives are structurally true — the non-vacuous privacy check at the CLI boundary is test 2 (stubbed 503 fetch through the real `runCli`). `:327-328` stayed as-is per the plan ("negatives stay true"). All gates re-run on the exact final bytes after the temporary-mutation restores.