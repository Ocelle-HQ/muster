---
mission: examples-docs-01MA8GBH
model: sonnet
review_model: opus
---
# Tasks: examples-docs (M45, issue #213)

**Authoring deviation (TD-01)**: ground rules name Opus for the tasks author; this harness's agent pool runs spark/Qwen4-35B-A3B. Recorded per ground rules — same deviation class as the spec-phase and plan-phase records (`reviews/spec.squad.md`, plan.md header); see TD-01.

Mission `examples-docs-01MA8GBH` (issue #213): `examples/README.md` is stale in three verified ways — its command table covers 10 of the 20 shipped example directories, the a2a row denies the two runnable behavioral yamls, and the blanket "skip gracefully … exit 0" claim is false for memory-utilization (exit 1, no graceful skip). OQ-8 resolved (a) — docs-only (BD-001): no shipped cassettes (FR-005/SC-004 vacuous by design); no manifest or cassette-format changes (C-002); root `README.md` stays in M41/#209 and install lines stay in #154 (C-001).

**Branch contract** (single_branch topology; `spec-kitty agent mission branch-context` payload): current, planning/base and merge branch are all `dev`; planning commits land on `dev` directly (as the specify/plan commits already did); the two WP commits ride the mission PR, which squash-merges (folded linear history), so `dev` never carries a red test between WP merges (PD-1). Wave 2 of release programme #204: this mission does not gate PR #203 (BD-002).

Plan R6 PASS (`reviews/plan.squad.md`); carried items honoured (plan "Carried to next phase": WP01 pin test red-first, WP02 README rewrite; C-001..C-004 as constraints). Two WPs (T001–T007), sliced 1:1 from the plan's Implementation Concern map (IC-01, IC-02); prompts under [`tasks/`](tasks/). Dependency graph: WP01 → WP02. Owned-files sets are disjoint by construction (PD-6; plan IC map) — no shared-file protocol needed; 1 lane (≤ the 26-lane cap).

## Subtask Index (Reference)

| Subtask ID | Summary | Work Package | Priority | Parallel? |
|------------|---------|--------------|----------|-----------|
| T001 | Author `tests/scripts/examples-readme.test.ts`: inputs (on-disk `examples/` enumeration + README command-table parse) and the five structural assertions per `contracts/examples-readme-pin.md` | WP01 | P0 | No |
| T002 | Red-first capture: scoped run fails on the unmodified README with the contract's five-way co-failure signature (assertion 1 lists exactly the 10 missing dirs); evidence into the WP review record, never on `dev` | WP01 | P0 | No |
| T003 | Gates: `pnpm typecheck:tests` + `pnpm typecheck` green; offline/deterministic confirmation (fs + string parsing only); evidence via `add-history` | WP01 | P0 | No |
| T004 | Command table: 20 directory rows — add the 10 missing rows with the E3-verified commands; add the live/static column matching the E6 set exactly; the four flow-based rows name their directory in a non-command cell | WP02 | P1 | No |
| T005 | Truth corrections: a2a row mentions the two behavioral yamls (the live/static cell carries the corrected classification — live-capable — while the retained Mode cell keeps "static-only"); memory-utilization exit-code claim corrected additively (exit 1, no graceful skip, guide §3 cross-reference; the divergence sentence stays) | WP02 | P1 | No |
| T006 | Remaining surfaces: Endpoint setup section gains memory-utilization, skills-compare and the a2a behavioral yamls; file-layout block lists all 20 dirs; `fixtures/cassettes/` pointer added | WP02 | P1 | No |
| T007 | Green gate: pin passes; `pnpm build` + `pnpm test` full offline suite green; manual read against E4/E5/E6/E8 (plan Verification 3); NFR-003 minimal-diff read | WP02 | P1 | No |

## Work Package WP01: FR-004 examples README docs-accuracy pin (Priority: P0) 🎯 MVP

**Goal**: IC-01 — the non-vacuity ratchet for FR-001..FR-003 (PD-1, PD-2, PD-3): one new offline Vitest file pinning README-table completeness and the live/static classification against `examples/` on disk, red-first against the unmodified README. The red failure output is the evidence; the green side lands in WP02.
**Independent Test**: `pnpm vitest run tests/scripts/examples-readme.test.ts` FAILS on the unmodified `examples/README.md` with all five contract assertions co-failing — assertion 1 listing exactly the 10 missing directories (memory-utilization, skills-compare, skills-diff, repo-run, rule-pack, resolve-field-provenance, baseline-and-waivers, claude-subagent, cursor-rules, skprofile).
**Prompt**: [tasks/WP01-examples-readme-pin.md](tasks/WP01-examples-readme-pin.md)
**Requirement Refs**: FR-004
**Model**: sonnet (well-specified test against a written contract). **Profile**: implementer-ivan. **Reviewer**: reviewer-renata / Opus (re-runs the red proof itself). **Dependencies**: — (root).

### Included Subtasks

T001 Author the pin test — inputs + five structural assertions (WP01)
T002 Red-first capture on the unmodified README (WP01)
T003 Gates: typecheck + offline/deterministic confirmation + evidence (WP01)

### Implementation Notes

- `contracts/examples-readme-pin.md` is the contract of record: inputs, five assertions, red-first evidence, failure signature, out-of-contract list. Implement exactly that; no assertions beyond it (contract "Out of contract"; NFR-003).
- Mechanism per PD-2: pure `node:fs` enumeration + markdown-table parsing; repoRoot via `fileURLToPath(new URL("../../", import.meta.url))` (pattern: `tests/scripts/check-rubric-citations.test.ts:23`); auto-discovered via the `tests/**/*.test.ts` include (`vitest.config.ts:5`); the pin is the first script-less resident of `tests/scripts/` (PD-2 — placement stated honestly in the plan, not precedent-matched).
- Assertion-1 matching: the separator-delimited token `examples/<dir>/` anywhere in the row — never a bare-name substring (PD-3 ratchet hole: bare `memory` would match `memory-utilization`, bare `skills` the `skills-compare` row).
- No `scripts/*.mjs` checker, no fixture copies, no prose pins (PD-2 rejected alternatives; contract "Out of contract").

### Parallel Opportunities

- None inside the WP (one file, sequential). WP02 branches after this WP lands (PD-1).

### Risks & Mitigations

- Over-pinning prose (brittleness vs NFR-003) → structural assertions only, per the contract's "Out of contract" list.
- Red for the wrong reason → T002's named five-way co-failure signature is the stop gate; any other failure mode is a stop, not a re-pin. The independent Opus reviewer re-runs the red proof itself.

## Work Package WP02: examples/README.md rewrite (Priority: P1)

**Goal**: IC-02 — the rewrite that turns IC-01 green (PD-4, PD-5): 20 directory rows with E3-verified commands, live/static column matching the E6 set exactly, `fixtures/cassettes/` pointer, corrected a2a row, corrected memory-utilization exit-code claim, updated Endpoint setup section and file-layout block (FR-001..FR-003). Minimal diff (NFR-003): only the stale surfaces change.
**Independent Test**: the WP01 pin passes (all five assertions); `pnpm test` full offline suite green (SC-005/NFR-001); manual read against E4/E5/E6/E8 per plan Verification 3.
**Prompt**: [tasks/WP02-examples-readme-rewrite.md](tasks/WP02-examples-readme-rewrite.md)
**Requirement Refs**: FR-001, FR-002, FR-003 (+ FR-005 as a coverage marker only — TD-03)
**Model**: sonnet (mechanical against verified E3 commands). **Profile**: generic-agent (docs surface). **Reviewer**: reviewer-renata / Opus. **Dependencies**: WP01.

### Included Subtasks

T004 Command table: 10 new rows (E3-verified commands) + live/static column (WP02)
T005 Truth corrections: a2a row + memory-utilization claim (WP02)
T006 Endpoint setup section + file-layout block + cassette pointer (WP02)
T007 Green gate: pin + full offline suite + manual read (WP02)

### Implementation Notes

- Table shape (PD-4): keep the existing Layer/Command/Description/Mode columns and the repo-root `node dist/cli/index.js` command convention (README:3); add the live/static column per the spec's Key Entities — do NOT fold live/static into Mode (PD-4 rejected alternative).
- The 10 new rows carry the E3-verified commands, including the squad-fold corrections (resolve-field-provenance carries `--explain voice.verbosity`; E4 citation is `tests/repo/dispatch.test.ts:52`). repo-run's row documents the `muster init`/`muster run` copy-to-tempdir flow per `docs/guides/repository-run.md:17-18` rather than a single CLI invocation.
- The four flow-based rows (skills-diff — run from inside `examples/skills-diff/`; rule-pack and baseline-and-waivers — `check …` invocations; repo-run — copy-to-tempdir flow) carry commands with no `examples/<dir>/` token, so each row names its directory in a non-command cell (description/flow note), satisfying the widened assertion-1 predicate — no exemption list (PD-4; contract assertion 1).
- Exit-code fix is additive (PD-5): the README's existing divergence sentence (README:5; guide §3 table :153-164 — behave/a2a exit 2 vs skills/sop exit 1) stays; only the blanket "skip gracefully … exit 0" claim is corrected or removed for memory-utilization; guide §3 cross-reference instead of duplicated exit-code wording (NFR-002; E5).
- C-003/BD-004: the memory-utilization row reflects the post-M47 state (conjunctive expectation, fact-text reduction; PR #229 merged) — no re-litigation of M47 decisions.
- E6 classification set is exact: live-capable {behave, skills, memory-utilization, a2a, skills-compare} (5); static-only = the remaining 15.
- FR-005 coverage marker (TD-03): the rc8 finalize gate requires every declared FR to map to a WP; FR-005 is vacuous under BD-001 (a), so the ref on WP02 is a coverage marker, not a delivery claim — WP02 ships no cassettes and no `--record`/`--replay` workflows (C-002 holds); the substantive "no WP" verdict of the plan Traceability is unchanged.

### Parallel Opportunities

- None (depends on WP01; single owned file).

### Risks & Mitigations

- Command drift from verified sources → every new row uses an E3-verified command; anchors were verified at base `6e97eac` (= the mission's code base); re-verify any line-range citation against the lane HEAD before reuse (N-1 lesson).
- Minimal-diff violation (NFR-003) → only the stale surfaces change (table rows, a2a row, exit-code claim, file-layout block, Endpoint setup section); T007 reads the diff against that rule.
- Pin failure after the rewrite → the contract's green condition is binary; any pin failure is a stop, not a re-pin of the test.

## Dependency & Execution Summary

- **Sequence**: WP01 → WP02 (strictly serial; at most 2 lanes).
- **MVP scope**: both WPs are the mission floor — the issue makes WP1+WP2 unconditional ("the floor, regardless of OQ-8"); WP01 alone is red evidence only, and WP02-first was rejected (PD-1: the ratchet would be unproven at review time). The mission is not mergeable without both.
- FR-005/SC-004: vacuous by design under BD-001 (a) — no cassette work lands in any WP (the plan's "no WP" verdict holds substantively); FR-005 carries a WP02 coverage marker for the finalize gate (TD-03); SC-004 stays informational (unreferenced SCs never fail the run). Counts only if the operator ever picks (b), which would be a new mission.

## Requirements Coverage Summary

Frontmatter `requirement_refs` carry FR ids only (M49/M51 precedent); NFR/C/SC ids follow the plan's IC↔requirement mapping (plan.md Traceability) and are summarised here.

| Requirement ID | Covered By Work Package(s) |
|----------------|----------------------------|
| FR-001 | WP02 |
| FR-002 | WP02 |
| FR-003 | WP02 |
| FR-004 | WP01 |
| FR-005 | WP02 — coverage marker only (TD-03): vacuous under BD-001 (a); no cassette work in any WP; C-002 holds |
| NFR-001 | WP01 (offline pin), WP02 (full suite green at T007) |
| NFR-002 | WP02 (guide §3 cross-reference) |
| NFR-003 | WP02 (structural pins, existing columns kept, minimal diff) |
| C-001 | both (edit surface = the two owned files) |
| C-002 | both (no manifest/cassette changes) |
| C-003 | WP02 (post-M47 row state) |
| C-004 | both (no AI Act surface) |
| SC-001 | WP01 (red→green), WP02 (20/20 dirs + column + pointer) |
| SC-002 | WP02 (a2a row + memory-utilization claim) |
| SC-003 | WP02 (live path identifiable) |
| SC-004 | — (vacuous by design; BD-001) |
| SC-005 | both (`pnpm test` at review; orchestrator re-runs before merge) |

## Shared-file protocol

Not needed: the two `owned_files` sets are disjoint by construction (PD-6; plan IC map). `tests/scripts/examples-readme.test.ts` is WP01-only; `examples/README.md` is WP02-only; neither touches the other's file, and nothing else in the tree is in scope (C-001). WP02 must not edit the pin test; WP01 must not touch the README (its redness is the point).

## Implement-phase orchestration rules

- **Lane materialisation**: `spec-kitty agent mission finalize-tasks` computes lanes from the dependency graph above (1 lane ≤ the 26-lane cap). Agents never choose base branches manually — dependencies are the claim gate.
- **Orchestrator-only commits**: agents never commit, merge, rebase, check out, stash, reset or push. The orchestrator commits each WP after a write-scope check (WP `owned_files` + `create_intent` only) and a key-confinement check (`keycheck.sh`) on the staged diff.
- **Merge order / history fold**: WP01 merges into the mission PR first, then WP02; the mission PR gets folded linear history — one commit per WP plus the planning commit first — and the operator or an authorized orchestrator squash-merges. The squash lands both commits at once, so `dev` never carries the red pin between WP merges (PD-1).
- **Gate order per WP**: WP01 — scoped `pnpm vitest run tests/scripts/examples-readme.test.ts` (red capture; no build needed, the pin reads repository files only) + `pnpm typecheck` / `pnpm typecheck:tests`. WP02 — pin green, then `pnpm build` first and `pnpm test` (the full suite spawns `node dist/cli/index.js`; fresh clones lack `dist`). Mission gate re-run by the orchestrator before merge: `pnpm build`; `pnpm typecheck`; `pnpm typecheck:tests`; `pnpm test` (plan cross-cutting acceptance). No parallel duplicate runs (charter tactic `no-parallel-duplicate-test-runs`).
- **Issue-matrix gate**: `issue-matrix.md` is authored with this artifact; the orchestrator fills/confirms verdicts before the first WP `approved` transition. The matrix is orchestrator bookkeeping, not a WP `owned_file` (kitty-specs paths are banned from code-change `owned_files`).
- **Regenerate-not-merge**: no generated files in scope; nothing to regenerate.
- **Stop conditions**: any test failure outside the contract's named red signature (WP01) or green condition (WP02); any pin drift in existing tests; any anchor drift beyond citation-range correction (re-verify line-range citations against HEAD before reuse). Stop and report; do not re-pin.

## Hand-back points

- Any GitHub write (PR open, label, merge, branch deletion): orchestrator/operator only — the agent stops and reports what is needed.
- Any WP review verdict: the independent reviewer seat (reviewer-renata, Opus) decides; the orchestrator records the approval.
- Any discovered collision with a sibling mission's surface (root `README.md` — M41/#209; install lines — #154 WP3): stop and report to the orchestrator — different files per C-001/BD-003; no cross-mission edits.

## Operator steps

- None. All gates are offline (the pin test makes 0 network calls; NFR-001); no settings, secrets or runners are needed. SonarCloud runs as the existing CI gate on the PR; coverage instrumentation targets `src/**` only (`vitest.config.ts:9`), so a test-only + docs change does not move the new-code coverage gate (plan Charter Check).

## Documented follow-ups (post-merge, not WPs)

- Issue-matrix #213 verdict flips `in-mission` → `fixed` at the squash merge; the project board moves #213 to Done (orchestrator bookkeeping, ground rules).
- Root `README.md` staleness stays with M41/#209; install-line updates stay with #154 WP3 (C-001) — separate missions, separate files.
- FR-005 (shipped cassettes + `--record`/`--replay` in static-only examples) stays vacuous unless the operator later picks OQ-8(b) — a new mission, not a WP here (BD-001).

## Task decisions (TD)

- **TD-01 — authoring-model deviation**: ground rules name Opus for the tasks author (the plan author recorded the same class in plan.md's header); this harness's agent pool runs spark/Qwen4-35B-A3B. The tasks-phase authoring deviates identically; recorded per ground rules and the mission contract. WP routing follows the standing table as written: implementer seats sonnet (WP01, WP02), every WP review Opus (reviewer-renata), R1 squad lenses Sonnet, R2/R4/R5 Opus. Never Fable.
- **TD-02 — issue-matrix format**: `issue-matrix.md` (legacy markdown) is authored with this artifact, per the latest ocelle precedent (a2a-card-parse-validation R-6, 2026-12-19) and the mission-review skill's Gate-4 path (`cat kitty-specs/<slug>/issue-matrix.md`). The rc8 CLI probes `issue-matrix.json` first and fails over to `issue-matrix.md` at the same ref, so the format is gate-compatible either way; FR-013 nominally moves new matrices to `.json`. If the orchestrator prefers `.json`, the ten rows transfer 1:1.
- **TD-03 — FR-005 coverage marker**: the rc8 `finalize-tasks` requirement-mapping gate blocks when any spec-declared functional FR is unmapped (`unmapped_functional_requirements` must be empty — spec-kitty-program-orchestrate skill, step 2d), with no conditional/vacuous exemption in the grammar or the manifest schema. FR-005 is declared in the spec's FR table and is vacuous under BD-001 (a) (plan Traceability: "no WP"). Resolution: FR-005 is referenced from WP02's frontmatter as a coverage marker, annotated as such here, in WP02's Implementation Notes and prompt, and in the coverage table — it is not a delivery claim; WP02 ships no cassettes and touches no manifest (C-002). SC coverage is informational by design (FR-007: unreferenced SCs never fail the run), so SC-004 needs no marker.
