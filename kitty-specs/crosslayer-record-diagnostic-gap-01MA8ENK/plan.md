# Implementation Plan: Crosslayer record diagnostic gap

**Branch**: `dev` (planning base = merge target; `single_branch` topology) | **Date**: 2026-12-20 | **Spec**: `kitty-specs/crosslayer-record-diagnostic-gap-01MA8ENK/spec.md`
**Input**: mission spec at `9954a12` + R1 fold `ce970fd` (post-spec squad R1 folded; BD-001 resolved to option (a), DM `01MA8F37CRFTWSBFHEJRVZDWYX`); every citation re-verified on dev HEAD `f27e4b7` plus the scaffold/record commits.

## Summary

Issue #232: `crosslayer run --static-only --record` returns at the static-only early return (`src/cli/index.ts:1643-1645`) before the behavioral seam's no-eligible diagnostic (`:1659`), so the flag combination is silent while the shared `--record` help (`src/cli/memory-cassette.ts:30`, registered for memory/memory-utilization/crosslayer/sop) and the docs (`docs/sop-crosslayer-cassettes.md:17`) promise one stderr diagnostic unconditionally. BD-001 (a): extend the seam — one `noteNoRecordedExchanges` gate (`index.ts:1029-1032`) on the static-only path, AFTER successful execution, unconditional on `opts.record === true` (no cassette is constructed on that path, D6), verdict and exit code preserved, no cassette file created with or without `--force`. Plus a pin test (FR-002) and a help-vs-behaviour consistency check (FR-003), both test-level (PD-002). One WP; no dependency, recording-policy, or cassette-format change (C-001).

## Technical Context

**Language/Version**: TypeScript ^6.0.3 (strict, `tsc`), Node >=22.12.0 (`engines`), ESM (`"type": "module"`)
**Primary Dependencies**: none added — `ajv` ^8.17.1, `commander` ^15.1.0, `yaml` ^2.9.1 unchanged; supply-chain check N/A (no dependency add/upgrade/removal)
**Storage**: N/A; no cassette is constructed on the touched path (D6)
**Testing**: vitest ^5.1.2 offline suite (`pnpm test`, no network; in-process `runCli` harness in `tests/cassette/crosslayer.test.ts`); red-first evidence per NFR-002; `pnpm typecheck` + `pnpm typecheck:tests` gates
**Target Platform**: CLI (node), fully offline
**Project Type**: single package (pnpm workspace root)
**Performance Goals**: N/A — one stderr line on an explicit flag combination; no hot-path change
**Constraints**: C-001 (no recording-policy/cassette-format change; `SCHEMA_VERSION`/exchange format/digest machinery untouched); C-002 (crosslayer-run scope only — `--static-only` has its single registration at `index.ts:3123-3126`; `forceDiscipline` `src/cli/cassette-publication.ts:11`, the help-edit pin `tests/unit/cli.test.ts:1486-1505`, and the diagnostic string `index.ts:1031` never reworded); C-003 (static verdict and exit code preserved; `--static-only --replay` silence untouched, pinned at `crosslayer.test.ts:82-83`); inherited wave-1 conventions (stderr `muster: ` prefix, top-level handler `index.ts:3529-3533`; uniform exit codes `index.ts:11-14`; stdout artifact-only)
**Scale/Scope**: 3 FRs, 1 src region + 1 test file, 1 WP

## Charter Check

*Gates (AGENTS.md hard rules + charter directives + repo checks):*

- No `src/core/` file imports `src/adapters/` (AGENTS.md hard rule): the mission edits `src/cli/index.ts` and `tests/cassette/crosslayer.test.ts` only. ✓
- No secrets (AGENTS.md hard rule): the diagnostic quotes no credential; cassette content guards (`containsSecret` et al.) untouched (C-001). ✓
- One logical change per commit (AGENTS.md hard rule): the gate and its pins are one change. ✓
- Charter DIRECTIVE_001/003/010: the gate lands inside the existing extracted seam (`doCrossLayerStaticOnly`), decision rationale recorded here (PD-001..PD-003), and the implementation restores the behaviour the approved spec/help/docs already promise. ✓
- Build/test gates: `pnpm build` (tsc strict) + `pnpm test` offline green on the mission branch (NFR-001/SC-004). ✓

No violations → Complexity Tracking not filled.

## Project Structure

### Source Code (repository root)

