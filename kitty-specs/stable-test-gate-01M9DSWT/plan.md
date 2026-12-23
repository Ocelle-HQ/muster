# Implementation Plan: Stable test gate

**Branch**: `feat/stable-test-gate` | **Date**: 2026-12-09 | **Spec**: `kitty-specs/stable-test-gate-01M9DSWT/spec.md` (revised after the R1–R6 post-spec squad, commit `e76e961`)
**Input**: Feature specification from `kitty-specs/stable-test-gate-01M9DSWT/spec.md`; mission source Issue Ocelle-HQ/muster#205.

## Summary

Primary requirement: make the test suite deterministic enough that the release gate cannot
flake — `prepublishOnly` runs `pnpm build && pnpm test`, so a flaky suite breaks a release
build and publish (M37 of release programme #204, wave 1; must land on `dev` before PR #203).

Technical approach (spec as revised by the post-spec squad errata): close the race as a
defense-in-depth pair — (1) ENOENT-tolerant `walk()` in `scripts/check-rubric-citations.mjs`
(FR-001, ENOENT-only catch, re-throw everything else), the same tolerance for the invariants
`walk()` as defense-in-depth (FR-004), and — per the corrected premise (OD-003) — ENOENT
tolerance for NI-001's git-enumerated per-file read, the surface that actually races
(FR-005); (2) migrate the check/resolve input-staging temp dirs off the repo root onto
`tmpdir()` + absolute `vi.stubEnv("MUSTER_SOUL_ROOT", …)` (FR-002), with per-site verdicts:
migrate sites 1/2/3/4/6/8/9/10/11, keep site 5 (namespace contrast) and site 7 (rule-pack
project-relative constraint, OD-002) under cwd with stated reasons. Artifact-identity
consequences at sites 1/2/8/9 are assertion redesigns verified against real output, not string
swaps (NFR-004, OD-004). Evidence is red-first (FR-003/FR-004/FR-005) plus a ten-consecutive-run
determinism gate with a pinned per-run record schema (NFR-002/SC-003).

Carried from the spec squad (`reviews/spec.squad.md`, "Carried to plan"):

1. Probe (first technical task): NI-001's testable seam — the scan runs at module load; pin how
   FR-005's red-first evidence is produced.
2. Probe: FR-003's in-process `vi.mock("node:fs", importOriginal)` mechanism against the
   exported `walk()`/`checkRubricCorpus`.
3. Per-site migration verdicts (spec site table) flow into the IC map below.
4. Sites 1/2 assertion redesigns pinned against real output (NFR-004: verified, not assumed) —
   **amended by the plan squad (R2-01)**: site 9's artifact-id assertion
   (`soul-input-root.test.ts:65`) joins the redesign set. The spec's own NFR-004 and site-table
   row 9 already ground the consequence at "sites 1 and 9"; the squad carried-item's "Sites 1/2"
   was narrower. This amendment supersedes that line in the living plan — the historical squad
   record stays as written.
5. NFR-002's ten-run record: orchestrator step after implementation, record into the PR.
6. Conditional risk: `loadRulePack`'s strict `realpath(path) !== path` rejection
   (`src/core/rule-pack/load.ts:53`) is symlink-sensitive — moot while site 7 stays under cwd.
7. Optional guard test: no staging basename matches a citation-candidate shape (plan decides:
   not included — the near-miss analysis in the spec shows the window is unreachable today and
   the guard would pin a naming coincidence).

## Technical Context

**Language/Version**: TypeScript 6.0.3 (pnpm-lock integrity `sha512-y2TvuxSZPDyQakkFRPZHKFm+KKVqIisdg9/CZwm9ftvKXLP8NRWj38/ODjNbr43SsoXqNuAisEf1GdCxqWcdBw==`) on Node `>=22.12.0` (operator machine: v22.22.2), pnpm 10.27.0 (`packageManager` pin).
**Primary Dependencies**: runtime `ajv` `^8.17.1` specifier, lockfile-resolved **8.20.0** (plan-squad R2-02: the earlier "8.17.1" was the range floor), `commander` 15.1.0, `yaml` 2.9.1; test runner `vitest` 5.1.2 (pnpm-lock integrity `sha512-VIa2wXV208WraXUbzH+dQUrGcFpPuaiRA8HlhXS8R6/sy9cynw6OMqGj8fmAlH1hot7huTCtWUE14+FdXU3eLw==`). **No new dependencies**: this mission adds no runtime or dev package — the supply-chain surface is unchanged from dev@6ac978a (see `research.md`).
**Storage**: N/A — filesystem fixtures only; test staging moves to `os.tmpdir()`.
**Testing**: `vitest run` (offline suite, 182 test files); red-first evidence tests use the repo's established hoisted-flag-gated `vi.mock("node:fs", importOriginal)` convention (`tests/integration/capped-record.test.ts:11-21`; plan-squad R2-03 corrects the directory and span); determinism gate = ten consecutive full-suite runs under the heavy wrapper (NFR-002).
**Target Platform**: Linux (Fedora developer machine; ubuntu-latest CI); Node 22.
**Project Type**: single — pnpm single package `@ocelle/muster` (CLI + library).
**Performance Goals**: no regression against charter benchmarks (single-file static check <5 s; full static fixture suite <10 s; invariants scan budget <2 s, `invariants.test.ts:39-42`). The ENOENT catch adds one comparison on the `readdirSync` error path — no measurable cost.
**Constraints**: NFR-001 (confinement unchanged; `src/cli/soul-input.ts` not modified); NFR-003 (diff touches only test staging and vanished-file handling in the walkers/NI-001 scan; no `src/` changes, no runner serialization, no retries, no release-workflow or `package.json` script changes); the suite runs offline; C-001 output contract stays byte-stable.
**Scale/Scope**: 11 staging sites across 8 test files; 2 recursive-walker surfaces + 1 git-enumerated read surface; ~9 test files touched + 1 script + new evidence tests.

## Charter Check

*Gates from `.kittify/charter/charter.md` (generated 2026-06-13), re-checked after design:*

1. **Strict TypeScript type-check passes** — `pnpm typecheck` and `pnpm typecheck:tests`
   (the mission changes test code, so the tests type-check is binding).
2. **Full Vitest suite green including all fixture suites** — `pnpm test`, plus the NFR-002
   ten-run gate before the PR.
3. **SonarCloud quality gate passes as a blocking PR check** (incl. ≥80% new-code coverage) —
   the diff is test code + a small script change; the coverage condition applies to the PR diff.
4. **No implementation code lands before spec, plan, and tasks are locked** — honored: spec
   committed (`0909a6b`), squad errata + decisions + record committed (`e76e961`), plan and
   tasks commit before any implementation WP.
5. **Every check cites a normative source** — the evidence tests cite the script's own output
   contract (C-004) and repo conventions, not opinion. (Plan-squad R2-07: gates 1–4 are the
   charter's four Quality Gates; this fifth gate comes from the charter's Testing Standards
   section — all five charter-sourced, listed together because the mission's checks are held
   to all of them.)

**Violations: none.** Branch-strategy note: the charter says all changes land on `main` through
a PR; BD-004 (issue-derived, binding) routes wave-1 missions through `dev` first — mission PR
`feat/stable-test-gate` → `dev`, then `dev`→`main` via PR #203 with the build+test and
SonarCloud checks still gating. Recorded as the release-programme mechanism, not a violation.

## Project Structure

### Documentation (this mission)

```
kitty-specs/stable-test-gate-01M9DSWT/
├── spec.md                  # revised after R1–R6 squad (e76e961)
├── plan.md                  # this file
├── research.md              # evidence: pins, HEAD, probes, squad pointers
├── reviews/spec.squad.md    # squad record (committed)
├── decisions/               # Decision Moment ledger (bd-001..004, od-001..004)
└── tasks.md                 # tasks phase output
```

### Source Code (repository root) — files this mission touches

```
scripts/check-rubric-citations.mjs           # FR-001: ENOENT-only catch at walk()'s readdirSync (:75), re-throw others, doc comment
tests/scripts/check-rubric-citations.test.ts # C-004 byte-identity guard — must pass unchanged; NOT otherwise edited
tests/scripts/walk-enoent.test.ts            # NEW: FR-003 red-first evidence (in-process, hoisted-flag vi.mock)
tests/unit/invariants.test.ts                # FR-004 walk() tolerance; FR-005 NI-001 read tolerance (probe-pinned seam)
tests/report/binding-cli.test.ts             # site 1: migrate + NFR-004 redesign (:92 id, :103-116 stability)
tests/report/binding-privacy.test.ts         # site 2: migrate + NFR-004 redesign (:168-185 marker iterations)
tests/report/finding-policy-cli.test.ts      # site 3: migrate + redesign (:17; implement-phase erratum — overlap clause dropped, guarantee at the unit boundary)
tests/report/finding-policy-consumer.test.ts # site 4: migrate (:25)
tests/report/privacy.test.ts                 # site 5: KEEP under cwd (verdict comment); site 6: migrate (:103)
tests/report/rule-pack-cli.test.ts           # site 7: KEEP under cwd (OD-002; verdict comment only)
tests/report/static-projections.test.ts      # site 8: migrate + distinct-bytes redesign (:413, :427, :431)
tests/unit/soul-input-root.test.ts           # sites 9/10/11: migrate dirs; absolute stub follows root (:51-52, :80, :101); :65 artifact-id assertion redesigned per NFR-004 (IC-05)
```

**Structure Decision**: single-project layout unchanged; no new source directories. The new
evidence test lands as a sibling of the existing script test (`tests/scripts/walk-enoent.test.ts`)
so the C-004 file stays byte-untouched.

## Complexity Tracking

No charter violations to justify.

## Implementation Concern Map

*Concerns are not work packages; the tasks phase translates them into WPs. Split hints,
dependency edges, and file ownership are recorded per the Ocelle design rules.*

Coverage note (plan-squad erratum R2-05): C-002 and C-003 are subsumed by NFR-001/NFR-003 and
IC-04's constraints (IC-04 names them explicitly); SC-004 decomposes across IC-04 (site-table
verdicts), IC-05 (the `soul-input-root.test.ts:65` artifact-id update — the only SC-004 clause
requiring a change that no IC listed before this erratum, R3-corrected), and the Charter Check
gate (src/ and the confinement mechanism pass unmodified).

