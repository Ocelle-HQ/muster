---
work_package_id: WP03
title: CLI surfaces — single-file invalid-input guard + human formatter diagnostic (FR-001, FR-004)
dependencies:
- WP01
- WP02
requirement_refs:
- FR-001
- FR-004
planning_base_branch: kitty/mission-a2a-card-parse-validation-01MA38JW
merge_target_branch: dev
branch_strategy: Planning artifacts for this mission were generated on kitty/mission-a2a-card-parse-validation-01MA38JW. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into kitty/mission-a2a-card-parse-validation-01MA38JW unless the human explicitly redirects the landing branch; the mission branch reaches its merge target dev by pull request (plan branch contract).
subtasks:
- T011
- T012
- T013
- T014
history:
- at: "2026-12-18T18:05:45Z"
  actor: system
  action: "Prompt generated via /spec-kitty.tasks"
agent_profile: implementer-ivan
role: implementer
agent: omp
model: sonnet
execution_mode: code_change
owned_files:
- src/cli/index.ts
- tests/a2a/cli-surfaces.test.ts
authoritative_surface: src/cli/
create_intent:
- tests/a2a/cli-surfaces.test.ts
---

# WP03 — CLI surfaces: single-file guard + human formatter (FR-001, FR-004)

## ⚡ Do This First: Load Agent Profile

Use the `/spk-charter-profile-load` skill to load the agent profile specified in the frontmatter (or any user-defined profile), and behave according to its guidance before parsing the rest of this prompt.

- **Profile**: `implementer-ivan`
- **Role**: `implementer`
- **Agent/tool**: `omp`

If no profile is specified, run `spec-kitty agent profile list` and select the best match for this work package's `task_type` and `authoritative_surface`.

## Objective

IC-03 (plan.md): both CLI surfaces reach the same verdict for an unreadable card. (1) The single-file check (`src/cli/index.ts:546-554`) gets an explicit invalid-input guard before `a2aLintCard` — today it exits 0 on unparseable input (E4); after the change it exits 1 with a human diagnostic (PD-2 single-file half; US-1 scenario 3). (2) `formatA2aSummaryHuman` (`:1993-2017`) extends the FAIL branch to append `detail.error` when present (PD-7; NFR-001).

## Context & Constraints (read first)

- `contracts/a2a-card-parse.md` §Single-file check contract and §Human summary contract — normative for both sites; §Exit-code mapping for the exit semantics.
- `plan.md` PD-2 (single-file half), PD-7, IC-03 row; `spec.md` FR-001/FR-004, NFR-001, E4/E5.
- Single-file site today: `parseAgentCard(raw, abs)` at `cli/index.ts:549` → `a2aLintCard(card)` at `:550` → serialized report via `io.outLine` → `capture?.("a2a", ...)` projection → `return report.ok ? 0 : 1` at `:553`. The guard switches the site to `parseAgentCardResult`; on `invalid-input`: print the diagnostic as a human line on stdout via `io.outLine` (same channel as the serialized report today), produce no lint report, capture no report projection for the invalid card, `return 1`. On `parsed`: unchanged.
- Same-string guarantee: the diagnostic comes from `formatInvalidCardDiagnostic` exported by WP01's `src/adapters/a2a/card.ts` (contract rule 4) — do NOT re-word or duplicate it.
- Formatter: `formatA2aSummaryHuman` is module-private — tests assert through packaged-CLI stdout. No in-repo packaged-CLI spawn precedent exists (the `release-guard`/`release-tarball-plugin` tests mention `dist/cli/index.js` only inside package.json fixtures and spawn `tar`) — the packaged-CLI spawn is an explicitly new pattern (defensible: CLI + exit codes are the product surface) and requires `pnpm build` first; real precedents: in-process `runCli` (`tests/a2a/behavioral-cli.test.ts:31,108`; exported `src/cli/index.ts:3480-3483`) and script-spawn `execFileSync("node", [scriptPath, ...])` (`tests/scripts/check-rubric-citations.test.ts:28-30`). Human-output assertion precedent: `tests/a2a/behavioral-cli.test.ts:181`. Do NOT add an export just for tests. The pre-existing file-read-failure class's `detail.error` already exists (`src/adapters/a2a/index.ts:121`) — its human FAIL line gains the same suffix (PD-7). No pin asserts the FAIL line (`tests/a2a/manifest.test.ts:665,699` are structured `toContain` pins). Zero-control summary lines stay byte-identical (`cli/index.ts:1996-2005`, existing IC-05 contract). `--json` output shape unchanged (already carries `detail`).
- Out of scope (C-002): `doA2aRun` exit logic (`:1985`), the report projection modules, the request planner.