```
src/cli/
├── index.ts              # IC-01: doCrossLayerStaticOnly :1558-1572 — opts parameter typing (PD-001)
│                         #   + record gate. Read-only anchors: noteNoRecordedExchanges :1029-1032,
│                         #   doCrossLayerRun opts type :1634, validateMemoryCassette call :1640,
│                         #   early return :1643-1645, behavioral seam :1659, ExecutionError :1569,
│                         #   doCrossLayerNoEnvEndpoint precedent :1581
└── memory-cassette.ts    # READ-ONLY: --record help :30 (the promise the consistency check pins),
                          #   MemoryCassetteOptions :19-26, validateMemoryCassette :40-47

tests/cassette/
└── crosslayer.test.ts    # IC-02: new static-only --record pin + help/behaviour consistency check.
                          #   Surviving pins: :82-83 (--static-only == --static-only --replay equality),
                          #   :107-117 (behavioral-path no-eligible substring pin)
```

**Structure Decision**: single-package layout unchanged; one src region + one test file. No `data-model.md`/`contracts/`/`quickstart.md` — the software-dev mission type lists them optional and this mission adds no data model, external contract, or user workflow surface (the CLI surface is fixed by the existing help text).

## Implementation Concern Map

> Concerns are not WPs; `/spec-kitty.tasks` translates them. Single WP here — the concerns are regions of one logical change.

### IC-01 — static-only diagnostic gate (FR-001, SC-001, C-003)

- **Purpose**: when `opts.record === true`, the `--static-only` early-return path emits `noteNoRecordedExchanges` after successful execution; the static verdict and exit code are preserved and no cassette file is created (with or without `--force`).
- **Relevant requirements**: FR-001; DQ-1 resolved (PD-001); squad ruling 3 (gate AFTER successful execution mirroring `:1659`; the error path stays silent — the `ExecutionError` throw at `:1569` precedes the gate).
- **Affected surfaces**: `src/cli/index.ts` — `doCrossLayerStaticOnly` `:1558-1572`: widen the `opts` parameter to `GlobalOpts & Pick<MemoryCassetteOptions, "record">` (PD-001; the caller at `:1644` passes an intersection that already satisfies it, typed at `:1634`); insert `if (opts.record === true) noteNoRecordedExchanges(io);` after the try/catch and before `return emitCrossLayerSummary(summary, opts, io);`. `validateMemoryCassette` stays at `:1640` — flag discipline intact (PD-001).
- **Sequencing/depends-on**: none (single WP).
- **Risks**: gate must be record-only, never `--replay` (the `:82-83` equality pin covers `--static-only --replay`); no `hasTape()` clause (D6 — no cassette exists on this path); `emitCrossLayerSummary`'s return untouched (exit codes preserved).

### IC-02 — pin + consistency check (FR-002, FR-003, SC-002, SC-003, NFR-002)

- **Purpose**: red-first pin for the fixed behaviour, plus a consistency check tying the help promise to the behaviour actually emitted on both paths, red on planted drift.
- **Relevant requirements**: FR-002; FR-003 (mechanism resolved PD-002); squad ruling 2 (the consistency check pins the FULL diagnostic string itself — `muster: --record found no eligible cases; no exchanges were recorded`).
- **Affected surfaces**: `tests/cassette/crosslayer.test.ts` — new tests extending the suite's `cli()` pin style: (1) `--static-only --cassette <dir> --record` (and the `--force` variant) → exit 0, verdict JSON unchanged, stderr contains the full diagnostic string, and no `recording` entry under the temp root; (2) consistency: `crosslayer run --help` stdout contains the `--record` promise clause (`memory-cassette.ts:30`), and both paths — static-only and behavioral zero-eligible (the `:107-117` scenario) — emit the full string.
- **Sequencing/depends-on**: within WP01, after IC-01 (the pin is red pre-fix by design).
- **Risks**: `:82-83` and `:107-117` keep passing untouched (SC-002); the help surfaces are read-only — the consistency check pins them, never edits them (`forceDescription`/`forceDiscipline` and the help sentence stay byte-identical, C-002).

### IC-03 — preservation invariants (NFR-001, C-001/C-002, SC-004) — cross-cutting verification concern, no code of its own

