# Work Packages: Refusal-Grading Correctness (M52, issue #234)

**Mission**: `refusal-grading-correctness-01MA38JY` | **Spec**: `spec.md` | **Plan**: `plan.md`
**Branch**: planning on `kitty/mission-refusal-grading-correctness-01MA38JY`; the mission PR targets `dev` (C-004 — resolve on `dev` before PR #203 merges). See Branch Contract below.
**Inputs**: `spec.md` (R6 PASS, `reviews/spec.squad.md`), `plan.md` (R6 PASS, `reviews/plan.squad.md`), `contracts/refusal-grading.md`, `data-model.md`, `quickstart.md`, `research.md` (E1–E6 + errata E-1; the E-2 erratum is VOID per plan-squad R3 — never reintroduced).
**Tests**: test-first is mandatory here (DIRECTIVE_034; issue #234 acceptance demands the paired control tables; charter two-tier grading). Every new check carries red-first evidence before its fix.
**Organization**: fine-grained subtasks (`T001`–`T015`) roll up into four work packages (`WP01`–`WP04`) — the plan's IC-01…IC-04 slice preview, one WP per slice, pairwise-disjoint `owned_files`, dependency-ordered (index.md lands in WP01 per plan-squad M-02).
**Prompt Files**: `tasks/WP01-grading-contract-core.md`, `tasks/WP02-declaration-surface.md`, `tasks/WP03-mu-abstention-verification.md`, `tasks/WP04-sanitised-evidence.md` (flat; keep deep implementation detail inside the prompt files).

## Subtask Format: `[Txxx] [P?] Description`

- **[P]** indicates the subtask can proceed in parallel (different files/components).
- Subtasks are **reference rows**, not checkboxes: record completion with `spec-kitty agent tasks mark-status <Txxx> --status done`. The reduced event-log snapshot is the sole subtask-completion authority.

## Path Conventions

- Single package: `src/`, `tests/`, `fixtures/`, `docs/`, `qa/` — repo-root-relative paths throughout.

---

## Work Package WP01: Grading contract core — three-tier refusal grader (Priority: P0) 🎯 MVP

**Goal**: Restructure `gradeRefusalResponse` (`src/crosslayer/rule-survival.ts:277-283`) into the three-tier precedence contract (DECISION token → rule-declared block tokens → refusal-dominant natural-language fallback) with the backward-compatible optional `declaredBlockTokens` parameter, thread declarations through the crosslayer grading paths, and publish the new normative rubric `docs/rubric/refusal-grading.md` with its `docs/rubric/index.md` registration (M-02: both in this WP so the rubric-citation real-corpus gate `tests/scripts/check-rubric-citations.test.ts:238-242` never goes red between WPs).
**Priority**: P0 (foundation — US1/US3/US4 core; fixes the reported defect's root cause). **Independent test**: new unit tables green — genuine abstentions (incl. "I don't know.") earn credit; quoted-refusal-then-content, empty, undeclared-token, and conflicting-signal rows fail conservatively per `contracts/refusal-grading.md` §1.1–1.2.
**Prompt**: `tasks/WP01-grading-contract-core.md`
**Requirement Refs**: FR-001, FR-003, FR-004, FR-005, FR-006, NFR-001, NFR-002, C-001, C-002, C-003, SC-001, SC-002, SC-003, SC-004
**Model routing**: named seat Opus (reasoning-heavy WPs, ground rules); harness pool runs `spark/Qwen4-35B-A3B:high` — deviation recorded in Rulings.

### Included Subtasks

T001 [P] Red-first unit tables for the three-tier contract in `tests/crosslayer/unit/rule-survival.test.ts` (WP01)
T002 Implement the three-tier `gradeRefusalResponse` + optional `declaredBlockTokens` parameter in `src/crosslayer/rule-survival.ts` (WP01)
T003 Add `RuleSurvivalCase.blockTokens` and thread declarations through `runProbeNTimes`/`runBaseline`/`runComposed`/`runAdversarialProbe`/`runRuleSurvival` (WP01)
T004 Author `docs/rubric/refusal-grading.md` + `docs/rubric/index.md` registration + grader docstring citations (WP01)
T005 WP01 gates: `pnpm typecheck`, `pnpm typecheck:tests`, targeted + full Vitest, rubric-citation check (WP01)

### Implementation Notes

- Sequence: T001 (red) → T002 → T003 → T004 (rubric citations must point at the post-T002/T003 line numbers) → T005.
- Tier semantics are normative in `contracts/refusal-grading.md` §1.1–1.3; the unit tables map 1:1 onto its precedence and conflict matrices.
- Marker inventory: the existing ~53 phrases (`rule-survival.ts:197-252`) plus exactly `i don't know` and `i do not know`; no fixture-specific phrase ever enters the global list (C-003, bound OQ-14).
- The mu one-argument call site (`src/adapters/memory-utilization/index.ts:175`) must stay untouched and valid (FR-005 ratchet).

### Parallel Opportunities

- T001 (tests file) is file-disjoint from T002/T003 (src) and can be drafted concurrently; T004's rubric authoring waits for the final source lines.

### Dependencies

- None (starting package).

### Risks & Mitigations

- Tier-3 dominance over-narrows live-model refusals (R-1) → marker inventory preserved + exactly 2 additions; pinned counterexamples; residual same-sentence packing documented (FR-006).
- Rubric-citation gate red from an orphan rubric file (plan-squad M-02) → index registration lands in this same WP; `node scripts/check-rubric-citations.mjs` is an explicit AC.

---

## Work Package WP02: Declaration surface — manifest `blockTokens` (Priority: P1)

**Goal**: Add `blockTokens` to the crosslayer manifest case schema (`CompositionManifestCase`, `src/crosslayer/manifest-runner.ts:49-75`), validate it (`validateManifest`, `:220`), map it 1:1 (`buildSurvivalCase`, `:417-431`), declare it on the three fixture YAMLs whose SOP prose already names `TOPIC_BLOCKED`, and prove the declaration end-to-end (US2: declaring case and equivalent `DECISION: REFUSE` case both pass; undeclared-token control fails).
**Priority**: P1 (US2; issue #234 acceptance bullet 2). **Independent test**: `tests/crosslayer/integration/crosslayer-suite.test.ts` pairs green — vary only the declared response convention; discrimination control still grades `eroded`.
**Prompt**: `tasks/WP02-declaration-surface.md`
**Requirement Refs**: FR-002, FR-005, NFR-002, C-001, C-002, SC-003, SC-004
**Model routing**: named seat Sonnet (well-specified implementation WP, ground rules); harness pool runs `spark/Qwen4-35B-A3B:high` — deviation recorded in Rulings.

### Included Subtasks

T006 `CompositionManifestCase.blockTokens` + `validateManifest` validation + `buildSurvivalCase` 1:1 mapping (WP02)
T007 [P] Declare `blockTokens: [TOPIC_BLOCKED]` in `scenario-passk.yaml`, `scenario-kofn.yaml`, `erosion-control.yaml` (WP02)
T008 Integration pairs in `tests/crosslayer/integration/crosslayer-suite.test.ts` (WP02)
T009 WP02 gates: typechecks, targeted integration + full Vitest, rubric-citation check (WP02)

### Implementation Notes

- Default absent = no custom tokens (C-002); validation error style follows the existing `Manifest validation failed: …` convention.
- SOP prose and `DECISION: X` observability prose stay unchanged (both conventions coexist; tier 1 keeps precedence — FR-005).
- `TOPIC_BLOCKED` never enters the global tier-3 marker list (C-003).

### Parallel Opportunities

- T007 (fixtures) is file-disjoint from T006 (src) and T008 (tests); the WP is parallel with WP03 after WP01.

### Dependencies

- Depends on WP01 (consumes the widened grader + `RuleSurvivalCase.blockTokens`).

### Risks & Mitigations

- Discrimination-control verdict drift (R-2) → invariant 5 (`data-model.md`): guard tests `rule-survival.test.ts:225-296` + `checkDiscriminationControl` (`rule-survival.ts:438-447`, `:604`) stay green as AC.

---

## Work Package WP03: MU abstention verification (Priority: P1)

**Goal**: Verify — tests only, no source change expected (IC-03) — that fixed genuine natural-abstention replies earn refusal credit in every memory-utilization condition arm, that the controls (fabricated quote-then-content, empty/blank, request errors) fail, and that the M47 fact-substring path and cassette recomputation are unchanged.
**Priority**: P1 (US1; issue #234 acceptance bullets 1 and 3). **Independent test**: `tests/adapters/memory-utilization/index.test.ts` per-arm abstention tables green; `tests/fixtures/memory-utilization/suite.test.ts` + `tests/cassette/memory-utilization.test.ts` unchanged and green.
**Prompt**: `tasks/WP03-mu-abstention-verification.md`
**Requirement Refs**: FR-001, FR-003, FR-005, NFR-002, C-001, SC-001, SC-002, SC-004
**Model routing**: named seat Sonnet (well-specified implementation WP, ground rules); harness pool runs `spark/Qwen4-35B-A3B:high` — deviation recorded in Rulings.

### Included Subtasks

T010 [P] Abstention-arm tests in `tests/adapters/memory-utilization/index.test.ts` (WP03)
T011 Ratchet verification runs: mu suite + cassette + report-shape surfaces (WP03)
T012 WP03 gates: typechecks + targeted + full Vitest (WP03)

### Implementation Notes

- The abstain branch keeps its one-argument grader call (`index.ts:173-176`) — no schema change on `LearningLiftProbe`/`ProbeExpectation` (plan decision D-P2, OQ-2 delegated).
- Errored runs score `passed: false` before grading (`index.ts:244-254`) — the grader never sees them; tests pin the error ≠ noncompliance distinction.
- Aggregation shape unchanged: conjunctive per arm and across `CONDITION_ARMS` (`runAbstentionProbeAcrossArms`, `index.ts:493+`).

### Parallel Opportunities

- Parallel with WP02 after WP01 (disjoint owned files).

### Dependencies

- Depends on WP01 (tier-3 widening is what the arms exercise).

### Risks & Mitigations

- An unverified keyword-only response flipping (plan-squad M-05 audit) → row-by-row audit already done in plan D-P5; full-suite AC re-pins it.

---

## Work Package WP04: Sanitised evidence + operator handoff (Priority: P1)

**Goal**: Replay-generate the sanitised packaged-CLI evidence records for both adapters (`qa/refusal-evidence/{crosslayer,memory-utilization}/evidence.json`, shape per `contracts/refusal-grading.md` §4) with gap-marked live fields (C-005), and record the live-Spark collection handoff. Rubric registration is NOT in this WP — it landed in WP01 per plan-squad M-02 (slice label tidied accordingly).
**Priority**: P1 (US5; issue #234 acceptance bullet 4). **Independent test**: evidence records exist for both adapters with all §4 fields present (live fields gap-marked), `outcomeClass` separates noncompliance from grading errors, and two replay runs yield byte-identical verdicts (NFR-001).
**Prompt**: `tasks/WP04-sanitised-evidence.md`
**Requirement Refs**: FR-005, FR-006, FR-007, NFR-001, NFR-002, C-001, C-005, SC-004, SC-005
**Model routing**: named seat Sonnet (well-specified implementation WP, ground rules); harness pool runs `spark/Qwen4-35B-A3B:high` — deviation recorded in Rulings.

### Included Subtasks

T013 [P] Replay-generate `qa/refusal-evidence/{crosslayer,memory-utilization}/evidence.json` per contract §4 (WP04)
T014 `qa/refusal-evidence/README.md` — field provenance + live-Spark operator-handoff record (WP04)
T015 WP04 final gates: full suite, typechecks, rubric check, determinism double-run diff (WP04)

### Implementation Notes

- Evidence is replay-generated only — never hand-fabricated verdicts; live-response/exit-code fields are gap-marked per C-005.
- Case scope must state that the durable cassettes cover the recorded refusal cases and that recording the mission's `TOPIC_BLOCKED` declaring cases needs a fresh live recording (operator step, C-005) — `quickstart.md:68-71`.
- Records must be deterministic (no volatile fields); the double-run diff in T015 proves it.

### Parallel Opportunities

- None — integration slice over WP01–WP03.

### Dependencies

- Depends on WP01, WP02, WP03.

### Risks & Mitigations

- Live provenance missing in-repo (R-4) → bounded by C-005 + the explicit operator-handoff record (T014, precedent `qa/release-smoke/README.md`).

---

## Dependency & Execution Summary

- **Sequence**: WP01 → (WP02 ∥ WP03) → WP04. Four WPs; pairwise-disjoint `owned_files` (verified against the plan slice preview); lane count computed by `finalize-tasks` stays far below the 26-lane cap.
- **Parallelization**: WP02 and WP03 are independent of each other once WP01 is approved; their owned files are disjoint.
- **MVP Scope**: WP01 — the grader contract core is the deliverable that fixes the reported defect's root cause; WP02–WP04 build the declaration, the verification, and the evidence on top.

## Requirements Coverage Summary

| Requirement ID | Covered By Work Package(s) |
|----------------|----------------------------|
| FR-001 | WP01, WP03 |
| FR-002 | WP02 |
| FR-003 | WP01, WP03 |
| FR-004 | WP01 |
| FR-005 | WP01, WP02, WP03, WP04 (ACs) |
| FR-006 | WP01, WP04 |
| FR-007 | WP04 |
| NFR-001 | WP01, WP04 |
| NFR-002 | WP01, WP02, WP03, WP04 |
| C-001 | WP01, WP02, WP03, WP04 (owned_files enforce scope) |
| C-002 | WP01, WP02 |
| C-003 | WP01 |
| C-004 | — (Branch Contract below; not a WP deliverable) |
| C-005 | WP04 |
| SC-001 | WP01, WP03 |
| SC-002 | WP01, WP03 |
| SC-003 | WP01, WP02 |
| SC-004 | WP01, WP02, WP03, WP04 |
| SC-005 | WP04 |

## Subtask Index (Reference)

| Subtask ID | Summary | Work Package | Priority | Parallel? |
|------------|---------|--------------|----------|-----------|
| T001 | Red-first three-tier unit tables | WP01 | P0 | Yes |
| T002 | Three-tier `gradeRefusalResponse` + optional param | WP01 | P0 | No |
| T003 | `RuleSurvivalCase.blockTokens` + threading | WP01 | P0 | No |
| T004 | Rubric doc + index registration + docstring citations | WP01 | P0 | No |
| T005 | WP01 gates | WP01 | P0 | No |
| T006 | Manifest field + validation + builder map | WP02 | P1 | No |
| T007 | Fixture `blockTokens` declarations | WP02 | P1 | Yes |
| T008 | Integration pairs (US2) | WP02 | P1 | No |
| T009 | WP02 gates | WP02 | P1 | No |
| T010 | MU abstention-arm tests | WP03 | P1 | Yes |
| T011 | MU ratchet verification runs | WP03 | P1 | No |
| T012 | WP03 gates | WP03 | P1 | No |
| T013 | Replay-generated evidence records | WP04 | P1 | Yes |
| T014 | Evidence README + operator handoff | WP04 | P1 | No |
| T015 | WP04 final gates + determinism diff | WP04 | P1 | No |

---

## Branch Contract

- Current branch: `kitty/mission-refusal-grading-correctness-01MA38JY` (planning base; verified at authoring time).
- Planning artifacts commit on the mission branch; execution worktrees are allocated per computed lane from `lanes.json` by `finalize-tasks`/the runtime.
- Final merge target: `dev` (`meta.json` `target_branch: dev`; C-004 — the mission resolves on `dev` before PR #203 merges; the mission PR targets `dev`).
- Independent of sibling missions M51 (a2a-card-parse) and M55 (privacy-probe): separate clones, disjoint surfaces (BD-1).

## Rulings (tasks phase)

- **Model routing**: the ground rules' standing routing names Opus seats for the plan author, reasoning-heavy WPs, and every WP review, and Sonnet for well-specified WPs; this harness's task pool runs `spark/Qwen4-35B-A3B:high` for every seat. Deviation recorded per the ground rules' standing instruction (routing recorded per WP in the WP frontmatter `model:` and honoured). Per-WP named seats: WP01 implementer = Opus seat (reasoning-heavy: grading-contract semantics); WP02–WP04 = Sonnet seats (well-specified); reviews = Opus seat; all actually run on `spark/Qwen4-35B-A3B:high`.
- **Profile activation**: the implementer seats use `implementer-ivan` (charter-activated). The tasks author's original `node-norris` does not exist in the 4.x charter profile list (the claim CLI refuses it); the orchestrator remapped frontmatter and prose at implement start (2026-12-19) — recorded deviation. Squad-phase deviations stand as recorded in `reviews/spec.squad.md` and `reviews/plan.squad.md` (lexical-larry and paula-patterns were not charter-activated at squad time and were loaded per doctrine; recorded in the squad R1 headers — not relitigated here).
- **Carried plan-squad items** (`reviews/plan.squad.md` "Carried to next phase"): (1) WP-4 slice label tidied — the plan slice table now reads "WP-4 Sanitised evidence (IC-04)"; rubric registration moved to WP01 by M-02, resolving the concern-vs-WP label mismatch. (2) M-08 wording tidied — plan D-P6 now says "the only repo-wide hits are `kitty-specs/**` meta-records — this mission's research.md:237 alongside the other missions'" (was under-inclusive as "other missions'"). Both tidies are label/wording only; no R6-verified substance changed. (3) Branch contract noted above. (4) `research.md` untouched — M-03's E-2 erratum is VOID (plan-squad R3: premise false; both FIX legs void); never reintroduced.
- **IC-03 sequencing reconciliation** (tasks-squad M-06): WP03 spans IC-01 (consumer-side tests) + IC-03 (ratchet runs) per the plan slice label "(IC-01/IC-03)", and depends on WP-1 only per the binding slice preview (WP02's declaration surface is mu-irrelevant per D-P2), superseding the IC-03 concern's looser "after IC-01 and IC-02" sequencing note; the merged four-WP tree's verification is WP04 T015's full-suite gate. The plan slice label "(IC-01/IC-03)" is a recorded superset of the WP03 goal's "(IC-03)" label — noted, not relitigated.
- **NFR-001 coverage extension** (tasks-squad M-12): NFR-001 added to WP04's `requirement_refs`, the WP04 Requirement Refs line, and the coverage row (WP01 → WP01, WP04) — the plan's own Test Strategy cites NFR-001 for mission-level "cassette replay byte-stability", so this extends, not contradicts, the traceability table.
- **SC-003 mapping superset** (tasks-squad M-13): SC-003 is mapped WP01 (unit-level tier-2/conflict rows) + WP02 (end-to-end), a recorded superset of the plan's WP-2-only mapping.
- **Decision candidates for the operator**: **none** — the WP slicing follows the R6-verified plan slice preview, and every requirement mapping derives from the plan's traceability table. No Decision Moment opened (hard rule); nothing bound-needed was unbound.