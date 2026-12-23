---
mission: a2a-card-parse-validation-01MA38JW
---
# Tasks: A2A card parse validation (M51, issue #233)

**Authoring deviation**: ground rules name Opus for the tasks author; this harness's agent pool runs spark/Qwen4-35B-A3B:high. Recorded per ground rules — same deviation class as the spec/plan phase records (`reviews/spec.squad.md`, `reviews/plan.squad.md`); see Rulings R-1.

Mission `a2a-card-parse-validation-01MA38JW` (issue #233, QA3-003): reject unreadable Agent Cards before static lint can pass them. Branch `kitty/mission-a2a-card-parse-validation-01MA38JW` (planning base = the same mission branch); merge target `dev` (meta.json `target_branch`), reached by pull request; this mission's PR is independent of M52/M55 (BD-1) and must resolve on `dev` before release programme #204 merges PR #203 (dev→main).

Plan R6 PASS (`reviews/plan.squad.md`); all carried squad items honoured (Rulings R-5/R-6/R-8). Five lane WPs (T001–T021), sliced 1:1 from the plan's Implementation Concern map (IC-01…IC-05); prompts under [`tasks/`](tasks/). Dependency graph: WP01 → WP02 → WP03 → {WP04 ∥ WP05} (full edge set: WP02 ← WP01; WP03 ← WP01+WP02; WP05 ← WP01–WP03; WP04 ← WP01–WP03). Owned-files sets are disjoint by construction (plan IC map) — no shared-file protocol needed; 5 lanes ≤ the 26-lane cap.

## Subtask Index (Reference)

| Subtask ID | Summary | Work Package | Priority | Parallel? |
|------------|---------|--------------|----------|-----------|
| T001 | Red: failing `parseAgentCardResult` unit tests (three reason classes + parsed + `{}` parsed + never-throws) | WP01 | P0 | No |
| T002 | Implement `AgentCardParseResult` types + `parseAgentCardResult` in `card.ts` | WP01 | P0 | No |
| T003 | Re-express `parseAgentCard` as byte-identical delegation (C-003) | WP01 | P0 | No |
| T004 | Export `formatInvalidCardDiagnostic` (deterministic, rubric-citing) | WP01 | P0 | No |
| T005 | `card.test.ts` pin maintenance + diagnostic-builder unit tests | WP01 | P0 | No |
| T006 | Scoped green: `card.test.ts` + `pnpm typecheck`; red-first evidence recorded | WP01 | P0 | No |
| T007 | Red: `invalid-card.test.ts` — invalid content → `erroredResult`; control passthrough; signed pre-empt | WP02 | P1 | No (post-fix: WP03/WP05 depend on WP02 — R-8) |
| T008 | `gradeStaticLintCase` parse site consumes the parse result (one site) | WP02 | P1 | No |
| T009 | FR-003 ratchet assertions; existing pins untouched-green | WP02 | P1 | No |
| T010 | Scoped green: `invalid-card` + `manifest` + `control-errored` + typecheck | WP02 | P1 | No |
| T011 | Red: `cli-surfaces.test.ts` — single-file guard + human formatter pins | WP03 | P1 | No (post-fix: WP03 depends on WP02 — R-8) |
| T012 | Single-file invalid-input guard (`cli/index.ts:546-554` site) | WP03 | P1 | No |
| T013 | `formatA2aSummaryHuman` FAIL-line extension (byte-identical elsewhere) | WP03 | P1 | No |
| T014 | Scoped green: `cli-surfaces` + `manifest` pins + typecheck | WP03 | P1 | No |
| T015 | New card fixtures: empty, truncated, null, array, scalar | WP04 | P1 | No |
| T016 | New manifests: `manifest.invalid-card.json`, `manifest.mixed-invalid.json` | WP04 | P1 | No |
| T017 | `aggregation-invalid-card.test.ts` — packaged-CLI standalone + mixed, zero endpoints | WP04 | P1 | No |
| T018 | Quickstart reproduction (steps 4–6; step 3 is the fixtures themselves, covered by T015/T016) + mission-gate dry run | WP04 | P1 | No |
| T019 | Author `docs/rubric/a2a-card-input.md` (PD-8; RG-006 NOT closed) | WP05 | P2 | Yes (with WP04 post-fix) |
| T020 | Index row in `docs/rubric/index.md` (sanctioned mechanism) | WP05 | P2 | No |
| T021 | `check-rubric-citations.mjs` clean; guide review only | WP05 | P2 | No |

## Work Package WP01: Boundary parse result (Priority: P0) 🎯 MVP

**Goal**: IC-01 — the explicit parse verdict at the adapter boundary (PD-1, PD-3; OQ-13 bound): exported `parseAgentCardResult` + three reason classes + diagnostic builder in `src/adapters/a2a/card.ts`; `parseAgentCard` behaviour byte-identical (C-003).
**Independent Test**: `npx vitest run tests/a2a/card.test.ts` green with the new `parseAgentCardResult`/`formatInvalidCardDiagnostic` pins; existing non-throwing pins green untouched in behaviour.
**Prompt**: [tasks/WP01-boundary-parse-result.md](tasks/WP01-boundary-parse-result.md)
**Requirement Refs**: FR-001, FR-002
**Model**: opus (ground-rules routing: re-pin + byte-identical-delegation contract). **Profile**: implementer-ivan. **Dependencies**: — (root).

### Included Subtasks

T001 Red: failing `parseAgentCardResult` unit tests (WP01)
T002 Implement `AgentCardParseResult` types + `parseAgentCardResult` (WP01)
T003 Re-express `parseAgentCard` as byte-identical delegation (WP01)
T004 Export `formatInvalidCardDiagnostic` (WP01)
T005 Pin maintenance + diagnostic-builder tests (WP01)
T006 Scoped green + red-first evidence (WP01)

### Implementation Notes

- Contract block in `contracts/a2a-card-parse.md` is normative for the type shapes and rules 1–4; `data-model.md` §AgentCardParseResult is the entity record.
- TDD per DIRECTIVE_034: red first (T001), then implementation (T002–T004), then pin maintenance (T005), scoped green (T006).
- `raw: unknown` semantics: the parsed top-level value; `null` for `empty-file`/`malformed-json` — synced across contracts:16/:27, plan.md:82, data-model.md:18 (carried item 1; no surface was touched by the tasks phase — see R-5(1); the plan phase authored these surfaces via its M-01 fix, synced across all four pre-commit per reviews/plan.squad.md R4–R6, and the plan squad's R5 gated data-model.md:31 mirror edit is recorded in R-5(4)).

### Parallel Opportunities

- None inside the WP (one file pair, sequential TDD). Only WP02 branches after this WP lands (post-fix chain: WP03/WP05 depend on WP02 — R-8).

### Risks & Mitigations

- Byte-identical delegation drift (C-003): the existing `emptyCard`-shape pins at `card.test.ts:74-94,126-145` are the guard — any pin failure means the delegation is not byte-identical → stop, do not re-pin.
- JWS `card.raw` path (`signature.ts:120-137`): `raw` semantics preserved via the delegation's `emptyCard(discoveredFrom, result.raw)`; the object-only guard (`:124-126`) in `buildSigningInput` is the sole `AgentCard.raw` consumer (M-01 plan-squad re-verification; range corrected per the tasks-squad R3-A verification).

## Work Package WP02: Suite grader input-error (Priority: P1)

**Goal**: IC-02 — `gradeStaticLintCase` consumes the parse result and returns `erroredResult` before any lint step on `invalid-input` (PD-2 suite half, PD-4 pre-empt); the well-formed path is untouched (FR-003 ratchet).
**Independent Test**: `npx vitest run tests/a2a/invalid-card.test.ts` — empty/truncated/null/array/scalar content yields `passed:false, skipped:false, errored:true, detail.error` naming class + path + rubric; a `control:true` invalid case is never inverted; a signed invalid case yields the input-error, not a signature finding.
**Prompt**: [tasks/WP02-suite-grader-input-error.md](tasks/WP02-suite-grader-input-error.md)
**Requirement Refs**: FR-001, FR-003
**Model**: sonnet (well-specified one-site change). **Profile**: implementer-ivan. **Dependencies**: WP01.

### Included Subtasks

T007 Red: `invalid-card.test.ts` invalid-content → `erroredResult` + control passthrough + signed pre-empt (WP02)
T008 Parse-site change in `gradeStaticLintCase` (WP02)
T009 FR-003 ratchet assertions; untouched-pin verification (WP02)
T010 Scoped green (WP02)

### Implementation Notes

- One changed site: the parse call at `src/adapters/a2a/index.ts:126`; `erroredResult` (`index.ts:381-391`), `applyControlInversion` passthrough (`index.ts:346-361`), `failed` tally (`index.ts:630`) and projection (`src/cli/report/static.ts:608-629`) are existing machinery — no edits there.
- The file-read-failure guard (`index.ts:117-122`) is the pre-existing sibling failure class — preserved unchanged.
- Test-file pattern: `tests/a2a/control-errored.test.ts` `runCase` helper (mkdtemp + inline manifest + `runManifest`) — invalid content is written to the temp dir, so WP02 does not depend on WP04's fixtures.

### Parallel Opportunities

- Only WP02 branches once WP01 lands; WP03/WP05 depend on WP02 post-fix (R-8).

### Risks & Mitigations

- Control asymmetry (OQ-3): the `erroredResult` bucket is intrinsically never-inverted — a finding-based alternative would need a guard (research.md:116-122); the plan chose the bucket, do not relitigate.
- Untouched-pin set: `tests/a2a/manifest.test.ts:78-86,111-121,133-146` and `tests/a2a/control-errored.test.ts:113-118` must stay green with no edits — drift there is a stop.

## Work Package WP03: CLI surfaces — single-file guard + human formatter (Priority: P1)

**Goal**: IC-03 — explicit invalid-input guard on the single-file check (`src/cli/index.ts:546-554`; exit 1 on unparseable card, US-1 scenario 3) and the human-summary FAIL-line extension (PD-7, NFR-001).
**Independent Test**: `npx vitest run tests/a2a/cli-surfaces.test.ts` — unparseable single file exits 1 with a diagnostic line and no lint report; valid card unchanged; FAIL lines with `detail.error` carry the ` — <error>` suffix; zero-control summary line byte-identical.
**Prompt**: [tasks/WP03-cli-surfaces-guard-formatter.md](tasks/WP03-cli-surfaces-guard-formatter.md)
**Requirement Refs**: FR-001, FR-004
**Model**: sonnet (well-specified, two prescriptive sites). **Profile**: implementer-ivan. **Dependencies**: WP01, WP02.

### Included Subtasks

T011 Red: `cli-surfaces.test.ts` guard + formatter pins (WP03)
T012 Single-file invalid-input guard (WP03)
T013 `formatA2aSummaryHuman` FAIL-branch extension (WP03)
T014 Scoped green (WP03)

### Implementation Notes

- Single-file site today: `parseAgentCard(raw, abs)` at `cli/index.ts:549` → `a2aLintCard` → serialized report → `report.ok ? 0 : 1` (exits 0 on unparseable input today — E4). The guard switches the site to `parseAgentCardResult`; on `invalid-input`: `io.outLine(formatInvalidCardDiagnostic(...))`, no lint report, no report projection, `return 1`.
- Formatter: `formatA2aSummaryHuman` (`cli/index.ts:1993-2017`) — FAIL branch appends `detail.error` when it is a string; the pre-existing file-read-failure class gains the same suffix (its `detail.error` already exists, `index.ts:121`); no pin asserts that line (`manifest.test.ts:665,699` are structured `toContain` pins); `--json` shape unchanged.

### Parallel Opportunities

- None: WP03 depends on WP01+WP02 post-fix (R-8); the parallel tail is WP04 ∥ WP05.

### Risks & Mitigations

- Byte-identity contract: all non-FAIL lines and the zero-control summary line (`cli/index.ts:1996-2005`) stay byte-identical — pin them in T011 before the edit.
- Same string as the suite path is structural: both paths consume `formatInvalidCardDiagnostic` from `card.ts` (contract rule 4) — no duplicate wording.

## Work Package WP04: Offline aggregation regression (Priority: P1)

**Goal**: IC-04 — new offline fixtures + packaged-CLI aggregation regression: standalone and mixed manifests, zero endpoint calls, existing pins untouched (PD-6; SC-001/003/005; C-001).
**Independent Test**: `node dist/cli/index.js a2a run tests/fixtures/a2a/manifest.invalid-card.json` exits 1 with every invalid case failed (never passed/skipped); the mixed manifest fails the invalid case while the valid sibling keeps its verdict; human output, `--json` and exit status agree.
**Prompt**: [tasks/WP04-offline-aggregation-regression.md](tasks/WP04-offline-aggregation-regression.md)
**Requirement Refs**: FR-002, FR-003, FR-004
**Model**: sonnet (mechanical fixtures + tests). **Profile**: implementer-ivan. **Dependencies**: WP01, WP02, WP03.

### Included Subtasks

T015 New card fixtures: empty, truncated, null, array, scalar (WP04)
T016 New manifests: standalone + mixed (WP04)
T017 `aggregation-invalid-card.test.ts` packaged-CLI agreement (WP04)
T018 Quickstart reproduction + mission-gate dry run (WP04)

### Implementation Notes

- Existing `tests/fixtures/a2a/manifest.json` and `manifest.controls.json` are NOT modified (their pins stay green untouched — PD-6); `cards/valid.json` is reused by the mixed manifest, never edited.
- Case shape follows `manifest.json` (`id`/`description`/`cardSource`/`gradingClass: "static-lint"`); invalid cases carry no `expectation` field — the errored path returns before expectation checking (verify at the parse site while implementing).
- Packaged-CLI spawn: an explicitly new pattern — no in-repo test spawns `node dist/cli/index.js` (the `release-guard` test mentions it only inside a package.json fixture); requires `pnpm build` first (real precedents: script-spawn `tests/scripts/check-rubric-citations.test.ts:28-30`; in-process `runCli` `tests/a2a/behavioral-cli.test.ts:31,108`); `MUSTER_A2A_ENDPOINT`/`MUSTER_A2A_TOKEN` deleted per test (pattern: `manifest.test.ts` `afterEach`); zero endpoint calls asserted (quickstart step 8).
- Mission gate runs here (last code WP): `pnpm build`, `pnpm typecheck`, `pnpm typecheck:tests`, `pnpm test`, `node scripts/check-rubric-citations.mjs`, quickstart manual checks (plan cross-cutting acceptance).

### Parallel Opportunities

- T015/T016 fixture files are disjoint from each other and from every other WP; the WP itself lands last in the lane order (needs WP01–WP03 behaviour).

### Risks & Mitigations

- Adding a failing case to an existing manifest would break the `failed:0` pin — new manifests only (PD-6; spec OQ-7).
- Offline guarantee: no case may declare a live grading class or endpoint; the static path reads no endpoint configuration.

## Work Package WP05: Published a2a card-input rubric (Priority: P2)

**Goal**: IC-05 — new published rubric `docs/rubric/a2a-card-input.md` + index row (PD-8, FR-005, M-07 option (a), DM `01MA4K8XSAYR6RP7K87H2S7AWG`); `scripts/check-rubric-citations.mjs` clean. Docs-only, independent lane; kept out of the grading-scope WPs per carried item 2 / C-001.
**Independent Test**: `node scripts/check-rubric-citations.mjs` passes with the new row; the rubric documents the readable-card definition, the three failure classes, the diagnostic + surfaces, and the exit-code mapping.
**Prompt**: [tasks/WP05-a2a-card-input-rubric.md](tasks/WP05-a2a-card-input-rubric.md)
**Requirement Refs**: FR-005
**Model**: sonnet (docs). **Profile**: generic-agent. **Dependencies**: WP01, WP02, WP03 (diagnostic wording final once `formatInvalidCardDiagnostic` lands; every `file:line` citation re-derived from the post-WP03 lane base — R-8).

### Included Subtasks

T019 Author `docs/rubric/a2a-card-input.md` (WP05)
T020 Index row in `docs/rubric/index.md` (WP05)
T021 Citation-checker clean + guide review (WP05)

### Implementation Notes

- **Do NOT assume RG-006 closure**: RG-006 (`docs/rubric/recorded-gaps.md:74-82`) lists tools/memory/heartbeat/crosslayer — a2a is not among them; this is a new gap closure, docs-only, `recorded-gaps.md` not edited (PD-8).
- Index row: main (non-vendor) table, alphabetical position (`a2a-card-input` sorts before `crosslayer-contradiction-gate`); `citation-count` 0 / `drift-check-status` "populated by script" per the index's own convention; canonical `` `symbol` (`file:line[-line]`) `` citation grammar.

### Parallel Opportunities

- WP05 is parallel with WP04 in the tail (both depend on WP01–WP03; docs-only lane, disjoint owned_files).

### Risks & Mitigations

- Wording drift from the landed diagnostic: T019 must quote the actual `formatInvalidCardDiagnostic` output (WP01 landed), not a paraphrase.
- Checker grammar: non-canonical citations are invisible to `check-rubric-citations.mjs` (index "Known blind spot") — use the canonical grammar so the new citations are actually checked.

## Dependency & Execution Summary

- **Sequence**: WP01 → WP02 → WP03 → (WP04 ∥ WP05).
- **Parallelization**: only the WP04 ∥ WP05 tail runs in parallel (disjoint owned_files — fixtures/tests vs docs-only rubric); WP04 integrates all three surfaces.
- **MVP scope**: WP01 + WP02 close the reported suite-path hole (QA3-003); adding WP03 covers the single-file surface (US-1 scenario 3). WP04/WP05 complete acceptance criteria 3–5 and FR-005 — the mission is not mergeable without them (acceptance (1)–(5) are mission-wide).

## Requirements Coverage Summary

Frontmatter `requirement_refs` carry FR ids only (Ruling R-4, M49 precedent); NFR/C/SC ids follow the plan's IC↔requirement mapping (plan.md:95-109) and are summarised here; WP bodies cite a subset.

| Requirement ID | Covered By Work Package(s) |
|----------------|----------------------------|
| FR-001 | WP01, WP02, WP03 |
| FR-002 | WP01, WP04 |
| FR-003 | WP02, WP04 |
| FR-004 | WP03, WP04 |
| FR-005 | WP05 |
| NFR-001 | WP01 (message), WP02 (structured), WP03 (human) |
| NFR-002 | WP04 (offline fixtures) |
| C-001 | WP04 |
| C-002 | WP01, WP02 (scope boundary: untouched transport/signature/control surfaces) |
| C-003 | WP01 (parser pins) |
| SC-001 | WP02, WP04 |
| SC-002 | all WPs (full offline suite green) |
| SC-003 | WP03, WP04 |
| SC-004 | WP02, WP04 (existing well-formed pins untouched) |
| SC-005 | WP04 |

## Shared-file protocol

Not needed: the five `owned_files` sets are disjoint by construction (plan IC map). `src/adapters/a2a/index.ts` is WP02-only; `src/cli/index.ts` is WP03-only; `docs/rubric/index.md` is WP05-only; `tests/fixtures/a2a/cards/` new files are WP04-only (existing fixture files belong to no WP and are untouched).

## Implement-phase orchestration rules

- **Lane materialisation**: `spec-kitty agent mission finalize-tasks` computes lanes from the dependencies above (≤ 26-lane cap; this mission uses 5). Agents never choose base branches manually — dependencies are the claim gate.
- **Orchestrator-only commits** (R-3): agents never commit, merge, rebase, check out, stash, reset or push. The orchestrator commits each WP after a write-scope check (WP `owned_files` + `create_intent` only) and a key-confinement check (`keycheck.sh`) on the staged diff.
- **Mission PR**: folded linear history — one commit per WP plus the planning commit first; the mission branch merges to `dev` by PR before programme #204 merges PR #203 (dev→main); independent of M52/M55 (BD-1). The orchestrator, never an agent, opens/merges.
- **Gate order per WP**: unit tests first (fast feedback), then the full offline suite once per landing — no parallel duplicate runs (charter tactic `no-parallel-duplicate-test-runs`). Scoped/full vitest runs of `cli-surfaces`/`aggregation-invalid-card` require `pnpm build` first (fresh clones lack `dist`; CI is safe — `ci.yml` orders typecheck:tests :36 → build :39 → test :42). Mission gate at WP04 (see WP04 Implementation Notes).
- **Issue-matrix gate**: fill the `issue-matrix.md` verdicts (orchestrator-side) before the first WP `approved` transition — see R-6.
- **Regenerate-not-merge**: no generated files in scope; nothing to regenerate.
- **Stop conditions**: any pin drift outside the deliberate-update sets named in the prompts, or any anchor drift beyond citation-range correction (N-1 lesson: re-verify line-range citations against HEAD before reuse) — stop and report, do not re-pin.

## Hand-back points

- Any GitHub write (PR open, label, merge, branch deletion): orchestrator/operator only — agent stops and reports.
- Any WP review verdict: independent reviewer seat, orchestrator records approval.
- Any discovered conflict with a sibling mission's surface (M52/M55): stop, report to the orchestrator — the three missions are independent per BD-1; no cross-mission edits.

## Operator steps

- None. All gates are offline; no settings, secrets or runners are needed for this mission (SonarCloud runs as the existing CI gate on the PR).

## Rulings

- **R-1 — Model routing (tasks author + squad seats)**: ground rules name Opus for the tasks author (and Sonnet/Opus seats for the spec/plan squads); the harness pool runs spark/Qwen4-35B-A3B:high, and `synthesizer-sam` was unavailable for the plan squad. Deviation recorded per ground rules (same class in `reviews/spec.squad.md` and `reviews/plan.squad.md`). WP implement routing follows the standing table as written: WP01 opus (re-pin + byte-identical delegation contract), WP02–WP05 sonnet (well-specified / mechanical / docs). Never Fable.
- **R-2 — Profile activation**: `paula-patterns` IS charter-activated in this project (resolves without `--all`, re-verified by the tasks-squad R3-A seat); `lexical-larry` is not (built-in; resolves only with `--all`). They were loaded per doctrine for the squad lenses and recorded in the squad R1 headers. This tasks artifact is authored without a charter profile (harness pool constraint — tasks author seat deviation, R-1); implement profiles are assigned per WP in frontmatter (`implementer-ivan` WP01–WP04, `generic-agent` WP05). Deviation recorded: the tasks-phase draft assigned `adapter-implementer`, which is not a charter profile — the 4.x charter CLI refuses it (identically to a control fake name); `.claude/agents/adapter-implementer.md` exists but is a Claude Code subagent definition, not a charter profile, and is not cited as activation. Remapped to the activated implement profile `implementer-ivan` per the tasks-squad R3 verdicts.
- **R-3 — Orchestrator-only commits**: agents never commit/merge/push; the orchestrator commits each phase and WP after scope + key checks (ground rules; M48 R-3 / M49 R-1 precedent).
- **R-4 — FR-only `requirement_refs`**: frontmatter `requirement_refs` lists FR ids only (FR-001…FR-005, mapped per the plan's IC↔FR traceability); NFR/C/SC references are cited in the WP bodies and the coverage table, not in the refs list (M49 R-4 precedent; the version-matched 4.0.0rc8 requirement-mapping validator is strictest about the refs surface).
- **R-5 — Carried plan-squad items honoured**: (1) `raw: unknown` stays synced across all four surfaces (contracts:16/:27, plan.md:82, data-model.md:18) — no surface was touched by the tasks phase, so the sync is intact and WP01 must not break it; (2) PD-8 rubric authoring is mission work isolated in WP05 (docs-only), kept out of the grading-scope WPs per C-001; (3) the R3-B record-only nested-wording nit (signature.ts close is :137, not :141) re-entered the tasks artifact (WP01:56, WP01:123) and was corrected here — `buildSigningInput` is `:120-137`, object-only guard `:124-126` — per the tasks-squad R3-A verification, superseding the plan squad's "propagates nowhere" disposition; (4) orchestrator citation edits recorded for this Rulings section: spec.md:114 citation fix (`:164-168`→`:164-169`), research.md 4-site citation corrections (R4, allow-list gap approved, citation-only), and the data-model.md:31 one-line exit-code mirror of the confirmed M-12 text (R5's gated condition, applied pre-commit) — all small orchestrator edits per the operator's standing allowance.
- **R-6 — Issue matrix**: `issue-matrix.md` authored with this artifact per repo convention (M48/M49 + recording-policy-consistency precedent: committed with the planning artifacts; FR-037 Gate-4, one row per issue referenced in spec.md). #233 → `in-mission` (the mission's source issue; the fix lands across WP01–WP04; verdict flips to `fixed` at merge); #203/#204 → `deferred-with-followup` (programme/PR context references, not fixes). The orchestrator fills/confirms verdicts before the first WP `approved` transition (cli-output-accuracy gate); the matrix is orchestrator bookkeeping, not a WP `owned_file` (kitty-specs paths are banned from code-change `owned_files`; M48 R-5 keeps evidence/bookkeeping artifacts out of the lane graph).
- **R-7 — `execution_mode` for WP05**: `planning_artifact` per the step-contract definition (deliverables confined to planning surfaces — every `owned_files` entry under `docs/`). M48 WP03/M49 WP04 used `code_change` for docs WPs; both forms pass the validator's kitty-specs ban, and the contract's mode definition governs here. WP05 runs `scripts/check-rubric-citations.mjs` as a validation step only — it owns no script file.
- **R-8 — Dependency-graph edges added by the tasks phase**: the tasks phase adds WP02 to WP03's dependencies (T011 cases 3/5 and gate T014 assert WP02's errored-result behaviour; on a WP01-only base the invalid suite case PASSes deterministically) and WP02+WP03 to WP05's dependencies (the contract exit table's `src/cli/index.ts` anchors shift under WP03's guard insertion — WP05 must re-derive every `file:line` citation from the post-WP03 lane base). The plan delegates the WP split to the tasks phase (plan.md:120); contract rule 4 waives only the shared-string lane edge, not a grader-behaviour edge. Post-fix graph: WP01 → WP02 → WP03 → {WP04 ∥ WP05}; 5 lanes unchanged.
- **R-9 — recorded-gaps anchor re-pins inside WP03 (record-only, orchestrator ruling)**: WP03's commit `afcb9c1` also refreshed five line anchors in `docs/rubric/recorded-gaps.md` — a file outside every WP's `owned_files` and one the plan/PD-8 surface says is not edited. The re-pin was necessary (`scripts/check-rubric-citations.mjs:182-193` requires the cited symbol inside the cited range; WP03's `src/cli/index.ts` insertions shifted all five citations) and every new anchor was independently verified at HEAD by the pre-merge squad R1 seats (R1-L1 F-01 sev2 record-only; R1-L2 SEV3-1). Ruled: accepted deviation, recorded here rather than re-pinned or reverted; the fold keeps it in the WP03 commit. No code or doc change results.