### IC-01 — ENOENT-tolerant script walker

- **Purpose**: close the script-side race so a directory vanishing mid-walk cannot crash the corpus check.
- **Relevant requirements**: FR-001, C-001 (guarded by C-004).
- **Affected surfaces**: `scripts/check-rubric-citations.mjs` — catch around `readdirSync` at `walk()` `:75` (ENOENT-only; treat vanished subtree as empty; re-throw all other classes); doc comment records the swallowed class.
- **Sequencing/depends-on**: lands after IC-02's red test exists (red-first evidence); independent of IC-03/IC-04/IC-05 (disjoint files).
- **Risks**: minimal diff at the call site; output on a static tree must stay byte-identical (C-004); ENOENT-only per R2-13 (ENOTDIR is the only other same-window class; EACCES/ELOOP unreachable — symlinks skipped at `:79`).
- **Ownership / split hint**: this file only; single change, no split.

### IC-02 — Script-level red-first evidence

- **Purpose**: deterministic proof that the walker tolerates mid-walk disappearance.
- **Relevant requirements**: FR-003, SC-001.
- **Affected surfaces**: `tests/scripts/walk-enoent.test.ts` (new); calls the exported `walk()` (`:73`) / `checkRubricCorpus` (`:223`).
- **Sequencing/depends-on**: probe first (confirm the `vi.mock("node:fs", importOriginal)` wrapper deletes a fixture subdirectory after the parent listing without disturbing the module graph); red test lands before IC-01, passes after; baseline = the no-deletion run on the same fabricated tree.
- **Risks**: CLI-level mid-walk deletion is an inter-process race and is rejected as evidence (`walk()` is fully synchronous); optional child-process `NODE_OPTIONS=--import` run (`scripts/release-smoke.mjs:253` precedent) may back the exit-0 assertion. **P1 failure contingency (plan-squad R2-10)**: no in-repo precedent proves `vi.mock("node:fs")` interception reaches a `.mjs` importer (all three precedents — `capped-record:12`, `memory:14`, `skills:16` — are `.ts`); if P1 shows in-process interception does not reach the script's module graph, the child-process `--import` preload patch (env-gated `readdirSync` wrapper, same deletion trigger) becomes the pinned FR-003 evidence mechanism and the in-process test is dropped, not kept red — at which point FR-003/SC-001's "in-process" wording is amended by a spec erratum, an operator call taken with P1's evidence in hand.
- **Ownership / split hint**: `tests/scripts/` only; probe + test are one concern, one WP.

