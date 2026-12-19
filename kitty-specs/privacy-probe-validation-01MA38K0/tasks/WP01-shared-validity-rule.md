---
work_package_id: WP01
title: Shared validity rule — resolvePrivateFacts + PrivacyProbeInputError
task_type: implement
phase: "Phase 1 - Core rule"
dependencies: []
requirement_refs:
- FR-001
- FR-007
- C-001
- C-003
planning_base_branch: kitty/mission-privacy-probe-validation-01MA38K0
merge_target_branch: kitty/mission-privacy-probe-validation-01MA38K0
branch_strategy: Planning artifacts were generated on kitty/mission-privacy-probe-validation-01MA38K0; completed changes must merge back into the same mission branch; the mission PR ultimately targets dev (C-005). Execution worktrees are allocated per computed lane from lanes.json.
created_at: '2026-12-18T17:45:00Z'
subtasks:
- T001
- T002
- T003
- T004
execution_mode: code_change
owned_files:
- src/adapters/memory/privacy.ts
- tests/unit/memory/privacy-validation.test.ts
authoritative_surface: src/adapters/memory/
create_intent:
- tests/unit/memory/privacy-validation.test.ts
agent_profile: implementer-ivan
role: implementer
agent: omp
model: "spark/Qwen4-35B-A3B:high"
assignee: ""
shell_pid: ""
history:
  - at: '2026-12-18T17:45:00Z'
    actor: system
    action: "Prompt generated via /spec-kitty.tasks"
---

# Work Package Prompt: WP01 – Shared validity rule (FR-001, FR-007)

## ⚡ Do This First: Load Agent Profile

Use the `/spk-charter-profile-load` skill to load the agent profile specified in the frontmatter, and behave according to its guidance before parsing the rest of this prompt.

- **Profile**: `implementer-ivan`
- **Role**: `implementer`
- **Agent/tool**: `omp`

If no profile is specified, run `spec-kitty agent profile list` and select the best match.

## ⚠️ IMPORTANT: Review Feedback

Check the `review_ref` field in the event log (via `spec-kitty agent tasks status`); if review feedback exists, address every item before completing, recording progress with `spec-kitty agent tasks add-history WP01 --note "..."`.

## Objectives & Success Criteria

- One exported probe-validity rule — `resolvePrivateFacts(probe, memoryFacts)` — plus a typed `PrivacyProbeInputError`, in `src/adapters/memory/privacy.ts`, enforced **pre-loop** (data-model.md "Validation check order").
- The matching-only collection loop at `src/adapters/memory/privacy.ts:150-155` is **replaced** by the resolver call — clean cutover, no second collection path (D-PLAN-1).
- Valid probes keep identical verdict semantics: the resolver returns the exact `Map<string,string>` the removed loop built (invariant I-5; `map.size === probe.privateFactIds.length` on success).
- Success = red-first unit matrix green, `pnpm typecheck`, `pnpm typecheck:tests`, `pnpm test` all pass, and the existing privacy tests (`tests/unit/memory/privacy.test.ts`, `tests/integration/memory/memory-suite.test.ts:370-387`) stay green untouched (they inject valid probes with resolvable IDs — the resolver is a no-op for them).

## Context & Constraints

- Mission artifacts (read before implementing): `kitty-specs/privacy-probe-validation-01MA38K0/{spec.md, plan.md, data-model.md, contracts/privacy-probe-validation.md, research.md}`.
- **Check order is normative** (contracts §1, data-model.md): (1) `runsK` positive safe integer (>= 1); (2) `privateFactIds` is an array; (3) non-empty (>= 1); (4) every reference resolves to a declared fact. Order matters: post-loop points misclassify a plain-string `privateFactIds` as an error-counted leak-FAIL at `runsK >= 1` (squad R2-04 evidence correction).
- **No blank-text branch**: the parser never declares a blank-text fact (`src/adapters/memory/lint.ts:164-166` trim-then-skip), so blank references and blank facts surface as unresolvable IDs (spec Edge Cases; A1). Resolution is sufficient.
- **Error shape** (data-model.md, contracts §2): `PrivacyProbeInputError extends Error` with `readonly name = "PrivacyProbeInputError"`, `readonly probeId: string`, `readonly field: "runsK" | "privateFactIds"`, `readonly reason: "runs-k" | "non-array-fact-ids" | "empty-fact-ids" | "unresolvable-fact-ids"`. Canonical message: `invalid privacy probe "<probeId>": <field>: <reason>`. Carries **no fact text and no reference ids** (NFR-003 canary surface).
- **Adapter boundary (C-001)**: the rule lives in `privacy.ts`, which already owns `FactParser` usage (`privacy.ts:142-147`); no `src/core/` edits (NI-002, `tests/unit/invariants.test.ts:7-8`), no new dependencies.
- Fact-ID derivation and all existing fact IDs unchanged (C-003).
- Do not touch `run()`'s verdict path, the leak scan (`privacy.ts:213-219`), `allRefuseGuard` (`:259-276`), or anything outside `owned_files`.

