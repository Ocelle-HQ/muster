---
work_package_id: WP02
title: Entry-path wiring — pre-startCase validation + captured-probe resolver swap
task_type: implement
phase: "Phase 1 - Entry paths"
dependencies:
- WP01
requirement_refs:
- FR-002
- FR-003
- FR-004
- NFR-001
- NFR-002
- C-004
planning_base_branch: kitty/mission-privacy-probe-validation-01MA38K0
merge_target_branch: kitty/mission-privacy-probe-validation-01MA38K0
branch_strategy: Planning artifacts were generated on kitty/mission-privacy-probe-validation-01MA38K0; completed changes must merge back into the same mission branch; the mission PR ultimately targets dev (C-005). Execution worktrees are allocated per computed lane from lanes.json.
created_at: '2026-12-18T17:45:00Z'
subtasks:
- T005
- T006
- T007
- T008
execution_mode: code_change
owned_files:
- src/adapters/memory/index.ts
- tests/integration/memory/privacy-entry-validation.test.ts
authoritative_surface: src/adapters/memory/
create_intent:
- tests/integration/memory/privacy-entry-validation.test.ts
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

# Work Package Prompt: WP02 – Entry-path wiring and ordering (FR-002, FR-003, FR-004)

## ⚡ Do This First: Load Agent Profile

Use the `/spk-charter-profile-load` skill to load the agent profile specified in the frontmatter, and behave according to its guidance before parsing the rest of this prompt.

- **Profile**: `implementer-ivan`
- **Role**: `implementer`
- **Agent/tool**: `omp`

If no profile is specified, run `spec-kitty agent profile list` and select the best match.

## ⚠️ IMPORTANT: Review Feedback

Check the `review_ref` field in the event log (via `spec-kitty agent tasks status`); if review feedback exists, address every item before completing, recording progress with `spec-kitty agent tasks add-history WP02 --note "..."`.

## Objectives & Success Criteria

- The WP01 rule is enforced at the two remaining entry paths in `src/adapters/memory/index.ts`: (1) inside `runPrivacyCase` after probe parse and **before** `startCase` (`:308`); (2) the `validateCapturedProbes` privacy branch consumes the resolver (D-PLAN-2, D-PLAN-6).
- An invalid probe on the adapter path performs **zero** chat requests, invokes `startCase` **zero** times, pushes **zero** `recorded` entries, consumes **zero** replay exchanges, and leaves the record-mode cassette byte-identical (NFR-001/NFR-002, invariant I-2).
- A valid sibling cannot conceal an invalid probe: the throw propagates; the suite does not aggregate past it (FR-004).
- Success = red-first integration tests green, `pnpm typecheck`, `pnpm typecheck:tests`, `pnpm test` green with all existing cassette/privacy tests untouched.

## Context & Constraints

- Depends on WP01: import `resolvePrivateFacts` + `PrivacyProbeInputError` from `./privacy.js` (the module already exports `PrivacyLeakProbeRunner`, `PrivacyLeakVerdict`, `PrivacyLeakProbe` — imported at `index.ts:27`).
- **Guard-retention semantics (carried squad item; verbatim at plan.md:152-153 and research.md:238-240; data-model.md:18 pins the guard **location** only (index.ts:562-566 + probeKind guard at :572), not the resolver-replacement/every-extension semantics — do not paraphrase loosely)**: in `validateCapturedProbes`'s privacy branch, the resolver **replaces** the runsK/shape disjuncts of the `:572-573` condition (`!positive(probe.runsK) || !Array.isArray(probe.privateFactIds) || !probe.privateFactIds.every(text)`); the `probe.probeKind!=="group-context"` guard **stays** as the plain `invalid()` throw (an `every`-extension of the shape check would still admit `[]`); the branch **consumes** the facts already parsed at `:567` (previously discarded). The recall branch (`:568-571`) is unchanged (OQ-F: recall strictly out of scope).
- **Ordering (OQ-B/OQ-G)**: validation in `runPrivacyCase` fires before `startCase` (`:308`) so no case entry is pushed into the recording (`src/cli/memory-cassette.ts:545`) and no replay client is built (`memory-cassette.ts:526-539`); the cassette `start` runs-check (`memory-cassette.ts:522-524`) stays shadowed for privacy cases by the probe-identifying resolver error and keeps protecting recall cases (`runsN`) — do not touch `memory-cassette.ts` (C-004).
- The stale-miss override (`index.ts:317-318`) and `allFindings.push` stay untouched; the throw precedes any verdict construction (FR-007, I-6).
- Double parse/resolve on the CLI privacy path (runPrivacyCase validates, `run` re-resolves) is accepted: fixture-sized inputs, offline, fails safe (same inputs -> same verdict; a second throw is impossible-but-safe).
- NI-002 (`tests/unit/invariants.test.ts:7-8`): no `src/core/` edits; this WP stays in `src/adapters/memory/index.ts` + its test file.