### IC-03 — Invariants tolerance (walk + NI-001 read)

- **Purpose**: apply the same tolerance to the invariants `walk()` (defense-in-depth) and to NI-001's git-enumerated per-file read (the surface that actually races).
- **Relevant requirements**: FR-004, FR-005, BD-005 (as amended), OD-003.
- **Affected surfaces**: `tests/unit/invariants.test.ts` — `walk()` `:77` (called from `it()` blocks at `:498`/`:515`; hoisted-flag-gated `vi.mock` wrapper for the mid-walk deletion); NI-001 scan `:317-330` with the unguarded `readFileSync` at `:320` (git enumeration `:104`, lstat guard `:120` unchanged).
- **Sequencing/depends-on**: probe first — pin the testable seam for the module-load scan (the file's convention comment `:148` anticipates module-scope helpers; the file has zero export statements today); red-first evidence for both changes; independent of IC-01/IC-02/IC-04/IC-05 (disjoint files).
- **Risks**: `vi.mock` hoisting vs module-load execution order; the subset-skip nuance is recorded in the spec as unreachable for this mission's race.
- **Ownership / split hint**: `tests/unit/invariants.test.ts` only; probe + both tolerances are one concern (one file, one review surface).

### IC-04 — Staging migration

- **Purpose**: remove the race at the source — no check/resolve test stages its temp dir under the repo root (except site 7 per OD-002).
- **Relevant requirements**: FR-002, SC-002, NFR-001, NFR-003, C-002 (⊂ NFR-003), C-003 (stub-only usage; plan-squad R2-05); site-table verdicts (migrate 1/2/3/4/6/8/9/10/11; keep 5/7 with stated reasons).
- **Affected surfaces**: `tests/report/binding-cli.test.ts`, `tests/report/binding-privacy.test.ts`, `tests/report/finding-policy-cli.test.ts`, `tests/report/finding-policy-consumer.test.ts`, `tests/report/privacy.test.ts` (site 6 migrate; site 5 keep-verdict comment), `tests/report/static-projections.test.ts`, `tests/unit/soul-input-root.test.ts` (sites 9/10/11; output dirs migrate, stub at `:52` follows the root), `tests/report/rule-pack-cli.test.ts` (keep-verdict comment only).
- **Sequencing/depends-on**: independent of IC-01/IC-02/IC-03 (disjoint files); all migrations land before the NFR-002 ten-run gate.
- **Risks**: stubs must be absolute (`resolve(tmpdir(), …)`; a relative `MUSTER_SOUL_ROOT` fails by design, `soul-input.ts:10-16`); stub lifecycle (`vi.unstubAllEnvs`/`afterEach` cleanup per file convention); output-only dirs are not root-confined (`src/cli/report/options.ts:17-20`, `writer.ts:289-300`). The keep-verdict comments at sites 5/7 are in-scope documentation of the staging-location verdicts, inside NFR-003's staging zones (plan-squad R2-06; the locative reading is the author's judgment — a class-wise reading would make them a deviation needing a one-line work-log justification under the charter Exception Policy).
- **Ownership / split hint**: split by file — one WP per file (or file pair for the small ones) keeps diffs reviewable and lanes disjoint; `privacy.test.ts` owns both its site-6 migration and its site-5 comment (same owner, no shared-file protocol needed).