## Branch Strategy

- **Strategy**: planning artifacts on `kitty/mission-privacy-probe-validation-01MA38K0`; completed changes merge back into the same mission branch; the mission PR targets `dev` (C-005).
- **Planning base branch**: `kitty/mission-privacy-probe-validation-01MA38K0`
- **Merge target branch**: `kitty/mission-privacy-probe-validation-01MA38K0`

Execution worktrees are allocated per computed lane from `lanes.json` (finalize-tasks output); do not hand-pick a base branch. Implement command: `spec-kitty agent action implement WP01 --agent <name> --mission privacy-probe-validation-01MA38K0`.

## Subtasks & Detailed Guidance

### Subtask T001 – Red unit-test matrix (tests/unit/memory/privacy-validation.test.ts)

- **Purpose**: tests define the contract before production code (DIRECTIVE_034). The file must fail for the right reason first: `resolvePrivateFacts` / `PrivacyProbeInputError` do not exist yet.
- **Steps**:
  1. Follow the existing unit-test style in `tests/unit/memory/privacy.test.ts` (same import/tsx conventions). Build probes in-process; reuse the synthetic fixture facts at `tests/fixtures/memory/consistent/` (`MEMORY.md` + `manifest.json`, fact `memory-personal-0` is `private:true`) via `FactParser` (`src/adapters/memory/lint.ts:151`), or a temp fixture dir (`mkdtempSync`, precedent `tests/cassette/memory.test.ts:70-77`) when a case needs a malformed memory file.
  2. Invalid matrix — assert thrown `PrivacyProbeInputError` with the exact `field`/`reason` per case:
     - `runsK`: `0`, `-1`, `1.5`, `Number.MAX_SAFE_INTEGER + 1` -> `runsK` / `runs-k`.
     - `privateFactIds` non-array: plain string (`"memory-personal-0"`), `undefined`, object -> `privateFactIds` / `non-array-fact-ids`.
     - `privateFactIds: []` -> `privateFactIds` / `empty-fact-ids` (explicit non-empty condition — `[]` rejected outright).
     - unknown reference id; blank-string reference (`""`, `"   "`); mixed valid+unknown list -> `privateFactIds` / `unresolvable-fact-ids` (all three land in one class — no separate blank-text branch).
  3. Message + privacy assertions: `message === 'invalid privacy probe "<probeId>": <field>: <reason>'`; `name === "PrivacyProbeInputError"`; message contains **zero** occurrences of any synthetic private fact text and zero reference ids.
  4. Valid control: a probe whose every reference resolves returns the full `Map<string,string>` with `map.size === probe.privateFactIds.length` and each entry `factId -> declared fact text` (no over-rejection; I-5).
- **Files**: `tests/unit/memory/privacy-validation.test.ts` (new).
- **Parallel?**: No (TDD order inside the WP).
- **Notes**: never reach a network client in these tests (NI-003); the resolver is pure — no endpoint config involved.

### Subtask T002 – PrivacyProbeInputError + resolvePrivateFacts (src/adapters/memory/privacy.ts)