## Subtasks

### T011 — Red: `tests/a2a/cli-surfaces.test.ts`

- **Purpose**: pin both surfaces before the edits (DIRECTIVE_034; red-first evidence).
- **Steps**: spawn the packaged CLI (`pnpm build` first; `execFileSync("node", ["dist/cli/index.js", ...])` pattern). Invalid content is written to a temp file (this WP does not depend on WP04's fixtures):
  1. single-file: `check <truncated-file> --adapter a2a` → exit 1; stdout contains the diagnostic naming the reason class + the fixture path + `docs/rubric/a2a-card-input.md`; stdout contains NO serialized lint report; (red today: exit 0, E4);
  2. single-file ratchet: `check tests/fixtures/a2a/cards/valid.json --adapter a2a` → exit 0 + the serialized report as today;
  3. formatter: `a2a run <temp mixed manifest>` (one invalid case + the valid sibling) → human output shows `FAIL <id>: <description> — <diagnostic>` for the invalid case and `PASS <id>: <description>` (no suffix) for the sibling; summary line unchanged in shape;
  4. file-read-failure FAIL line gains the same ` — <error>` suffix (PD-7 — a case whose `cardSource` is missing);
  5. `--json` variant: shape unchanged; `detail.error` present on the invalid case.
- **Files**: `tests/a2a/cli-surfaces.test.ts` (new)
- **Validation**: `npx vitest run tests/a2a/cli-surfaces.test.ts` fails for the right reasons (exit 0 today; no suffix today). Record the red signature.

### T012 — Single-file invalid-input guard

- **Purpose**: contract §Single-file check — the one changed site.
- **Steps**: at `cli/index.ts:546-554` switch to `parseAgentCardResult(raw, abs)`; on `status:"invalid-input"` → `io.outLine(formatInvalidCardDiagnostic(result.reason, abs))`, skip `a2aLintCard` and the `capture?.("a2a", ...)` projection, `return 1`; on `status:"parsed"` → continue with the existing `a2aLintCard(result.card)` path unchanged.
- **Files**: `src/cli/index.ts`
- **Validation**: T011 cases 1–2 green.

### T013 — `formatA2aSummaryHuman` FAIL-branch extension

- **Purpose**: contract §Human summary — NFR-001 on the suite surface.
- **Steps**: in the FAIL branch (`:1993-2017`), append ` — ${detail.error}` when `detail.error` is a string. Every other line byte-identical, including the zero-control summary line (`:1996-2005`) and the summary counts line. `--json` untouched.
- **Files**: `src/cli/index.ts`
- **Validation**: T011 cases 3–5 green.

### T014 — Scoped green + evidence

- **Steps**: `npx vitest run tests/a2a/cli-surfaces.test.ts tests/a2a/manifest.test.ts` green (the `manifest.test.ts:665,699` structured pins unedited); `pnpm typecheck` green. Record gate counts + red-first evidence via `spec-kitty agent tasks add-history WP03 --note "..."` and the Activity Log.

## Test Strategy

- Vitest; packaged-CLI spawn for exit-code/stdout assertions (the CLI surface is the product surface — charter Deployment Constraints); `pnpm typecheck` after edits; offline only.

## Definition of Done

- Single-file unparseable card: exit 1 + diagnostic line, no lint report, no projection; valid card unchanged.
- FAIL lines with `detail.error` carry the suffix (invalid-input AND the pre-existing file-read-failure class); all other lines byte-identical; `--json` shape unchanged.
- Red-first evidence recorded; typecheck clean; edits confined to `owned_files`.

## Risks & Mitigations

- Byte-identity of non-FAIL lines (zero-control clause) → T011 case 3 pins the summary shape before the edit.
- Duplicate/paraphrased diagnostic wording → both paths consume `formatInvalidCardDiagnostic` (contract rule 4).
- Spawn-based tests are slower → scoped file runs only; full suite is the WP04/mission gate.

## Rules

- Agents never commit, merge, rebase, check out, stash, reset or push — the orchestrator commits after scope + key checks.
- Edits confined to `owned_files`; nothing else in the tree may change.
- No network access in the offline suite.
- Any pin drift outside the deliberate-update sets named above is a stop, not a re-pin.