### IC-05 — Artifact-identity redesigns

- **Purpose**: update the assertions whose properties the migration inverts, to the documented external-identity behavior, verified against real output.
- **Relevant requirements**: NFR-004 (derived consequence of FR-002 at sites 1/9); OD-004 (site 8).
- **Affected surfaces**: `tests/report/binding-cli.test.ts` (`:92` id form; `:103-116` byte-edit stability → external behavior: id changes with content), `tests/report/binding-privacy.test.ts` (`:168-185` marker iterations → redaction properties hold while id/fingerprint change with content), `tests/report/static-projections.test.ts` (`:427`/`:431` → distinct bytes per input; the collision proof survives as "distinct bytes → distinct reports"), `tests/unit/soul-input-root.test.ts` (`:65` cwd-relative id expectation → the external-id form the report actually carries, verified against real output per NFR-004; plan-squad R2-01 — the assertion was unowned before this erratum).
- **Sequencing/depends-on**: same files as IC-04 — merged into the per-file WPs (split hint), not separate lanes; every expectation verified against real report output, not assumed (NFR-004).
- **Risks**: external id form `<layer>:external:<encoded-basename>:<sha256-of-input-bytes>` (`writer.ts:95`; in-tree examples `binding-cli.test.ts:370`, `:422`); location property lost for external inputs (`src/cli/index.ts:390-396` — qualified per plan-squad R2-04; the bare cite resolved only here, `src/core/report/index.ts` is 22 lines); site 8's redesign must preserve the test's intent (no collision between distinct inputs).
- **Ownership / split hint**: identical file ownership as IC-04 (binding-cli / binding-privacy / static-projections / soul-input-root each merge IC-04+IC-05 into one per-file WP; soul-input-root added per plan-squad R2-01).

