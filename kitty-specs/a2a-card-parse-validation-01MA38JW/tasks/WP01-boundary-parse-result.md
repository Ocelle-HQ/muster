---
work_package_id: WP01
title: Boundary parse result — parseAgentCardResult + reason classes + diagnostic builder (FR-001, FR-002)
dependencies: []
requirement_refs:
- FR-001
- FR-002
planning_base_branch: kitty/mission-a2a-card-parse-validation-01MA38JW
merge_target_branch: dev
branch_strategy: Planning artifacts for this mission were generated on kitty/mission-a2a-card-parse-validation-01MA38JW. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into kitty/mission-a2a-card-parse-validation-01MA38JW unless the human explicitly redirects the landing branch; the mission branch reaches its merge target dev by pull request (plan branch contract).
subtasks:
- T001
- T002
- T003
- T004
- T005
- T006
history:
- at: "2026-12-18T18:05:45Z"
  actor: system
  action: "Prompt generated via /spec-kitty.tasks"
agent_profile: implementer-ivan
role: implementer
agent: omp
model: opus
execution_mode: code_change
owned_files:
- src/adapters/a2a/card.ts
- tests/a2a/card.test.ts
authoritative_surface: src/adapters/a2a/
create_intent: []
---

# WP01 — Boundary parse result (FR-001, FR-002)

## ⚡ Do This First: Load Agent Profile

Use the `/spk-charter-profile-load` skill to load the agent profile specified in the frontmatter (or any user-defined profile), and behave according to its guidance before parsing the rest of this prompt.

- **Profile**: `implementer-ivan`
- **Role**: `implementer`
- **Agent/tool**: `omp`

If no profile is specified, run `spec-kitty agent profile list` and select the best match for this work package's `task_type` and `authoritative_surface`.

## Objective

IC-01 (plan.md): the explicit parse verdict at the adapter boundary (PD-1, PD-3; OQ-13 bound in spec). Add and export `parseAgentCardResult`, the `AgentCardParseReason`/`AgentCardParseResult` types, and the `formatInvalidCardDiagnostic` builder in `src/adapters/a2a/card.ts`; re-express `parseAgentCard` as a delegation whose observable behavior is byte-identical (C-003). TDD: red first.

## Context & Constraints (read first)

- `contracts/a2a-card-parse.md` §Boundary function — normative type block and rules 1–4 (this WP implements rules 1–4).
- `data-model.md` §AgentCardParseResult — entity invariants (incl. `raw: unknown` = the parsed top-level value; `null` for `empty-file`/`malformed-json`).
- `plan.md` PD-1, PD-3, IC-01 row; `spec.md` FR-001/FR-002, C-003.
- Current parser: `parseAgentCard` at `src/adapters/a2a/card.ts:180-211`; `emptyCard` shape at `:124-134`; fallbacks at `:182-188` (JSON.parse throw) and `:190-192` (non-object top level).
- Callers that stay untouched (C-003): `src/adapters/a2a/transport.ts:109`, `src/cli/request-plan.ts:255`; the `card.raw` JWS consumer is `src/adapters/a2a/signature.ts:120-137` (`buildSigningInput`; object-only guard `:124-126`; `:121` is the in-function comment anchor; re-verified as the sole `AgentCard.raw` consumer in the plan squad).
- Existing pins: `tests/a2a/card.test.ts:74-94` (emptyCard shape + non-throwing) and `:126-145` (non-object top-level shapes).
- Out of scope (C-002 + plan): deep card-schema validation (readable-but-minimal `{}` stays `status:"parsed"` — rule 1); transport/signature/control semantics; `docs/rubric/recorded-gaps.md`.

## Subtasks

### T001 — Red: failing `parseAgentCardResult` unit tests

- **Purpose**: prove the contract before the code exists (DIRECTIVE_034; red-first evidence for every new check).
- **Steps**: add tests to `tests/a2a/card.test.ts` importing `parseAgentCardResult`:
  1. empty content `""` and whitespace-only content → `status:"invalid-input"`, `reason:"empty-file"`, `raw` is `null`;
  2. `"{bad json!!!"` and the truncated shape `'{"name": "trunc'` → `"malformed-json"`, `raw` is `null`;
  3. `"null"`, `"[1, 2, 3]"`, `"42"`, `'"just a string"'` → `"non-object-top-level"`, `raw` equals the parsed top-level value;
  4. a well-formed object and `"{}"` → `status:"parsed"` with the card built exactly as today (rule 1);
  5. none of the above throws (rule 2);
  6. `discoveredFrom` is carried through unchanged on both variants.
- **Files**: `tests/a2a/card.test.ts`
- **Validation**: `npx vitest run tests/a2a/card.test.ts` fails for the right reason (the export does not exist yet) — record the red signature; any other failure mode is a stop.