- **Purpose**: the #228-pinned surfaces and the offline suite survive the change.
- **Relevant requirements**: NFR-001; C-001; C-002; SC-004.
- **Affected surfaces** (verification, read-only): `src/cli/cassette-publication.ts:11`, `tests/unit/cli.test.ts:1486-1505`, the diagnostic string `src/cli/index.ts:1031`, `tests/cassette/crosslayer.test.ts:82-83`/`:107-117`, the legacy byte-golden corpus `tests/report/fixtures/legacy-expected.json` via `tests/report/legacy-compatibility.test.ts` (rows `crosslayer-static`/`-fallback`/`-alias`/`-both`; squad R1 finding, 2026-12-20); full `pnpm test` + `pnpm typecheck` + `pnpm typecheck:tests` at the mission gate.
- **Sequencing/depends-on**: gates the WP review.
- **Risks**: any pin break beyond the listed set is a stop condition — re-open before proceeding.

## Work Packages

| WP | Title (one line) | owned_files | depends |
|---|---|---|---|
| WP01 | Static-only record diagnostic: `noteNoRecordedExchanges` gate on the `--static-only` early return + pin test + help/behaviour consistency check (FR-001/FR-002/FR-003) | `src/cli/index.ts`; `tests/cassette/crosslayer.test.ts` | — |

Single WP (`single_branch` topology; one logical change per AGENTS.md; the fix and its proofs live in the same two files, so disjointness is trivial). Model routing per the Ocelle ground rules, recorded in the tasks frontmatter at the tasks stage: implementation **sonnet** (well-specified — BD-001 resolved, placement and typing ruled here); WP review **opus** (every WP review); R1 squad lenses **sonnet**; plan author opus per the standing table (this plan).

**Requirement coverage**: FR-001→WP01/IC-01; FR-002→WP01/IC-02; FR-003→WP01/IC-02; NFR-001→IC-03; NFR-002→IC-02; C-001→IC-03; C-002→IC-02/IC-03; C-003→IC-01; SC-001→IC-01; SC-002→IC-02; SC-003→IC-02; SC-004→IC-03.

## Plan decisions

- **PD-001 (DQ-1 — gate typing)** — Resolved: widen `doCrossLayerStaticOnly`'s `opts` parameter to `GlobalOpts & Pick<MemoryCassetteOptions, "record">`, the narrowest intersection exposing exactly the field the gate reads. In-file precedent: `doCrossLayerNoEnvEndpoint` `:1581` (`opts: GlobalOpts & MemoryCassetteOptions`); the `Pick` narrows the precedent shape to what this seam consumes. `validateMemoryCassette`'s flag discipline (`memory-cassette.ts:40-47`) is unaffected: it runs at `doCrossLayerRun :1640` on the full opts before dispatch, and the caller's type at `:1634` already satisfies the widened parameter (no call-site change). No `hasTape()` condition — D6: the path constructs no cassette, so the gate is unconditional on `opts.record === true`; the behavioral gate's tape clause (`:1659`) has no static-only counterpart.
- **PD-002 (DQ-2 — consistency-check mechanism)** — Resolved: test-level pins in `tests/cassette/crosslayer.test.ts`, not a `scripts/` gate. Evidence: (1) the repo's help-pin idiom is already test-level — `tests/unit/cli.test.ts:1486-1505` (F-06/SC-003) runs `--help` and `toContain`s the pinned description; (2) `scripts/check-rubric-citations.mjs` is scoped to `docs/rubric/*.md` citation resolution with a documented fixed-shape grammar — the promise lives in `src/cli/memory-cassette.ts:30`, outside its scan root, and a new script would add infrastructure where vitest already exercises the real CLI in-process; (3) a test-level pin covers both promise surfaces (help text + behaviour on both paths) inside the offline suite (NFR-001). The check pins the FULL string `muster: --record found no eligible cases; no exchanges were recorded` (squad ruling 2). BD-001 landed option (a), so the DQ-2 carve-out distortion concern for the other three registered commands does not arise — the shared help string is untouched.
- **PD-003 (DQ-3 — record-only disposition)** — Resolved: no `docs/rubric/recorded-gaps.md` edit in this mission. The `--static-only --replay` silence and the wording wrinkle (the static-only filter at `:1567` excludes behavioral cases without judging eligibility, so `--static-only --record` on a manifest WITH behavioral cases prints "found no eligible cases" although eligible cases existed and were filtered) stay recorded as observations — spec D6, C-003, and the DQ-3 wrinkle. C-002 byte-pins the string (no reword) and the promise's verdict/exit/no-cassette clause still holds. An RG entry is a docs-surface change outside every FR here; if the operator wants it tracked, a follow-up issue/mission owns it.

## Red-first evidence plan

Commands run offline (`pnpm build` first; `pnpm dev` = tsx, or the vitest in-process harness). Current output captured BEFORE the fix; tests written to fail on it; then the fix; then green.