### IC-06 — Determinism gate evidence

- **Purpose**: ten consecutive full-suite runs on the post-change tree with a per-run record for the mission PR.
- **Relevant requirements**: NFR-002, SC-003.
- **Affected surfaces**: no repository files — execution evidence; the record (per run: number, pass/fail, wall duration, commit SHA under test, environment: host, node/pnpm versions, wrapper used) goes in the mission PR.
- **Sequencing/depends-on**: after all implementation WPs are merged into the mission branch; runs sequentially under the heavy wrapper (flock + systemd-run per the Ocelle ground rules) on the operator's machine. All ten runs occur at a single commit SHA; if the branch advances during the gate, the count restarts at run 1 — a restart re-establishes the single-tree condition and is not a retry (BD-002 intact); the spec-side wording is carried by erratum (plan-squad R2-08).
- **Risks**: suite wall duration not yet measured ([INFERENCE]: offline suite of this shape runs in low minutes) — probe time records a **pre-change baseline** feeding the record schema's expectations (research.md), and run 1 of the gate produces the **official post-change number** for the PR record (plan-squad R2-09 reconciles the two documents); any red run invalidates the consecutive-run chain (no retries — a retry would mask the flake, BD-002).
- **Ownership / split hint**: orchestrator step (tasks phase lists it under operator steps, not a lane WP).