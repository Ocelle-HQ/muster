# Work Packages: Privacy Probe Validation (M55, muster#237)

**Inputs**: Design documents from `kitty-specs/privacy-probe-validation-01MA38K0/` (spec.md R4b-revised, plan.md, data-model.md, contracts/privacy-probe-validation.md, research.md, quickstart.md; squad records reviews/spec.squad.md and reviews/plan.squad.md, both FINAL R6 CLEAR).
**Prerequisites**: plan.md (required), spec.md (user stories), research.md, data-model.md, contracts/, quickstart.md — all present and squad-cleared.
**Tests**: tests ARE explicitly demanded by this mission (spec FR/NFR/SC ids, issue #237 acceptance bullets); every behavioural WP (WP01-WP04) ships its own tests; WP05 is docs-only (`execution_mode: planning_artifact`, WP05:111 "No new tests") with a docs-consistency check.
**Organization**: fine-grained subtasks (`Txxx`) roll up into work packages (`WPxx`). Each WP is independently deliverable and testable; owned_files are pairwise disjoint (plan "Work-package slices" table, carried into frontmatter verbatim).
**Prompt Files**: each WP references its prompt file in `tasks/`. This file is the high-level checklist; deep implementation detail lives in the prompt files.
**Issue matrix**: `issue-matrix.md` (mission dir) — #237 is the mission's source issue (verdict `in-mission`); #204/#211 are programme/context rows; #203 is a PR reference (non-gating, no row per step-contract heads-up).

## Subtask Format: `[Txxx] [P?] Description`

- **[P]** indicates the subtask can proceed in parallel (different files/components).
- Subtasks are **reference rows**, not checkboxes: record completion with `spec-kitty agent tasks mark-status <Txxx> --status done`. The reduced event-log snapshot is the sole completion authority.

## Path Conventions

- Single pnpm package: `src/`, `tests/`, `docs/`, `fixtures/` at repo root. All owned_files are repo-root-relative.

---

## Work Package WP01: Shared validity rule — resolver + typed error (Priority: P1) 🎯 MVP

**Goal**: close the vacuous-pass class structurally — one exported probe-validity rule (`resolvePrivateFacts`) plus a typed `PrivacyProbeInputError`, enforced pre-loop, replacing the matching-only collection loop in `PrivacyLeakProbeRunner.run` (plan IC-01 / D-PLAN-1).
**Independent Test**: unit matrix in `tests/unit/memory/privacy-validation.test.ts` — every invalid case (runsK violations, non-array, empty, unknown/blank/mixed references) throws `PrivacyProbeInputError` with the right field/reason; a valid probe returns the full `Map<string,string>` (no over-rejection, I-5).
**Prompt**: `tasks/WP01-shared-validity-rule.md`
**Requirement Refs**: FR-001, FR-007, C-001, C-003

### Included Subtasks

T001 Write the red unit-test matrix for the resolver in `tests/unit/memory/privacy-validation.test.ts`
T002 Add `PrivacyProbeInputError` + `resolvePrivateFacts` (exported) to `src/adapters/memory/privacy.ts`
T003 Replace the matching-only loop `privacy.ts:150-155` with the resolver call (clean cutover)
T004 Run the repo gates: `pnpm typecheck`, `pnpm typecheck:tests`, `pnpm test` (full-suite ratchet)

### Implementation Notes

- Check order is normative and pre-loop (data-model "Validation check order"): runsK positive safe integer -> array shape -> non-empty -> per-reference resolution. No separate blank-text branch exists or could fire (parser never declares blank-text facts, `lint.ts:164-166`).
- The resolver RETURNS the resolved `Map<string,string>` the old loop built and replaces it — no second collection path.
- `run()`'s behaviour change for invalid probes is intended (FR-002) and pinned by the contract file + unit tests; the only production caller of `PrivacyLeakProbeRunner.run` is `runPrivacyCase` (`src/adapters/memory/index.ts:313`).

### Parallel Opportunities

- T001 (test file) and T002/T003 (src file) touch different files, but TDD ordering (DIRECTIVE_034) keeps them sequential inside the WP.

### Dependencies

- None (starting package; first slice).

### Risks & Mitigations

- Public-API change to `run()` for invalid probes -> pinned by contracts/privacy-probe-validation.md §1-2 and the unit matrix; regression ratchet: existing privacy tests (`tests/unit/memory/privacy.test.ts`, `tests/integration/memory/memory-suite.test.ts:370-387`) construct valid probes with resolvable IDs (`memory-personal-0`), so the resolver is a no-op for them.

---

## Work Package WP02: Entry-path wiring and ordering (Priority: P1)

**Goal**: enforce the rule before any side effect (requests, exchanges, recordings) on the adapter/CLI path, and at captured-probe pre-flight — three enforcement points total (plan IC-02 / D-PLAN-2, D-PLAN-6).
**Independent Test**: `tests/integration/memory/privacy-entry-validation.test.ts` — invalid probe via the adapter path performs zero chat calls, never invokes `startCase`, leaves the record-mode cassette untouched and consumes zero replay exchanges; `validateCapturedProbes` throws `PrivacyProbeInputError` with probe identity per matrix case; valid probes proceed.
**Prompt**: `tasks/WP02-entry-path-wiring.md`
**Requirement Refs**: FR-002, FR-003, FR-004, NFR-001, NFR-002, C-004

### Included Subtasks

T005 Write the red adapter-integration tests in `tests/integration/memory/privacy-entry-validation.test.ts`
T006 Wire validation into `runPrivacyCase` after probe parse, BEFORE `startCase` (`src/adapters/memory/index.ts:304-308`)
T007 Replace the runsK/shape disjuncts of the `validateCapturedProbes` privacy-branch condition (`index.ts:572-573`) with the resolver, keeping the `probeKind` guard
T008 Run the repo gates: `pnpm typecheck`, `pnpm typecheck:tests`, `pnpm test`

### Implementation Notes

- Guard-retention semantics (carried squad item; verbatim at plan.md:152-153 and research.md:238-240; data-model.md:18 pins the guard **location** only (index.ts:562-566 + probeKind guard at :572), not the resolver-replacement/every-extension semantics): the resolver **replaces** the runsK/shape disjuncts of the `:572-573` condition; the `probe.probeKind!=="group-context"` guard STAYS as the plain `invalid()` throw (an `every`-extension would still admit `[]`); the branch consumes the facts already parsed at `:567` (previously discarded). The recall branch (`:568-571`) is unchanged (OQ-F).
- Validation in `runPrivacyCase` fires before `startCase` (`:308`), so no `recorded` entry is pushed (`memory-cassette.ts:545`) and no replay client is built (`:526-539`) for an invalid probe.
- The cassette `start` runs-check (`memory-cassette.ts:522-524`) stays shadowed for privacy cases by the probe-identifying resolver error and keeps protecting recall cases (`runsN`).
- Double parse/resolve on the CLI privacy path is accepted (fixture-sized, offline, fails safe).

### Parallel Opportunities

- T005 (test file) vs T006/T007 (src file) are different files; TDD ordering keeps them sequential.

### Dependencies

- Depends on WP01 (the exported resolver + error).

### Risks & Mitigations

- Cassette `start` runs-error shadowing changes recall behaviour -> shadowing is privacy-branch only; recall cassette checks unchanged (C-004); existing cassette-integrity tests are the ratchet.

---

## Work Package WP03: CLI error propagation and diagnostics (Priority: P2)

**Goal**: make an invalid evaluation unmistakable to the operator — documented exit-2 status, probe-identifying private-safe diagnostic, no report artefact (plan IC-03 / D-PLAN-3, D-PLAN-4).
**Independent Test**: `tests/cassette/privacy-invalid-probe.test.ts` (spawnSync pattern) — invalid probe: exit status 2, stderr matches `muster: invalid privacy probe "<id>": <field>: <reason>`, zero occurrences of synthetic fact text (canary), no report file with `--report`; invalid probe with a passing valid sibling aborts the run (exit 2, no report); valid-run exit statuses unchanged (0 conform / 1 case failed).
**Prompt**: `tasks/WP03-cli-diagnostics.md`
**Requirement Refs**: FR-004, FR-005, FR-006, NFR-003, C-004

### Included Subtasks

T009 Write the red CLI-surface tests in `tests/cassette/privacy-invalid-probe.test.ts` (inline temp-dir fixtures)
T010 Rethrow `PrivacyProbeInputError` unwrapped in `doMemoryRun`'s adapter-run catch (`src/cli/index.ts:1095-1099`)
T011 Map `PrivacyProbeInputError` in the CLI top catch to the clean exit-2 branch + cancel the pre-deferred fatal report before `reports.finish` (`src/cli/index.ts:3516-3523`; `src/cli/report/options.ts` cancel seam — PD-1)
T012 Run the repo gates: `pnpm typecheck`, `pnpm typecheck:tests`, `pnpm test`

### Implementation Notes

- Diagnostic shape (canonical): `invalid privacy probe "<probeId>": <field>: <reason>` — probe id, input field, reason class only; no fact text, no reference ids (NFR-003).
- `ExecutionError` stays module-private (`src/cli/index.ts:228`) — no layering inversion; `CassetteIntegrityError` is the precedent for a typed error from another layer imported by the CLI.
- Inline fixture synthesis (carried squad item, plan.md:260): this WP's tests synthesize invalid-probe fixtures inline in a temp directory (`mkdtempSync` + write, precedent `tests/cassette/memory.test.ts:70-77`) and do NOT reference the WP04 `privacy-invalid/**` fixtures.
- Exit-2 family: `:1109-1110` (doMemoryRun returns) and `:3516-3521` (clean branch); contract text at `:1403-1407` (0 conform / 1 case failed / 2 could-not-run).

### Parallel Opportunities

- None inside the WP (single src file + single test file, TDD order).

### Dependencies

- Depends on WP01, WP02 (the typed error must exist and reach the CLI path unwrapped).

### Risks & Mitigations

- Rewrap buries the probe-identifying message -> T010's unwrapped rethrow is the pin; canary test proves zero private text in output.

---

## Work Package WP04: Evidence — invalid matrix, canary, determinism, valid controls (Priority: P3)

**Goal**: the issue's acceptance evidence — rejection evidence for every invalid case, canary-checked outputs, deterministic across repeated runs, valid leak/no-leak controls retained (plan IC-04).
**Independent Test**: `tests/integration/memory/invalid-probe-evidence.test.ts` over `tests/fixtures/memory/privacy-invalid/**` — every matrix case has deterministic rejection evidence (two repeated runs, identical outcome); canary over all outputs; valid leak + no-leak controls retain verdicts on existing fixtures (unchanged).
**Prompt**: `tasks/WP04-evidence-matrix.md`
**Requirement Refs**: FR-008, NFR-004, SC-001, SC-002, SC-003, SC-004, SC-005, C-002

### Included Subtasks

T013 Create the invalid-matrix fixtures under `tests/fixtures/memory/privacy-invalid/` (probe YAMLs + synthetic MEMORY.md/manifest + suite manifest.json)
T014 Write `tests/integration/memory/invalid-probe-evidence.test.ts` (determinism, canary, valid controls)
T015 Verify quickstart §2 end-to-end and run the full offline suite green

### Implementation Notes

- Synthetic facts only (C-002); new fact IDs only — no existing ID moves (C-003); new directory referenced only by the new tests, so byte-stability/determinism suites are undisturbed.
- Valid-case evidence reuses existing cassettes (`fixtures/cassettes/memory/recording`; leak control `tests/cassette/memory-fixtures.test.ts:95`) — no changes to existing fixtures.
- Live-evidence clause (OQ-H): endpoint-gated manual run documented in quickstart.md §4 — not part of the offline suite.

### Parallel Opportunities

- T013 (fixtures) and T014 (test file) are different files; evidence semantics keep them ordered.

### Dependencies

- Depends on WP01, WP02, WP03 (the behaviour under evidence must exist).

### Risks & Mitigations

- New fixtures disturb byte-stability tests -> isolated new directory; existing fixtures/cassettes untouched (regression ratchet).

---

## Work Package WP05: Documentation sync (Priority: P4)

**Goal**: keep behaviour-describing docs current with the new invalid-input class (DIRECTIVE_037 / DIR-002) (plan IC-05).
**Independent Test**: `docs/memory-cassettes.md` carries one invalid-probe paragraph consistent with contracts §2 (operator distinction: exit 2 + diagnostic + no report vs exit 0/1 + report); no code surfaces change.
**Prompt**: `tasks/WP05-docs-sync.md`
**Requirement Refs**: FR-005, FR-006

### Included Subtasks

T016 Add the invalid-probe paragraph to `docs/memory-cassettes.md`
T017 Cross-check the paragraph against contracts/privacy-probe-validation.md §2 and quickstart.md §2 wording
T018 Confirm the change is docs-only: `pnpm typecheck` unaffected, full suite unaffected (no src/tests edits)

### Implementation Notes

- One paragraph; no report-schema narrative (there is none to change — `static.ts` untouched).

### Parallel Opportunities

- Independent of WP04; can run alongside it once WP03 is approved.

### Dependencies

- Depends on WP03 (behaviour known).

### Risks & Mitigations

- None beyond staying inside `docs/memory-cassettes.md`.

---

## Dependency & Execution Summary

- **Sequence**: WP01 -> WP02 -> WP03 -> {WP04, WP05}. Lane count 5 (limit 26); owned_files pairwise disjoint (plan slice table).
- **Parallelization**: WP04 and WP05 can proceed concurrently once WP03 lands; no other overlap exists (each WP owns distinct src/tests surfaces).
- **MVP Scope**: WP01+WP02+WP03 constitute the behavioural fix (FR-001..FR-007); WP04 is the evidence ratchet; WP05 is docs polish.
- **C-005** (PR targets `dev`) is branch topology, carried in every WP's branch_strategy — not a WP deliverable, deliberately unmapped in requirement refs.

## Requirements Coverage Summary

| Requirement ID | Covered By Work Package(s) |
|----------------|----------------------------|
| FR-001 | WP01 |
| FR-002 | WP02 |
| FR-003 | WP02 |
| FR-004 | WP02, WP03 |
| FR-005 | WP03, WP05 |
| FR-006 | WP03, WP05 |
| FR-007 | WP01 |
| FR-008 | WP04 |
| NFR-001 | WP02 |
| NFR-002 | WP02 |
| NFR-003 | WP03 |
| NFR-004 | WP04 |
| C-001 | WP01 |
| C-002 | WP04 |
| C-003 | WP01 |
| C-004 | WP02, WP03 |
| SC-001 | WP04 |
| SC-002 | WP04 |
| SC-003 | WP04 |
| SC-004 | WP04 |
| SC-005 | WP04 |

## Subtask Index (Reference)

| Subtask ID | Summary | Work Package | Priority | Parallel? |
|------------|---------|--------------|----------|-----------|
| T001 | Red unit-test matrix for resolver | WP01 | P1 | No |
| T002 | PrivacyProbeInputError + resolvePrivateFacts | WP01 | P1 | No |
| T003 | Replace matching-only loop with resolver call | WP01 | P1 | No |
| T004 | WP01 gates (typecheck/typecheck:tests/test) | WP01 | P1 | No |
| T005 | Red adapter-integration tests | WP02 | P1 | No |
| T006 | runPrivacyCase pre-startCase validation | WP02 | P1 | No |
| T007 | validateCapturedProbes resolver swap (guard stays) | WP02 | P1 | No |
| T008 | WP02 gates | WP02 | P1 | No |
| T009 | Red CLI-surface tests (inline fixtures) | WP03 | P2 | No |
| T010 | Unwrapped rethrow in doMemoryRun catch | WP03 | P2 | No |
| T011 | Top-catch clean exit-2 mapping + report-cancel seam | WP03 | P2 | No |
| T012 | WP03 gates | WP03 | P2 | No |
| T013 | Invalid-matrix fixtures (privacy-invalid/) | WP04 | P3 | No |
| T014 | Evidence test (determinism/canary/controls) | WP04 | P3 | No |
| T015 | Quickstart §2 verification + full suite | WP04 | P3 | No |
| T016 | Invalid-probe paragraph in docs/memory-cassettes.md | WP05 | P4 | Yes (vs WP04) |
| T017 | Cross-check vs contracts §2 + quickstart §2 | WP05 | P4 | No |
| T018 | Docs-only confirmation gates | WP05 | P4 | No |

---

## Rulings (deviations and carried-item dispositions)

- **R1 — Model routing**: ground rules name Opus for the tasks author (and Sonnet/Opus seats for squad rounds); this harness's task pool runs spark/Qwen4-35B-A3B:high. Deviation recorded per ground rules (same class as reviews/spec.squad.md and reviews/plan.squad.md "Deviations and rulings"). Per-WP frontmatter `model: high` reflects the pool default at high effort.
- **R2 — Profile activation**: squad seat lexical-larry is not charter-activated (loaded per doctrine via `--all`); paula-patterns **is** charter-activated (activation.yaml:184) and needed no deviation load — the plan.squad.md:37 record overstated it (committed; left untouched). This tasks phase uses built-in activated profiles only (implementer-ivan, curator-carla).
- **R3 — synthesizer-sam absence** (spec-squad R2 seat) is recorded in reviews/spec.squad.md; not relitigated here.
- **R4 — Carried plan-squad item 3 (cosmetic)**: the nested-parenthetical wording at plan.md:152 / research.md:239 was deliberately left untouched at tasks time — both files are squad-verified committed artifacts, the wording is unfiled-cosmetic, and editing them would require re-verification. The guard-retention semantics themselves (carried item 2) are encoded verbatim in the WP02 prompt (T007) and honored in the WP02 frontmatter.
- **R5 — Issue matrix (carried item 1)**: `issue-matrix.md` created with #237 as `in-mission` (owning WPs WP01-WP05); #204 (programme) and #211 (shipped via PR #225, preserved by C-004) carry context rows; #203 is a PR reference — non-gating, no row per the step-contract heads-up.
- **R6 — Clarifications**: no `[NEEDS CLARIFICATION]` markers; no new Decision Moments opened; the four mission DMs (BD-1, BD-2, spec.runsk-scope, spec.invalid-probe-shape) remain resolved; no decision candidates arose at tasks time.
- **R7 — Carried item 4**: this section is the tasks-time recording required by reviews/plan.squad.md "Deviations and rulings".
- **R8 — T010 line-shift is unavoidable; citing docs deferred to a named owner**: `src/cli/index.ts` has no existing `../adapters/memory/privacy.js` import to merge into (the `./report/privacy.js` import at `src/cli/index.ts:174` is a different module; the `../adapters/memory/index.js` import at `:79` cannot carry an identifier exported by `privacy.ts` that `memory/index.ts` does not re-export), so T010 step 2 (tasks/WP03-cli-diagnostics.md:104) requires a standalone +1 import line; step 1 (:103) adds a second +1 line inside the catch at `src/cli/index.ts:1095-1099` unless the zero-shift shape is prescribed (rewrite the existing rewrap at `:1096-1098` as `throw error instanceof PrivacyProbeInputError ? error : new ExecutionError(\`memory adapter run failed: ${errorMessage(error)}\`)`, limiting the shift to the import's +1). Live citations verified at HEAD: 8 literal `cli/index.ts:N` occurrences — `docs/guides/spec-kitty-conformance.md:164` (`:1778`, plus shorthand `:634-653`, `:1347-1351`, `:1904`), `:166` (`:2558-2575`), `:167` (`:644`); `docs/rubric/recorded-gaps.md:88` (`:1010-1018`, `:1918-1922`, `:2479`, `:2620`), `:118` (`:2106`) — all above the import insertion point, so all shift (+1 below the catch, +2 above `:1095` under the default shape; fewer with the zero-shift rewrite). Per WP03 Context (tasks/WP03-cli-diagnostics.md:71) the citing docs are **not** edited (out of owned_files); follow-up owner: the post-merge docs pass under programme #204. (The plan-delta cancel-seam wiring adds further in-file CLI edits whose citation impact is covered by PD-1's re-verification, not by this ruling. WP03 line citations are post-frontmatter-expansion — R3-A recorded :102/:103/:70 pre-expansion; the R10 owned_files carry shifts them +1.)
- **R9 — requirement_refs refinement recorded**: C-004/FR-004 were added to the WP02/WP03 requirement_refs (tasks.md:60, :95; coverage table tasks.md:215) on plan backing — traceability rows plan.md:341 (FR-004 → D-PLAN-3/IC-03) and plan.md:349 (C-001…C-005), and the shadowing risk row plan.md:366; the IC relevant-requirements lists (IC-02 plan.md:244, IC-03 plan.md:257) are left as the plan's. (All plan.md anchors are post-plan-delta; R2's original :211/:224/:306/:314/:331 were pre-delta and stale.)
- **R10 — M-01 (tasks-squad SEV1) resolved — operator Decision Moment `01MA5WNCT79TB3Q3MRNTJ201AX` (final answer: Option 1)**: cancel the pre-deferred fatal report at the `createReportFinalizer` seam — `src/cli/report/options.ts:57-76` gains a `cancel()` clearing the pending prepare, called by the CLI top catch on `PrivacyProbeInputError` before `reports.finish(exitCode)` — and `src/cli/report/options.ts` joins WP-C's owned surface. The plan-side delta (D-PLAN-3 mechanism prose, PD-1, slice table + footnote, contracts, data-model) was applied in the working tree and re-verified CLEAN (squad `delta-reverify.md`); this rework batch carries the tasks-side delta (WP03 frontmatter owned_files expansion, T011 cancel step, mechanism re-point at the WP03 Objectives bullet). Decision record: `decisions/DM-01MA5WNCT79TB3Q3MRNTJ201AX.md`.
- **R11 — Profile remap**: the tasks author's original profile name `node-norris` (WP frontmatter `agent_profile` + prose) does not exist in the 4.x charter profile list; the orchestrator remapped it to `implementer-ivan` at implement start (same pattern as the M51/M52 missions); squad-phase deviations stand as recorded.