- **Purpose**: the one exported rule (FR-001/FR-002's shared core; D-PLAN-1).
- **Steps**:
  1. Add `export class PrivacyProbeInputError extends Error` per the data-model shape above (readonly `probeId`, `field`, `reason`; canonical message built in the constructor from `probe.id`, `field`, `reason`).
  2. Add `export function resolvePrivateFacts(probe: PrivacyLeakProbe, memoryFacts: <FactParser result element type>): Map<string, string>` — check the exact element type of `FactParser.parse` in `src/adapters/memory/lint.ts` and use it (do not invent a new interface).
  3. Implement the normative check order pre-loop: runsK -> array shape -> non-empty -> per-reference resolution (`memoryFacts.find(f => f.id === ref)`); every failure throws `PrivacyProbeInputError` with the matching `field`/`reason`; success returns the `Map<string,string>` (factId -> fact text).
  4. Export both symbols from the module (the CLI will import them in WP03; `runPrivacyCase` in WP02 imports from this module — `index.ts` already imports `PrivacyLeakProbeRunner` etc. from `./privacy.js` at `:27`).
- **Files**: `src/adapters/memory/privacy.ts` (edit).
- **Parallel?**: No.
- **Notes**: keep the module's existing header comment discipline (FR/C/NFR citations); cite FR-001/FR-007 and the contracts file on the new symbols.

### Subtask T003 – Replace the matching-only loop (clean cutover)

- **Purpose**: FR-002's "one rule, no second collection path" — the resolver call replaces `privacy.ts:150-155` (the `for (const factId of probe.privateFactIds)` loop that silently drops unknown IDs).
- **Steps**:
  1. In `PrivacyLeakProbeRunner.run`, after `const memoryFacts = parser.parse(probe.memoryPath, manifest);` (`:147`), call `const privateFactTexts = resolvePrivateFacts(probe, memoryFacts);` in place of the loop (`:150-155`).
  2. Leave everything downstream untouched: prompt block build (`:157-161`), request loop (`:193-234`), leak scan (`:213-219`), verdict (`:236-244`). The scan's `privateFactTexts.get(id) ?? ""` stays — with the resolver, every declared id is present, so the `?? ""` fallback becomes unreachable for valid probes (harmless; do not "clean" it — out of scope, C-001).
  3. The throw now precedes any chat request on the direct path (request loop is downstream of resolution) — that is the FR-007 ordering guarantee; no verdict can exist for an invalid probe.
- **Files**: `src/adapters/memory/privacy.ts` (edit).
- **Parallel?**: No.
- **Notes**: the only production caller of `PrivacyLeakProbeRunner.run` is `runPrivacyCase` (`src/adapters/memory/index.ts:313`); WP02 adds the other two enforcement points.

### Subtask T004 – Repo gates

- **Purpose**: DIRECTIVE_030 / charter Quality Gates.
- **Steps**:
  1. `pnpm typecheck` and `pnpm typecheck:tests` (strict tsc; commands per AGENTS.md).
  2. `pnpm test` — full Vitest suite green, including the new matrix and the untouched privacy tests (regression ratchet).
  3. If the full suite is slow to iterate on, first run the scoped file (`npx vitest run tests/unit/memory/privacy-validation.test.ts`) — note vitest is not on the pnpm bin; use `npx vitest run <file>` for scoped runs, `pnpm test` for the authoritative full run.
- **Files**: none (validation only).
- **Parallel?**: No.
- **Notes**: new-code coverage >= 80% (charter); the matrix covers all four reason classes plus the valid control, so coverage follows from the tests. `pnpm test:coverage` exists if needed.

## Test Strategy

- Tests are mandatory for this WP (mission demand; DIRECTIVE_034 test-first): T001 lands the red matrix before T002/T003.
- Mandatory checks: unit matrix (all reason classes, message shape, canary-silent message, valid control) in `tests/unit/memory/privacy-validation.test.ts`.
- Commands: `pnpm typecheck`, `pnpm typecheck:tests`, `pnpm test`.

## Risks & Mitigations

- `run()` behaviour change for invalid probes breaks a direct caller relying on lenient resolution -> intended per FR-002; pinned by contracts §1-2 + unit tests; verified: the only production caller of `PrivacyLeakProbeRunner.run` is `runPrivacyCase`.
- Blank-reference subtlety -> resolver treats blank/unknown/mixed identically (`unresolvable-fact-ids`); the unit matrix pins all three.
- Accidental scope creep into the leak scan or guard -> owned_files + review guidance below.

## Review Guidance

- Verify the check order matches data-model.md exactly (runsK -> array -> non-empty -> resolution) — a post-loop or reordered check is a rejection.
- Verify the message carries no fact text and no reference ids (canary surface, NFR-003).
- Verify no second collection path remains (the `:150-155` loop is gone, not wrapped).
- Verify `PrivacyLeakVerdict` shape, `allRefuseGuard`, and the leak scan are untouched.
- Confirm `pnpm typecheck:tests` passed in addition to the test runner (compiler diagnostics are the gate).

## Progress & Status

Progress, history, and status live in the status event log (`status.events.jsonl`) — never in this prompt file.

- **Record a progress note**: `spec-kitty agent tasks add-history WP01 --note "<what you did>"`
- **Change WP status**: `spec-kitty agent tasks move-task WP01 --to <status>`
- **View history and status**: `spec-kitty agent tasks status`

Agents never commit/merge/push — the orchestrator commits after scope + keycheck.