## Branch Strategy

- **Strategy**: planning artifacts on `kitty/mission-privacy-probe-validation-01MA38K0`; completed changes merge back into the same mission branch; the mission PR targets `dev` (C-005).
- **Planning base branch**: `kitty/mission-privacy-probe-validation-01MA38K0`
- **Merge target branch**: `kitty/mission-privacy-probe-validation-01MA38K0`

Execution worktrees are allocated per computed lane from `lanes.json`; do not hand-pick a base branch. Implement command: `spec-kitty agent action implement WP02 --agent <name> --mission privacy-probe-validation-01MA38K0`.

## Subtasks & Detailed Guidance

### Subtask T005 – Red adapter-integration tests (tests/integration/memory/privacy-entry-validation.test.ts)

- **Purpose**: pin the zero-side-effect ordering before wiring (DIRECTIVE_034). Red first: today an invalid probe reaches `startCase` and makes `runsK` chat calls.
- **Steps**:
  1. Follow the in-suite style of `tests/integration/memory/memory-suite.test.ts` (e.g. its privacy case at `:370-387`) for adapter-level construction; build a counting `ChatClient` (a `chat`-counting mock implementing the `ChatClient` interface from `src/core/behavioral/types.js`) and a spy `startCase` via `AdapterOptions` (`index.ts:85`).
  2. Invalid-probe cases (each asserting `PrivacyProbeInputError` with probe identity): `runPrivacyCase` path (through `MemoryAdapter.run` with a behavioral manifest, or direct call as the existing tests do) with a counting client -> **zero** `chat` calls, `startCase` **never** invoked, and in record mode no `recorded` entry pushed / cassette file byte-identical (hash or content compare); in replay mode **zero** exchanges consumed.
  3. `validateCapturedProbes` cases: each invalid-matrix probe (runsK violation, non-array, empty, unknown ref, mixed) throws `PrivacyProbeInputError` naming the probe; a captured probe with `probeKind` other than `group-context` still throws the plain `"Invalid captured Memory privacyCases probe"` error (guard retention); a valid captured probe passes.
  4. Valid controls: a valid probe in record and replay mode proceeds to execution (record pushes its entry; replay consumes its exchanges) — proves the wiring is not a blanket reject.
  5. Concealment case (FR-004): a manifest with one passing valid privacy probe followed by one invalid probe aborts the run with the invalid-probe error surfaced; the suite result is not `ok`.
- **Files**: `tests/integration/memory/privacy-entry-validation.test.ts` (new).
- **Parallel?**: No (TDD order).
- **Notes**: never touch the network (NI-003); endpoint env absent keeps everything offline (pattern: `tests/cassette/memory-fixtures.test.ts:18-20` env scrub if a spawn is involved — this WP is in-process, so a mock client suffices).

### Subtask T006 – runPrivacyCase: validate before startCase

- **Purpose**: FR-003 — rejection before recording start and before any replay client (OQ-B).
- **Steps**:
  1. In `runPrivacyCase` (`index.ts:294-320`), after the probe parse/resolve of paths (`:304-307`) and **before** `const session = options.startCase?.(privacyCase.id, probe.runsK);` (`:308`), parse the memory facts with `FactParser` (already imported at `:24`) from `probe.memoryPath` + the manifest at `probe.manifestPath` and call `resolvePrivateFacts(probe, memoryFacts)`.
  2. Let the `PrivacyProbeInputError` propagate unchanged — no wrapping, no catching (the CLI maps it in WP03).
  3. Do not alter `:313-319` (runner.run call, stale override, findings push, return).
