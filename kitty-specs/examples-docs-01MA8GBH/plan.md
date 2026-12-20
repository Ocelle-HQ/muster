# Implementation Plan: examples-docs (M45, issue #213)

**Branch**: `dev` (single_branch topology) | **Date**: 2026-12-20 | **Spec**: [spec.md](./spec.md)
**Input**: Mission specification from `kitty-specs/examples-docs-01MA8GBH/spec.md` (folded at `fad9ecf`; R6-PASS squad record: `reviews/spec.squad.md`)
**Authoring deviation**: ground rules name Opus for the plan author; this harness's agent pool runs spark/Qwen4-35B-A3B. Deviation recorded per ground rules (same deviation class as the spec-phase and a2a-card-parse records).

**Branch contract**: current branch at plan start `dev`; planning/base branch `dev` (setup-plan payload `planning_base_branch`); merge target `dev` (meta.json `target_branch`, `topology: single_branch`). The plan-phase commits (this file, contracts) land on `dev` directly, as the specify-phase commits already did. Wave 2 of release programme #204: this mission does not gate PR #203 (BD-002).

## Summary

`examples/README.md` is stale in three verified ways (issue #213; baseline evidence E1–E9 in spec.md): its command table covers 10 of the 20 shipped example directories, the a2a row denies the two runnable behavioral yamls, and the blanket "skip gracefully … exit 0" claim is false for memory-utilization (exit 1, no graceful skip). OQ-8 resolved (a) — docs-only (BD-001): rewrite `examples/README.md` (FR-001..FR-003) and land the FR-004 docs-accuracy pin test (confirmed IN) as the non-vacuity ratchet. No shipped cassettes (FR-005/SC-004 stay vacuous by design); no manifest or cassette-format changes (C-002); root `README.md` stays in M41/#209 and install lines stay in #154 (C-001). Two WPs: the pin test first (red-first evidence against the current file), then the README rewrite (turns it green; mission PR squash-merge keeps `dev` green throughout).

## Technical Context

**Language/Version**: TypeScript on Node 22 LTS, pnpm workspace, single package (charter Languages/Frameworks; `AGENTS.md:9-16`).
**Primary Dependencies**: none added — existing Vitest stack only. No dependency decision arises; the supply-chain checklist is vacuous for this mission (no install-time or dependency change; recorded here per DIRECTIVE_051 visibility rule).
**Storage**: N/A — repository files only (`examples/README.md`, one new test file).
**Testing**: Vitest (`pnpm test`); the pin test is offline (file reads + string parsing only, no network, no endpoint — NFR-001); `pnpm typecheck` / `pnpm typecheck:tests` unchanged commands per `AGENTS.md:11-16`.
**Target Platform**: Linux developer environment; GitHub Actions `ubuntu-latest` CI.
**Project Type**: single-package TypeScript repository (conformance test harness).
**Performance Goals**: the pin test is pure fs enumeration + markdown-table parsing over 21 entries — well under 1 s; no measurable suite-time impact.
**Constraints**: docs-only edit surface (C-001: `examples/README.md` + the pin test only); no manifest/cassette changes (C-002); M47 post-state row for memory-utilization (C-003/BD-004); no AI Act claims (C-004); offline suite green (NFR-001/SC-005); guide §3 cross-reference instead of duplicated exit-code wording (NFR-002); minimal diff (NFR-003).
**Scale/Scope**: 1 doc file rewritten (~60 lines → ~80 lines; table grows 11 rows → 20 directory rows), 1 new test file (~150 lines). 20 example directories, 5 live-capable + 15 static-only (E6).

## Charter Check

Charter present at `.kittify/charter/charter.md`.

- **Cite-a-normative-source rule**: satisfied — every new README row cites a command verified against a published source (guide/rubric lines and CLI source in spec E3); the pin test's normative basis is the shipped `examples/` tree on disk plus spec baseline evidence E1–E9, not an unwritten opinion.
- **Errored-runs-are-failed rule**: the memory-utilization correction states exit 1 with the M42 WP4 "no reachable endpoint" attribution (`src/adapters/memory-utilization/controls.ts:96`) — consistent with the charter's errored-counts-as-failed semantics; the README no longer claims a graceful skip that does not exist (E5).
- **Offline guarantee**: the pin test makes 0 network calls; the full offline suite must pass (NFR-001, SC-005).
- **Quality gates**: `pnpm build`, `pnpm test`, `pnpm typecheck:tests` green; coverage instrumentation targets `src/**` only (`vitest.config.ts:9`), so a test-only + docs change does not move the SonarCloud new-code coverage gate.
- **Conventional Commits / release scopes**: `docs(no-release)` for the README/pin-test commits (matches the mission's own planning commits); no release-pipeline change.
- **No conflict found.** Post-design re-check: no new gaps.

## Phase 0 and Phase 1 outputs

- `research.md`: not created as a separate file — discovery evidence is already recorded in the spec's baseline table E1–E9 (verified 2026-12-20 on origin/dev@6e97eac), and the spec-phase squad found nothing above sev3 to carry. The empty `research/` scaffold directory stays unused.
- `data-model.md`, `quickstart.md`: not applicable — docs-only mission with no entities, state transitions, or externally visible events; the pin-test contract below is the only interface-like artifact.
- `contracts/examples-readme-pin.md`: the FR-004 pin contract (assertions, red-first evidence, failure signature) — the scaffold's Phase 1 `contracts/` output. Precedent: the docs-shaped conformance-guide-shipped-examples mission also shipped a contracts artifact rather than a meta.json waiver.
- `occurrence_map.yaml`: not applicable — this mission is not a bulk edit (no `change_mode` in meta.json).

## Project Structure

### Documentation (this mission)

```
kitty-specs/examples-docs-01MA8GBH/
├── spec.md                      # committed, folded at fad9ecf, R6 PASS
├── plan.md                      # this file
├── contracts/
│   └── examples-readme-pin.md   # FR-004 pin-test contract (Phase 1 output)
├── decisions/                   # DM records (OQ-8 resolution et al.)
├── reviews/spec.squad.md        # spec squad record (R6 PASS)
└── tasks.md                     # produced by /spec-kitty.tasks — NOT by this command
```

### Source Code (repository root)

```
examples/README.md                       # WP02: the rewrite (FR-001..FR-003)
tests/scripts/examples-readme.test.ts    # WP01: new FR-004 pin test (tests/scripts/ placement defensible per PD-2; first script-less resident there)
```

**Structure Decision**: no new modules or directories under `src/`. The change stays inside the docs surface (`examples/README.md`) and the repo-maintenance test area (`tests/scripts/`). Precedent stated honestly: the convention header there (`tests/scripts/check-rubric-citations.test.ts:1-10`) documents tests of repo-maintenance SCRIPTS — unit-level assertions against exported functions plus CLI-level child-process assertions — and all 8 current residents test `scripts/*.mjs`; the pin has no script and is the FIRST script-less resident of `tests/scripts/`, placed there for the docs-consistency class, not precedent-matched (placement defensible: no filename collision, auto-discovered via the `tests/**/*.test.ts` include at `vitest.config.ts:5`). The pin test is a pure Vitest file — no new `scripts/*.mjs` checker is added (PD-2).

## Planning decisions

- **PD-1 (WP split and sequencing)**: two WPs. WP01 = FR-004 pin test at `tests/scripts/examples-readme.test.ts` (owned files: that one file); WP02 = `examples/README.md` rewrite (owned files: that one file), depending on WP01. Order is pin-first so the red-first evidence (spec Testing section: the pin fails on the current README "for the right reason — missing rows, a2a mislabel, false claim") is produced and reviewed before any doc change lands. The two commits live on the mission PR, which squash-merges (ground rules: folded linear history), so `dev` never carries a red test between WP merges. Rejected alternative: README-first — would leave the ratchet unproven at WP-review time and lose the red-first signature.
- **PD-2 (pin placement and mechanism)**: new Vitest file `tests/scripts/examples-readme.test.ts`. Precedent stated honestly: the `tests/scripts/` convention header (`tests/scripts/check-rubric-citations.test.ts:1-10`) documents tests of repo-maintenance scripts (unit-level against exported functions + CLI-level child-process assertions), and all 8 existing residents test `scripts/*.mjs` — this pin is script-less and the FIRST script-less resident of `tests/scripts/`, chosen for the docs-consistency class rather than precedent-matched; placement is defensible because the filename collides with nothing and Vitest auto-discovers it (`vitest.config.ts:5`, `tests/**/*.test.ts`). Pure `node:fs` enumeration of `examples/` + markdown-table parsing of `examples/README.md`; no new `scripts/*.mjs` CLI checker (rejected: an extra script + CLI wrapper adds surface the spec does not ask for; a test-only pin is the minimal ratchet), no fixture copies (rejected: the pin must read the real shipped tree — copying fixtures would pin a snapshot, not the live README). Offline, deterministic, no endpoint.
- **PD-3 (pin assertions)**: five structural assertions, deliberately not full-text pins (brittleness vs NFR-003 minimal diff): (1) every directory under `examples/` (minus `README.md`) has a command-table row that names it via the separator-delimited path token `examples/<dir>/` anywhere in the row (any cell, command text included) — not a bare-name substring (bare `memory` would match `memory-utilization`, bare `skills` would match `skills-compare`; the token closes that ratchet hole); the any-cell scope keeps the four flow-based rows mechanically checkable under PD-4's E3-verified commands, which carry no token in the command text — completeness against the on-disk truth (E1/E2); (2) the a2a row is not classified static-only and mentions the behavioral yamls (E4); (3) the memory-utilization claim is mechanically decidable: no sentence containing 'skip' + 'gracefully' + 'exit 0' may exist unless the same sentence also names `memory-utilization` (as the exception), and the README must contain an exit-1 / no-graceful-skip statement tied to memory-utilization with a guide §3 cross-reference (E5); (4) a live/static column exists and each directory's classification matches the E6 set (5 live-capable: behave, skills, memory-utilization, a2a, skills-compare; 15 static-only: the rest); (5) a `fixtures/cassettes/` pointer exists (E7). Failure signature on the current file: all five assertions co-fail — assertion (1) lists the 10 missing directories (the red-first evidence) and assertions (2)–(5) fail because the a2a row is static-only, the graceful-skip sentence exists, and the live/static column and cassette pointer are absent. Contract detail in `contracts/examples-readme-pin.md`.
- **PD-4 (README table shape)**: keep the existing Layer/Command/Description/Mode columns and repo-root `node dist/cli/index.js` command convention (README:3; spec FR-001 scope), and add the live/static column per the spec's Key Entities ("Layer/Command/Description/Mode, plus the new live/static column"). Add the 10 missing rows with the E3-verified commands (including the squad-fold corrections: resolve-field-provenance carries `--explain voice.verbosity`; E4 citation is `tests/repo/dispatch.test.ts:52`); repo-run's row documents the `muster init`/`muster run` copy-to-tempdir flow per `docs/guides/repository-run.md:17-18` rather than a single CLI invocation. The four flow-based rows (skills-diff — run from inside `examples/skills-diff/`; rule-pack and baseline-and-waivers — `check …` invocations; repo-run — copy-to-tempdir flow) carry E3-verified commands with no `examples/<dir>/` token, so each row names the directory in a non-command cell (description/flow note), satisfying the widened assertion-1 predicate (contract) — no exemption list; the ratchet covers all 20 rows. Rejected alternative: folding live/static into the existing Mode column — deviates from the spec's Key Entities wording and would erase the run-mode information the Mode column carries.
- **PD-5 (exit-code claim fix is additive)**: the README's existing divergence sentence (README:5; guide §3 table) stays; the false blanket "skip gracefully … exit 0" claim is corrected or removed for memory-utilization only, cross-referencing guide §3 instead of duplicating exit-code wording (NFR-002; issue WP1 "additive, not a rewrite" per E5). The Endpoint setup section gains memory-utilization, skills-compare and the a2a behavioral yamls (E8/FR-003); the file-layout block lists all 20 dirs (E8/FR-003).
- **PD-6 (constraints carried verbatim)**: C-001 (edit surface = `examples/README.md` + pin test; root `README.md` is M41/#209; install lines are #154 WP3 — `examples/README.md` carries no install lines, no collision), C-002 (no example-manifest or cassette-format changes; M43 #211 owns integrity, merged), C-003 (memory-utilization row reflects the post-M47 state — conjunctive expectation, fact-text reduction, PR #229 merged; no re-litigation), C-004 (no AI Act role or high-risk claims). File ownership is disjoint by construction: WP01 owns the test file, WP02 owns the README; neither touches the other's files, so no shared-file protocol rows are needed beyond this statement.
- **PD-7 (model routing note for tasks frontmatter)**: per ground rules — implementer seats for both WPs: Sonnet (well-specified docs/test WPs, mechanical against verified E3 commands); every WP review: Opus (independent reviewer re-runs the proofs); R1 squad lenses: Sonnet; R2/R4/R5: Opus. Plan author: this harness's pool (deviation recorded in the header). The tasks phase must record `model:` per WP in frontmatter and honour it.
- **No new Decision Moments**: every open question in the spec is resolved (OQ-8 → BD-001 (a); FR-004 IN, both confirmed 2026-12-20); no operator decision arises at plan time, so no DM is opened and no `[NEEDS CLARIFICATION]` marker is written. Issue citations in this plan (#213 owning issue; #209/#211/#212/#226/#204/#203/#154 neighbours) are context-only except #213, which the mission owns — the issue-matrix row for #213 is recorded at tasks/analyze time.

## Traceability (spec → plan)

| Spec item | Plan coverage |
|---|---|
| FR-001 (fix README inaccuracies; 10 missing rows, a2a row, exit-code claim) | PD-4, PD-5; WP02 |
| FR-002 (live/static column + `fixtures/cassettes/` pointer) | PD-3 (assertions 4-5), PD-4; WP02 |
| FR-003 (file-layout block + Endpoint setup section) | PD-5; WP02 |
| FR-004 (docs-accuracy pin, red-first) | PD-1, PD-2, PD-3; WP01; `contracts/examples-readme-pin.md` |
| FR-005 (conditional shipped cassettes) | vacuous under BD-001(a) — no WP; SC-004 no-op passable |
| NFR-001 (offline suite passes) | PD-2 (pin is offline); WP reviews re-run `pnpm test` |
| NFR-002 (guide §3 cross-reference, no duplicated wording) | PD-5 |
| NFR-003 (minimal diff) | PD-3 (structural pins, not full-text), PD-4 (keep existing columns) |
| C-001..C-004 | PD-6 (verbatim, disjoint file ownership) |
| SC-001 (20/20 dirs + column + pointer; pin red→green) | WP01 red-first evidence, WP02; PD-3 |
| SC-002 (a2a row + memory-utilization claim corrected) | PD-3 (assertions 2-3), PD-5 |
| SC-003 (live path identifiable) | PD-3 (assertion 4), PD-4 |
| SC-004 (conditional replay) | vacuous by design (BD-001) |
| SC-005 (full offline suite) | both WPs; `pnpm test` at review |
| US-1/US-2/US-3 | US-1 → FR-004 + FR-001 (WP01, WP02); US-2 → FR-002/FR-003 (WP02); US-3 → vacuous (BD-001) |
| E1–E9 baseline evidence | normative basis for PD-3/PD-4/PD-5 assertions and rows |
| Spec-squad carried list ("WP slicing … C-001..C-004 as constraints") | PD-1 (slicing), PD-6 (constraints); squad fold corrections honored in PD-4 |

## Complexity Tracking

No charter violations; no justification rows needed. One recorded deviation: model routing (spark/Qwen4-35B-A3B plan author instead of the ground-rules-named Opus) — harness pool constraint, recorded in the header per ground rules.

## Implementation Concern Map

*Concerns, not work packages: `/spec-kitty.tasks` decides the WP split. Owned-files sets are disjoint by construction (PD-6); this mission needs 2 lanes at most.*

| ID | Concern | Owns (files) | Depends on | Split hint |
| --- | --- | --- | --- | --- |
| IC-01 | FR-004 pin test: on-disk `examples/` enumeration vs README table; five structural assertions (PD-2, PD-3); red-first evidence captured at WP review; `contracts/examples-readme-pin.md` is the contract of record. | `tests/scripts/examples-readme.test.ts` | none | one unit: one file |
| IC-02 | README rewrite: 20 directory rows with E3-verified commands, live/static column, cassette pointer, a2a + memory-utilization corrections, file-layout block, Endpoint setup section (PD-4, PD-5); turns IC-01 green. | `examples/README.md` | IC-01 | one unit: one file |

**Cross-cutting acceptance (checked at WP review and re-run by the orchestrator before merge)**: `pnpm build`; `pnpm typecheck`; `pnpm typecheck:tests`; `pnpm test` (full suite green, offline); red-first signature check at WP01 review (pin fails — assertions 2–5 co-failing alongside assertion 1's listing of exactly the 10 missing dirs, per the contract's Red-first evidence); green check at WP02 review (pin passes; SC-001..SC-003 satisfied; FR-003 surfaces — file-layout block + Endpoint setup section — manually read per Verification 3).

**Out of scope (restated)**: root `README.md` (M41/#209), install lines (#154 WP3), example manifests and cassettes (C-002; OQ-8(b) not picked), cassette-format changes (M43 merged), any AI Act surface (C-004), re-litigation of M47 decisions (BD-004).

## Verification

1. **Red-first (WP01)**: `pnpm vitest run tests/scripts/examples-readme.test.ts` fails on the unmodified README — assertions 2–5 co-fail alongside assertion (1), which names the 10 missing directories (memory-utilization, skills-compare, skills-diff, repo-run, rule-pack, resolve-field-provenance, baseline-and-waivers, claude-subagent, cursor-rules, skprofile) — evidence committed in the WP review record, not on `dev` (PD-1 squash-merge note).
2. **Green (WP02)**: same command passes; `pnpm test` full offline suite green (SC-005/NFR-001).
3. **Manual read**: fixed README against E4/E5/E6/E8 — a2a row mentions both behavioral yamls; memory-utilization claim states exit 1 / no graceful skip with guide §3 cross-reference; live/static column matches the E6 set exactly; `fixtures/cassettes/` pointer present; file-layout block lists all 20 example directories (E8/FR-003); Endpoint setup section covers memory-utilization, skills-compare and the a2a behavioral yamls (E8/FR-003).