1. **Pre-fix capture (WP01 red phase)** — build a static-only manifest fixture in the temp root; run `crosslayer run <manifest> --static-only --cassette <dir> --record` → today: summary on stdout, exit 0, stderr EMPTY (D1). Capture the output. Red test: `expect(stderr).toContain("muster: --record found no eligible cases; no exchanges were recorded")` fails pre-fix; `readdirSync(root)` holds no `recording` entry before and after the fix.
2. **Consistency-check plants (SC-003)** — post-fix: (a) temporarily reword the `--record` help promise (`memory-cassette.ts:30`) → the help-pin assertion goes red; (b) temporarily remove the static-only gate → the consistency test's static-only behaviour assertion goes red; (c) temporarily remove the behavioral seam call (`index.ts:1659`) → the consistency test's behavioral-leg full-string assertion goes red (squad post-tasks R1 finding, 2026-12-20). Restore all three; the red captures are WP evidence, never committed.
3. **Green gate (SC-004)** — `pnpm test` + `pnpm typecheck` + `pnpm typecheck:tests`; untouched-pin set green: `crosslayer.test.ts:82-83`, `:107-117`, `cli.test.ts:1486-1505`.

Failure signatures: pre-fix stderr empty where the help promises a diagnostic; plant (a) red on the help `toContain`; plant (b) red on the static-only stderr `toContain`.

## Pins

- **Base**: mission branch off `dev` @ `f27e4b7` (code base; planning artifacts on `59201ef`+). Implement from `origin/dev`, never the stale local dev checkout (squad operational note 5, `reviews/spec.squad.md`). Anchors are regions plus quoted strings, not line numbers — the drift precedent is real (the issue cites `:1637-1639`; HEAD carries `:1643-1645`); re-verify anchors at implement time.
- **Toolchain**: node >=22.12.0; pnpm 10.27.0 (`packageManager`); TypeScript ^6.0.3; vitest ^5.1.2; commander ^15.1.0; yaml ^2.9.1; ajv ^8.17.1 — all unchanged. No dependencies added → no supply-chain check required.
- **Untouched pins (verification only)**: `tests/cassette/crosslayer.test.ts:82-83` and `:107-117`; `tests/unit/cli.test.ts:1486-1505`; `src/cli/cassette-publication.ts:11`; the diagnostic string `src/cli/index.ts:1031`; the help sentence `src/cli/memory-cassette.ts:30` (read-only — pinned by the consistency check, never edited); the legacy byte-golden corpus `tests/report/fixtures/legacy-expected.json` (rows `crosslayer-static`/`-fallback`/`-alias`/`-both` — no row passes `--record`, gate dormant).

## Research & risks

**Research**: no Phase-0 probe needed — DQ-1/DQ-2 resolved with in-repo evidence (PD-001/PD-002), DQ-3 dispositioned record-only (PD-003); every anchor re-verified by direct read on the plan date 2026-12-20 (function signatures, gate idioms at `:1106`/`:1659`/`:1748`/`:2445`/`:2627`, test pins, help registration).

**Risks**:

1. **Line drift on dev** — anchors cited as regions with quoted strings; re-verify at implement time (the issue's own citations already drifted once).
2. **Pin survival** — the `:82-83` equality pin covers `--static-only --replay`; the gate is record-only, so replay stays silent (C-003). Any break beyond the untouched-pin list is a stop condition (IC-03).
3. **Wording wrinkle (DQ-3)** — on a manifest WITH behavioral cases the diagnostic says "found no eligible cases" although eligible cases were filtered, not ineligible; C-002 byte-pins the string (no reword) and the promise's verdict/exit/no-cassette clause still holds. Recorded, not fixed (PD-003).
4. **CHANGELOG** — the existing `## Unreleased` entry (#228) already documents the crosslayer no-eligible diagnostic as shipped behaviour ("crosslayer run ... now explains a record request that finds no eligible cases"); this fix makes the code match the published promise, so no new CHANGELOG entry and no docs surface changes (the spec lists none; C-001/C-002 scope).

**Contradictions found at plan time**: none material. One lint note: the spec's DQ-1 heading carries a sub-requirement label that `spec-kitty` does not recognise as declared (`requirement_id_warnings` at scaffold time); this plan tracks the question as DQ-1/PD-001 under FR-001 and leaves the spec text untouched (post-squad artifacts are not re-edited in the plan phase).