### T002 — Implement the types + `parseAgentCardResult`

- **Purpose**: the normative boundary function (contract rules 1–2).
- **Steps**: in `src/adapters/a2a/card.ts` add and export `AgentCardParseReason` (`"empty-file" | "malformed-json" | "non-object-top-level"`), `AgentCardParseResult` (`{ status: "parsed"; card: AgentCard } | { status: "invalid-input"; reason; discoveredFrom; raw: unknown }` — exact contract block), and `parseAgentCardResult(rawJson: string, discoveredFrom: string): AgentCardParseResult`. Class conditions (PD-3): `empty-file` = content empty or whitespace-only; `malformed-json` = `JSON.parse` throws; `non-object-top-level` = parsed value is `null`, an array, or a scalar. `status:"parsed"` iff the top level parses as a JSON object. Never throws.
- **Files**: `src/adapters/a2a/card.ts`
- **Validation**: T001 tests for this function go green.

### T003 — Re-express `parseAgentCard` as a byte-identical delegation

- **Purpose**: contract rule 3 / C-003 — the existing parser keeps its exact observable behavior.
- **Steps**: `parseAgentCard` (`card.ts:180-211`) becomes a delegation that discards `status` and returns `emptyCard(discoveredFrom, result.raw)` for `invalid-input` (this preserves `raw` for non-object top levels exactly as `card.ts:190-192` does today) and `result.card` for `parsed`. Non-throwing; `emptyCard` shape (`:124-134`) unchanged.
- **Files**: `src/adapters/a2a/card.ts`
- **Validation**: the existing pins at `card.test.ts:74-94,126-145` pass with NO edits — they are the byte-identity guard. **Stop condition**: any existing pin failing after the delegation means the behavior is not byte-identical — stop and report; do not re-pin.

### T004 — Export `formatInvalidCardDiagnostic`

- **Purpose**: contract rule 4 — one exported diagnostic builder so the suite path (WP02) and the single-file guard (WP03) produce structurally the same string.
- **Steps**: export `formatInvalidCardDiagnostic(reason, discoveredFrom)` from `src/adapters/a2a/card.ts`. Deterministic fixed string per reason class (PD-3): names the class, carries the fixture path (`discoveredFrom`), and cites the rubric path `docs/rubric/a2a-card-input.md`. No `Date`, no random, no `localeCompare` — byte-stable (charter static-path determinism).
- **Files**: `src/adapters/a2a/card.ts`
- **Validation**: unit tests added in T005 go green.

### T005 — Pin maintenance + diagnostic-builder tests

- **Purpose**: keep the pin surface honest; lock the diagnostic contract.
- **Steps**:
  1. verify `card.test.ts:74-94,126-145` are green with no edits (T003 guard); update a pin ONLY where the plan's mechanism changes that surface (IC-01 split hint) — anything else is a stop;
  2. add `formatInvalidCardDiagnostic` unit tests: per-class string content, fixture-path carry, rubric citation present, and determinism (two calls → identical string).
- **Files**: `tests/a2a/card.test.ts`

### T006 — Scoped green + evidence

- **Purpose**: the WP's verification gate.
- **Steps**: `npx vitest run tests/a2a/card.test.ts` green; `pnpm typecheck` (tsc strict) green. Record gate counts and the red-first evidence (T001 run output) via `spec-kitty agent tasks add-history WP01 --note "..."` and the Activity Log.

## Test Strategy

- Vitest; scoped runs on `tests/a2a/card.test.ts` only (full suite is the WP04/mission gate — no parallel duplicate runs).
- `pnpm typecheck` after the source edits; no new dependencies; fully offline.

## Definition of Done

- `parseAgentCardResult`, the two types, and `formatInvalidCardDiagnostic` exported exactly per the contract block.
- `parseAgentCard` behavior byte-identical (all existing pins green, no edits); `transport.ts`/`request-plan.ts`/`signature.ts` untouched.
- New tests green; red-first evidence recorded; typecheck clean; edits confined to `owned_files`.

## Risks & Mitigations

- Byte-identity drift (C-003) → the existing pins are the guard; stop-don't-re-pin rule in T003.
- `raw` semantics for JWS → rule 3's `emptyCard(discoveredFrom, result.raw)` delegation; `signature.ts:120-137` consumer checked.
- Non-deterministic diagnostic → fixed strings only + the T005 determinism test.

## Rules

- Agents never commit, merge, rebase, check out, stash, reset or push — the orchestrator commits after scope + key checks.
- Edits confined to `owned_files`; nothing else in the tree may change.
- No network access in the offline suite.
- Any pin drift outside the deliberate-update sets named above is a stop, not a re-pin.