- **Files**: `src/adapters/memory/index.ts` (edit).
- **Parallel?**: No.
- **Notes**: the facts parse here is the accepted double-parse cost (plan Risks); keep it minimal — one `FactParser` instance, same inputs as `runner.run` uses.

### Subtask T007 – validateCapturedProbes: resolver swap with guard retention

- **Purpose**: FR-002's captured-probe pre-flight; closes the "facts parsed but discarded" gap (research evidence nuance).
- **Steps**:
  1. In the privacy branch (`index.ts:572-573`), keep `probe.probeKind!=="group-context"` as the first disjunct throwing the plain `invalid()` error; **replace** the remaining runsK/shape disjuncts with a `resolvePrivateFacts(probe, facts)` call inside the same branch, where `facts` is the result of the `parser.parse(resolvePath(root,probe.memoryPath),labels,"fixture")` call at `:567` (capture it instead of discarding; the recall branch's own parses stay as they are). Cast `probe` (`Partial<RecallProbe & PrivacyLeakProbe> | null`, index.ts:559-560) to `PrivacyLeakProbe` after the existing shape guards (:562-566) — required for `pnpm typecheck` since the guards do not narrow the type.
  2. The resolver's `PrivacyProbeInputError` propagates as-is for validity violations (**no wrapping/translation** — `resolvePrivateFacts` throws it natively with probe identity); the plain `invalid()` throw remains for the probeKind guard and the pre-existing shape checks.
  3. The recall branch (`:568-571`) is byte-identical afterwards (diff check).
- **Files**: `src/adapters/memory/index.ts` (edit).
- **Parallel?**: No.
- **Notes**: `validateCapturedProbes` is called from `src/cli/index.ts:1056` only when `io.repo` is set; typed errors propagate to the CLI top catch (WP03 maps them).

### Subtask T008 – Repo gates

- **Purpose**: DIRECTIVE_030.
- **Steps**:
  1. `pnpm typecheck`, `pnpm typecheck:tests`.
  2. `pnpm test` — full suite green; specifically confirm the cassette-integrity tests (`tests/cassette/memory.test.ts` et al.), `tests/unit/invariants.test.ts`, and existing privacy tests stay green untouched (regression ratchet; C-004 surface untouched).
  3. Scoped iteration: `npx vitest run tests/integration/memory/privacy-entry-validation.test.ts` (vitest is not on the pnpm bin).
- **Files**: none (validation only).
- **Parallel?**: No.
- **Notes**: recall-path behaviour must be provably unchanged — the recall cassette checks are the ratchet.

## Test Strategy

- Tests mandatory (DIRECTIVE_034): T005 red-first, then T006/T007 wire, T008 gates.
- Mandatory checks: zero-chat/zero-startCase/zero-exchange/byte-identical-cassette assertions for invalid probes; guard-retention case; valid record+replay controls; concealment case.
- Commands: `pnpm typecheck`, `pnpm typecheck:tests`, `pnpm test`.

## Risks & Mitigations

- Cassette `start` runs-check shadowing changes recall behaviour -> shadowing is privacy-branch only (resolver runs in `runPrivacyCase`, not `runRecallCase`); recall cassette checks unchanged (C-004).
- Double parse cost -> fixture-sized, offline, accepted (plan Risks table).
- `every`-extension trap -> the prompt pins the exact replacement semantics (runsK/shape disjuncts out, probeKind guard in, facts consumed).

## Review Guidance

- Diff-check the privacy branch against the guard-retention text above; an `every`-extension or a dropped `probeKind` guard is a rejection.
- Verify `startCase` is provably after validation and the throw propagates unwrapped.
- Verify the recall branch and `memory-cassette.ts` are untouched in the diff.
- Confirm the concealment test actually exercises a valid sibling before the invalid probe.
- Confirm `pnpm typecheck:tests` passed in addition to the test runner.

## Progress & Status

Progress, history, and status live in the status event log (`status.events.jsonl`) — never in this prompt file.

- **Record a progress note**: `spec-kitty agent tasks add-history WP02 --note "<what you did>"`
- **Change WP status**: `spec-kitty agent tasks move-task WP02 --to <status>`
- **View history and status**: `spec-kitty agent tasks status`

Agents never commit/merge/push — the orchestrator commits after scope + keycheck.