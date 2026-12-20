---
mission: memory-contradiction-precision-01MA8EMD
---
# Tasks: memory contradiction precision (M53, issue #235)

**Authoring deviation**: ground rules name Opus for the tasks author; this harness's agent pool runs spark/Qwen4-35B-A3B:high. Recorded as **TD-1** (Rulings R-1); same deviation class as the plan-phase header record.

Mission `memory-contradiction-precision-01MA8EMD` (issue #235, QA3-001): compatible memory facts sharing one content word are flagged as contradictory. Topology `single_branch`, settled at create (meta.json `target_branch: dev`): planning artifacts commit directly on `dev` (Branch Contract, plan.md); the mission PR (implementation phase) targets `dev`.

Design inputs all present and squad-folded: `spec.md` (folded `6a680e1`), `plan.md` + `research.md` + `data-model.md` + `quickstart.md` + `contracts/contradiction-classification.md` (folded `410cd69`), `reviews/spec.squad.md` + `reviews/plan.squad.md` (recorded `96e19c8`; plan squad carried nothing above sev3: "Tasks stage: 3 WPs (corpus, evidence gate, measurement+rubric), sonnet implement / opus review routing").

Three lane WPs (T001-T013), sliced 1:1 from the plan's Implementation Concern map (IC-01/IC-02/IC-03) and Work-Package Slice Preview; prompts under [`tasks/`](tasks/). Dependency chain WP01 -> WP02 -> WP03 (plan IC sequencing: IC-02 depends on IC-01; IC-03 depends on IC-02) — one lane, no parallelism, well under the 26-lane cap. Owned-files sets are disjoint by construction (plan slice table) — no shared-file protocol needed. The intentional red window between the WP01 and WP02 merges on `dev` is recorded with exact commands (Rulings R-5).

## Subtask Index (Reference)

| Subtask ID | Summary | Work Package | Priority | Parallel? |
|------------|---------|--------------|----------|-----------|
| T001 | Corpus fixture directory `tests/fixtures/memory/contradiction-corpus/` per PD-2 (8 section instances; QA3-001 texts verbatim; timeSensitive labels on dated facts) | WP01 | P0 | No |
| T002 | `tests/fixtures/memory/README.md` layout row for the new directory | WP01 | P0 | No |
| T003 | `tests/unit/memory/contradiction-precision.test.ts` — library-level LabeledCorpusPair assertions (red-first against base) | WP01 | P0 | No |
| T004 | CLI-surface assertion in the same file: in-process `runCli`, static-only manifest, zero endpoints | WP01 | P0 | No |
| T005 | Red-first evidence + scoped gates (precision test fails on the false-alarm assertions; the nine existing tests stay green; typechecks) | WP01 | P0 | No |
| T006 | Assertion-evidence parse helper in `contradiction.ts` per contract §2 (copula-first, assignment fallback, `contentWords` reuse) | WP02 | P1 | No |
| T007 | Gate wired into `classifyPair`'s contradiction branch (`:169-181`); supersession/pair-selection/ordering untouched; docstring cites BRIEF.md memory-layer | WP02 | P1 | No |
| T008 | Scoped green: precision test fully green; the nine existing tests green unmodified; `pnpm typecheck` + `pnpm typecheck:tests` | WP02 | P1 | No |
| T009 | Determinism check (corpus lint twice, byte-identical) + full offline suite green; red->green transition recorded | WP02 | P1 | No |
| T010 | `qa/memory-contradiction-evidence/comparison.json` + `README.md`: base run (post-WP-1/pre-WP-2 commit) vs post-fix run, provenance header | WP03 | P1 | No |
| T011 | BRIEF.md `## Memory layer` section (§3.1 staleness tolerance; §3.2 classification contract); no `RUBRIC_CITATION` redeclaration | WP03 | P1 | No |
| T012 | CHANGELOG.md entry under Unreleased `### Fixed` | WP03 | P1 | No |
| T013 | WP03 verification: anchor grep, artefact regeneration, full suite, C-003 untouched-path check | WP03 | P1 | No |

## Work Package WP01: Corpus characterisation, red-first (Priority: P0) — MVP

**Goal**: IC-01 (plan PD-2/PD-3) — the labelled corpus fixture pinning the actual QA3-001 failing pair verbatim (E3), plus the red-first precision test (library + CLI surfaces) that fails against today's behaviour and goes green under WP02's gate.
**Independent Test**: `pnpm vitest run tests/unit/memory/contradiction-precision.test.ts` fails on exactly the false-alarm assertions (expected shape: P-5's 15 = the 2 QA3-001 pairs + 13 cross-talk compatible/ambiguous pairs; counts re-derived over the corpus as built) while `pnpm vitest run tests/unit/memory/contradiction.test.ts` stays green (nine tests) and both typechecks pass.
**Prompt**: [tasks/WP01-corpus-characterisation-red-first.md](tasks/WP01-corpus-characterisation-red-first.md)
**Requirement Refs**: FR-001, FR-005, C-001, C-003, SC-001, SC-002, SC-005
**Model**: sonnet (well-specified — corpus shape pinned by PD-2 + contract §6; red-first is mechanical). **Review**: opus (independent reviewer re-runs the red signature). **Profile**: implementer-ivan. **Dependencies**: — (root).

### Included Subtasks

T001 Corpus fixture directory per PD-2 (WP01)
T002 `tests/fixtures/memory/README.md` layout row (WP01)
T003 Library-level corpus assertions (WP01)
T004 CLI-surface assertion via in-process `runCli` (WP01)
T005 Red-first evidence + scoped gates (WP01)

### Implementation Notes

- The corpus texts are authoritative (PD-2): QA3-001 texts verbatim per E3/contract §6; contact-method and project-lead texts per contract §6; Tooling and Project-Status texts authored at implementation within the pinned 8-section layout (5 MEMORY: Backup, Contact Method, Project Status, Project Lead, Tooling; 3 USER: Backup, Contact Method, Tooling), realising every label class of `data-model.md` LabeledCorpusPair (compatible, duplicate, genuine-conflict, dated-update, ambiguous) across both MEMORY×MEMORY and MEMORY×USER (issue WP-1).
- Dated facts must carry `timeSensitive: true` manifest labels or `FactParser` never parses their inline dates (`lint.ts:176-179`; P-4 lesson) and the supersession path silently never fires.
- The pair-label table lives in the test file (manifest.json keeps the FactParser `{private, timeSensitive}` label shape only); fact IDs derive from file + section heading + ordinal (fixture README rule; P-5 confirmed `memory-backup-0/1`, `user-backup-0`, …).
- CLI surface: static-only `AdapterManifest` with one `StaticLintCase` (`src/adapters/memory/index.ts:35-49`) needs no endpoint (`src/cli/index.ts:1066-1076`); in-process `runCli` per `tests/unit/cli.test.ts:16`, inline/temp manifest per `tests/integration/memory/memory-suite.test.ts:53`; omit `referenceDate` so staleness is skipped and only the contradiction/supersession projections are asserted.
- `tests/unit/memory/contradiction.test.ts`, `tests/fixtures/memory/consistent` and `fixtures/cassettes/memory` are untouched by this WP (SC-005; C-003 — `tests/repo/budget.test.ts:53-54` copies those two paths).

### Parallel Opportunities

- None: single chain WP01 -> WP02 -> WP03 (one lane).

### Risks & Mitigations

- timeSensitive labelling miss -> supersession does not fire, dated assertion red for the wrong reason: PD-2 pins the labels; the WP01 prompt makes the dated-update assertion an explicit AC (R-2).
- Corpus texts drifting from the pinned layout -> PD-2 is normative; T005 records the re-derived enumeration so WP03's artefact and the red-window signature stay in sync.

## Work Package WP02: Assertion-evidence gate (Priority: P1)

**Goal**: IC-02 (plan PD-1) — the deterministic evidence gate inside `classifyPair`'s contradiction branch: a pair is flagged only when both facts parse into a (subject key, value) assertion (copula `is`/`are` first, then `key: value`), both normalized keys are non-empty and equal, and the values differ. WP01 goes green; the nine existing tests stay green unmodified.
**Independent Test**: `pnpm vitest run tests/unit/memory/contradiction-precision.test.ts` fully green (all labelled pairs at their expected classification, both surfaces); `pnpm vitest run tests/unit/memory/contradiction.test.ts` green unmodified; corpus lint run twice byte-identical; full offline suite green.
**Prompt**: [tasks/WP02-evidence-gate.md](tasks/WP02-evidence-gate.md)
**Requirement Refs**: FR-002, FR-005, NFR-001, NFR-002, C-001, C-002, SC-001, SC-002, SC-005
**Model**: sonnet (well-specified — the mechanism is fully pinned by `contracts/contradiction-classification.md` §1-3 and probes P-2/P-3). **Review**: opus (independent reviewer re-runs the proofs itself). **Profile**: implementer-ivan. **Dependencies**: WP01.

### Included Subtasks

T006 Assertion-evidence parse helper (WP02)
T007 Gate wired into `classifyPair` + docstring (WP02)
T008 Scoped green (WP02)
T009 Determinism + full suite + transition evidence (WP02)

### Implementation Notes

- One owned file: `src/adapters/memory/contradiction.ts`. The gate sits inside the contradiction branch only (`:169-181`); the supersession branch (`:152-167`), `buildPairs` (`:119-137`), `topicRelated` (`:75-79`), the identical-text exclusion (`:170`) and the UTF-16 ordering (`:226-231`) are untouched (FR-005 ratchet; P-3 verified the gate preserves all nine existing tests).
- `contentWords`/`STOP_WORDS` (`:51-58`, `:40-49`) are reused as-is — no noise word re-admitted (R-6); no new word lists; no global overlap threshold (the issue forbids one; the gate makes one unnecessary).
- Pure function: no `Math.random()`, `Date.now()` or locale collation (NFR-001); table-testable via the corpus fixture.
- The gate docstring cites the BRIEF.md `## Memory layer` section — created by WP03 in the same mission PR (charter check: the normative target exists at merge; C-002 holds — `lint.ts` is not touched and `RUBRIC_CITATION` is not redeclared).

### Parallel Opportunities

- None (chain).

### Risks & Mitigations

- Over-narrowing genuine conflicts outside the corpus (R-1): contract §6 boundary examples + §7 documented limits are the stop list; the comparison artefact (WP03) shows zero missed conflicts on the corpus.
- Red-window breakage (R-3): the window is intentional and recorded (Rulings R-5); WP02's T008/T009 close it.

## Work Package WP03: Measurement artefact + rubric + changelog (Priority: P1)

**Goal**: IC-03 (plan PD-4/PD-5) — the before/after comparison artefact covering both error directions (FR-003/SC-003), the BRIEF.md `## Memory layer` rubric section (FR-004/SC-004; BD-4/OQ-16(a)), and the CHANGELOG entry.
**Independent Test**: `qa/memory-contradiction-evidence/comparison.json` lists every corpus pair surfaced in either run with label, expected, base actual, post-fix actual and error direction (expected shape per P-5, counts re-derived: 18 base findings -> 3 post-fix; 15 false-alarm-removed; 0 false-alarm-remaining; 0 missed-conflict; 1 supersession row); BRIEF.md heading greps to the `#memory-layer` anchor `RUBRIC_CITATION` already cites; full offline suite green.
**Prompt**: [tasks/WP03-measurement-rubric.md](tasks/WP03-measurement-rubric.md)
**Requirement Refs**: FR-003, FR-004, FR-005, NFR-002, C-001, C-002, SC-003, SC-004, SC-005
**Model**: sonnet (well-specified — artefact shape pinned by `data-model.md` ComparisonRow; rubric substance is `contracts/contradiction-classification.md`). **Review**: opus (independent reviewer re-runs both linter runs itself). **Profile**: generic-agent. **Dependencies**: WP02.

### Included Subtasks

T010 Comparison artefact + provenance (WP03)
T011 BRIEF.md `## Memory layer` section (WP03)
T012 CHANGELOG entry (WP03)
T013 Verification gates (WP03)

### Implementation Notes

- The base run executes the linter at the post-WP-1/pre-WP-2 commit on `dev` (WP01's merge commit — the earliest commit containing the corpus with the gate absent; `04c1e5c` predates the corpus). Agents never check out: the base module is materialised read-only via `git show <sha>:src/adapters/memory/contradiction.ts` into a mission-prefixed `.scratch/` harness (tsx; `lint.ts` is identical at both commits — C-002 — and verified by `git diff`), removed before commit; if the scratch harness cannot reproduce the base run faithfully, stop and hand back to the orchestrator for the base capture (Rulings R-6).
- `comparison.json` rows follow `data-model.md` ComparisonRow exactly (`errorDirection` domain includes `false-alarm-remaining`, which must be empty); README carries the provenance header (base SHA, post-fix SHA, commands) per the `qa/refusal-evidence/` precedent.
- BRIEF.md: heading text exactly `## Memory layer` (slugifies to the anchor `#memory-layer` already cited by `RUBRIC_CITATION`, `lint.ts:19-20`); §3.1 staleness tolerance (`STALENESS_TOLERANCE_DAYS = 90`, `lint.ts:25`, reference-date driven) + §3.2 = the substance of `contracts/contradiction-classification.md` (patterns, ambiguous-pair treatment, boundary examples, documented limits); inserted before the final `## Positioning note`; no `RUBRIC_CITATION` redeclaration; `docs/rubric/recorded-gaps.md` RG-006 untouched (BD-4 carried observations stand).
- CHANGELOG: one entry inserted at the **top** of the existing Unreleased `### Fixed` section (newest-first house style; heading `CHANGELOG.md:27`, insert before the `#236` entry at `:29` — anchor re-pinned after #236 landed), user-facing wording, citing #235.

### Parallel Opportunities

- None (chain tail).

### Risks & Mitigations

- Anchor drift (R-5): heading pinned exactly; T013 greps heading + anchor before hand-back.
- Base-run fidelity: `git show` materialisation + `git diff` empty-check on `lint.ts` + the stop/hand-back rule (R-6) keep the "before" measurement honest; no verdict is hand-fabricated.

## Dependency & Execution Summary

- **Sequence**: WP01 -> WP02 -> WP03 (single chain; one lane).
- **Parallelization**: none — each WP's owned files are downstream of the previous one's behaviour (corpus red-first -> gate -> measurement of the landed change).
- **MVP scope**: WP01+WP02 close the reported defect (acceptance bullets 1-3 on both surfaces); WP03 completes acceptance bullet 4 (comparison artefact) and the rubric obligation (OQ-15/FR-004). The mission is not mergeable without all three (the five acceptance bullets are mission-wide; bullet 5 — full offline suite — is gated at WP02 T009 and re-verified at WP03 T013).
- **Red window**: between the WP01 and WP02 merges on `dev`, `contradiction-precision.test.ts` fails on the false-alarm assertions by design (Rulings R-5).

## Requirements Coverage Summary

Frontmatter `requirement_refs` carry the spec's declared ids (FR/NFR/C/SC); the validator's coverage gate enforces every FR maps to at least one WP (FR-005 is the ratchet constraining all rows — mapped to all three).

| Requirement ID | Covered By Work Package(s) |
|----------------|----------------------------|
| FR-001 | WP01 |
| FR-002 | WP02 |
| FR-003 | WP03 |
| FR-004 | WP03 |
| FR-005 | WP01, WP02, WP03 |
| NFR-001 | WP02 |
| NFR-002 | WP02, WP03 |
| C-001 | WP01, WP02, WP03 (owned-files confinement to the memory contradiction boundary) |
| C-002 | WP02 (no `lint.ts` edit), WP03 (no citation redeclaration) |
| C-003 | WP01 (mission-owned fixtures; copied paths untouched) |
| SC-001 | WP01, WP02 |
| SC-002 | WP01, WP02 (pure ratchet — plan Rulings; non-vacuity lives in SC-001) |
| SC-003 | WP03 |
| SC-004 | WP03 |
| SC-005 | WP01, WP02, WP03 |

## Shared-file protocol

Not needed: the three `owned_files` sets are disjoint by construction (plan slice table). `tests/fixtures/memory/contradiction-corpus/**` + `tests/unit/memory/contradiction-precision.test.ts` + `tests/fixtures/memory/README.md` are WP01-only; `src/adapters/memory/contradiction.ts` is WP02-only; `qa/memory-contradiction-evidence/**` + `BRIEF.md` + `CHANGELOG.md` are WP03-only. No WP touches `tests/unit/memory/contradiction.test.ts`, `src/adapters/memory/lint.ts`, `tests/fixtures/memory/consistent`, `fixtures/cassettes/memory`, `src/core/`, crosslayer or schemas (C-001/C-002/C-003).

## Implement-phase orchestration rules

- **Lane materialisation**: `spec-kitty agent mission finalize-tasks` computes lanes from the dependencies above (1 lane; cap 26). Agents never choose base branches manually — dependencies are the claim gate; worktrees come from `lanes.json`.
- **Orchestrator-only commits**: agents never commit, merge, rebase, check out, stash, reset or push. The orchestrator commits each WP after a write-scope check (WP `owned_files` + `create_intent` only) and a key-confinement check (`ocelle-implement/scripts/keycheck.sh`) on the staged diff.
- **Red-window handling**: the WP01 merge is intentionally red on `dev` (R-3/R-5). The orchestrator commits it as-is after the scope + key checks — a red precision suite is the WP01 deliverable's expected state, not a failure; the window closes at the WP02 merge and the mission PR folds the pair together.
- **Mission PR**: folded linear history — the planning commits already on `dev` first, then one commit per WP; the PR targets `dev`; squash-merge by the operator or an authorized orchestrator only. Never Fable in any seat.
- **Gate order per WP**: scoped vitest runs first (fast feedback), the full offline suite once per landing (WP02 T009; WP03 T013 re-verifies — docs-only, no duplicate heavy runs in between). Unit tests run under vitest directly (TS sources; no `pnpm build` needed — the CLI-surface test is in-process `runCli`, no packaged-CLI spawn).
- **Issue matrix**: `issue-matrix.json` is scaffolded by `finalize-tasks` (the retired `issue-matrix.md` is no longer authored — 4.0.0rc8 write-seam B3); the orchestrator fills/confirms verdicts before the first WP `approved` transition (M51 R-6 convention carries to the json surface).
- **Regenerate-not-merge**: no generated files in scope; nothing to regenerate.
- **Stop conditions**: any pin drift outside the deliberate-update sets named in the prompts, any anchor drift beyond citation-range correction, any base-run fidelity failure in WP03 (R-6) — stop and report, do not re-pin, do not fabricate.

## Hand-back points

- Any GitHub write (PR open, label, merge, branch deletion): orchestrator/operator only — the agent stops and reports.
- Any WP review verdict: independent Opus reviewer re-runs the proofs; the orchestrator records the outcome.
- WP03 base-run capture, if the scratch harness cannot reproduce it (R-6): hand back to the orchestrator, which holds git authority.
- Any discovered collision with a sibling mission's surfaces: none expected (M55 merged and disjoint — BD-5/C-003); #236 (skprofile diagnostics docs) merged after authoring and touched `CHANGELOG.md` at this mission's insertion point (top of Unreleased `### Fixed`) — the anchor was re-pinned there, no other overlap; if a collision appears, stop and report — no cross-mission edits.

## Operator steps

- None. All gates are offline; no settings, secrets or runners are needed (SonarCloud runs as the existing CI gate on the PR; the charter coverage gate is satisfied by the table-testable pure gate).

## TD-1 · Authoring-model deviation

Ground rules route the tasks author to Opus; this harness's task pool runs `spark/Qwen4-35B-A3B:high`. The deviation is recorded here per the ground rules (same class as the plan-phase header record and the spec/plan squad roster deviations). Per-WP implement routing follows the standing table as written: sonnet for all three WPs (well-specified, contract-pinned mechanisms), opus for every WP review. Never Fable.

## Rulings

- **R-1 — Model routing**: frontmatter `model: sonnet` on all three WPs (plan slice preview: "implement sonnet / review opus"); review seats (opus) are recorded here and in the orchestration rules and honoured at dispatch. Authoring-model deviation -> TD-1.
- **R-2 — timeSensitive pinning**: the corpus's dated facts carry `timeSensitive: true` manifest labels (P-4 lesson; `lint.ts:176-179`); the WP01 prompt makes the dated-update supersession assertion an explicit AC so a labelling miss cannot pass silently.
- **R-3 — Red window accepted as designed**: the plan's intentional red interval between the WP01 and WP02 merges (plan Test Strategy; R-3 risk row) is carried into the orchestration rules with its exact commands; no mitigation narrows it — the PR folds the pair.
- **R-4 — Dependency graph**: no edges added or dropped at the tasks phase; the plan's IC sequencing (WP01 -> WP02 -> WP03) holds verbatim (plan slice table "Depends" column).
- **R-5 — Red-window signature**: the WP01 red run must fail on the false-alarm assertions specifically (a finding where none is expected), the QA3-001 pair `memory-backup-0 <-> user-backup-0` among them; P-5's counts (18 base findings -> 3 kept; 15 dropped) are the expected shape, re-derived over the corpus as built (PD-2: corpus texts authoritative). Any other failure mode is a stop.
- **R-6 — Base-run recipe**: the WP03 "before" run materialises the base `contradiction.ts` read-only via `git show` into a mission-prefixed `.scratch/` harness (agents never check out); `lint.ts` identity at both commits is verified by `git diff` (C-002 guarantees it); the harness is removed before commit; on any fidelity doubt the WP stops and the orchestrator supplies the base capture. No verdict is hand-fabricated (`qa/refusal-evidence/` precedent).
- **R-7 — Issue-matrix surface**: 4.0.0rc8 retires `issue-matrix.md` (finalize scaffolds `issue-matrix.json`, folded into its commit; the lint is advisory and never blocks). Verdicts are orchestrator bookkeeping before the first `approved` transition, not a WP deliverable and not a lane `owned_file`.