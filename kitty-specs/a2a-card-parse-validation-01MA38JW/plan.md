# Implementation Plan: A2A card parse validation (M51, issue #233)

**Branch**: `kitty/mission-a2a-card-parse-validation-01MA38JW` | **Date**: 2026-12-18 | **Spec**: [spec.md](./spec.md)
**Input**: Mission specification from `kitty-specs/a2a-card-parse-validation-01MA38JW/spec.md` (R6 PASS squad record: `reviews/spec.squad.md`)
**Authoring deviation**: ground rules name Opus for the plan author; this harness's agent pool runs spark/Qwen4-35B-A3B:high. Deviation recorded per ground rules (same deviation class as the spec-phase squad record).

**Branch contract**: current branch at plan start `kitty/mission-a2a-card-parse-validation-01MA38JW`; planning/base branch is the same mission branch; merge target `dev` (meta.json `target_branch`), reached by pull request; the mission branch matches the intended planning target. This plan's PR is independent of M52/M55 and must resolve on `dev` before release programme #204 merges PR #203 (dev→main).

## Summary

Close QA3-003: an unreadable Agent Card (empty, malformed/truncated, or non-object top level) must fail its static case with a safe diagnostic instead of silently passing. Mechanism: an explicit discriminated parse result at the adapter boundary (OQ-13 bound; PD-1), classified as the existing input-error (`erroredResult`) bucket on the suite path and guarded explicitly on the single-file CLI path (PD-2), with three distinct diagnostic reason classes (PD-3), a new published a2a rubric document + index entry (M-07 option (a), PD-8), and an offline packaged-CLI aggregation regression on new fixtures that leave every existing pin untouched (PD-6).

## Technical Context

**Language/Version**: TypeScript on Node 22 LTS, pnpm workspace, single package (charter Languages/Frameworks; `AGENTS.md:9-16`)
**Primary Dependencies**: none added — existing stack only (`yaml`, Ajv, commander, Vitest; `@vitest/coverage-v8` for coverage upload). No dependency decision arises (supply-chain checklist vacuous; recorded in research.md).
**Storage**: N/A — repository files only (src, tests, fixtures, docs)
**Testing**: Vitest (`pnpm test`); strict type-check (`pnpm typecheck`, `pnpm typecheck:tests`); build (`pnpm build`) — the commands named in `AGENTS.md:11-16` and the charter quality gates
**Target Platform**: Linux (Fedora) developer environment; GitHub Actions `ubuntu-latest` CI; CLI + CI exit codes are the product surface
**Project Type**: single-package TypeScript repository (conformance test harness)
**Performance Goals**: full static fixture suite < 10 s, single-file static check < 5 s (charter Performance Targets); the regression adds only offline file I/O
**Constraints**: static path fully offline and byte-stable deterministic (canonical output ordering, RFC 8785 `canonicalJson`); parser non-throwing contract preserved for transport/request-plan (C-003); scope = static Agent Card input handling only (C-002); SonarCloud new-code coverage ≥ 80% blocks merge (charter Quality Gates)
**Scale/Scope**: ~3 source files edited (`card.ts`, `adapters/a2a/index.ts`, `cli/index.ts`), ~4 new/updated test files, ~7 new fixture files, 1 new rubric document + 1 index row

## Charter Check

Charter present at `.kittify/charter/charter.md`.

- **Cite-a-normative-source rule**: satisfied by the mission's own output — the new a2a rubric (PD-8) is the normative source the parse-failure diagnostic cites (FR-005, M-07 option (a)).
- **Byte-stable deterministic static path**: unchanged for well-formed cards (lint path untouched, FR-003 ratchet); the new diagnostic string is a fixed message per reason class + fixture path — no Date, no random, no localeCompare.
- **Offline guarantee**: the regression makes 0 endpoint calls (NFR-002, SC-005); fixtures are new files under `tests/fixtures/a2a/`.
- **Quality gates**: `pnpm build` (tsc strict), `pnpm test` green including all fixture suites, SonarCloud gate with ≥ 80% new-code coverage → new branches in PD-1/PD-2/PD-3/PD-7 each get unit coverage in the ICs below.
- **Conventional Commits / release scopes**: implementation commits follow the repo's existing scope convention for the a2a adapter; no release-pipeline change.
- **No conflict found.** Post-design re-check after Phase 1: no new gaps.

## Phase 0 and Phase 1 outputs

- `research.md`: extended (not replaced) with plan-phase decisions D4–D9 resolving OQ-2…OQ-7, supply-chain note, adversarial-evidence disposition.
- `data-model.md`: entities, invariants, case lifecycle.
- `contracts/a2a-card-parse.md`: the boundary function contract, result shapes, and exit-code mapping.
- `quickstart.md`: reviewer reproduction steps.
- `occurrence_map.yaml`: not applicable — this mission is not a bulk edit (no `change_mode` in meta.json; no cross-file rename/migration).

## Project Structure

### Documentation (this mission)

```
kitty-specs/a2a-card-parse-validation-01MA38JW/
├── spec.md                          # committed, R6 PASS
├── plan.md                          # this file
├── research.md                      # extended with plan-phase decisions D4–D9
├── data-model.md                    # Phase 1 output
├── contracts/a2a-card-parse.md      # Phase 1 output
├── quickstart.md                    # Phase 1 output
├── decisions/                       # DM records (BD-1, BD-2, M-07)
├── reviews/spec.squad.md            # spec squad record (R6 PASS)
└── tasks.md                         # produced by /spec-kitty.tasks — NOT by this command
```

### Source Code (repository root)

```
src/adapters/a2a/card.ts             # PD-1: parseAgentCardResult boundary + emptyCard unchanged
src/adapters/a2a/index.ts            # PD-2: gradeStaticLintCase consumes the parse result
src/cli/index.ts                     # PD-2/PD-7: single-file guard + human formatter diagnostic
docs/rubric/a2a-card-input.md        # PD-8: new rubric (FR-005)
docs/rubric/index.md                 # PD-8: index row (sanctioned mechanism)
tests/a2a/card.test.ts               # parser pins updated/extended (IC-01)
tests/a2a/invalid-card.test.ts       # new: grader input-error tests (IC-02)
tests/a2a/cli-surfaces.test.ts       # new: single-file guard + human formatter tests (IC-03)
tests/a2a/aggregation-invalid-card.test.ts  # new: packaged-CLI standalone + mixed manifests (IC-04)
tests/fixtures/a2a/cards/            # new card fixtures: empty, truncated, null, array, scalar
tests/fixtures/a2a/manifest.invalid-card.json      # new: standalone invalid-input manifest
tests/fixtures/a2a/manifest.mixed-invalid.json     # new: invalid case + valid sibling
```

**Structure Decision**: no new modules or directories. The change stays inside the existing a2a adapter boundary (`src/adapters/a2a/`), the CLI surface (`src/cli/index.ts`), the fixture area (`tests/fixtures/a2a/`), and the published rubric area (`docs/rubric/`) — locality per DIRECTIVE_024.

## Planning decisions

- **PD-1 (parse mechanism; OQ-2; OQ-13 bound)**: new exported `parseAgentCardResult(rawJson: string, discoveredFrom: string): AgentCardParseResult` in `src/adapters/a2a/card.ts`, where `AgentCardParseResult = { status: "parsed"; card: AgentCard } | { status: "invalid-input"; reason: "empty-file" | "malformed-json" | "non-object-top-level"; discoveredFrom: string; raw: unknown }`. `parseAgentCard` (`card.ts:180-211`) delegates to it and keeps its exact current observable behavior (non-throwing; `emptyCard` fallback at `card.ts:182-188`, `card.ts:190-192`; shape `card.ts:124-134`) so `transport.ts:109` and `request-plan.ts:255` are untouched (C-003). Rejected alternatives: a parse-status field on `AgentCard` (pollutes the type and the JWS `card.raw` path, `signature.ts:121`); a synthesized finding alone (cannot pre-empt lint and conflates input-error with lint class at the boundary). Note: readable-but-minimal objects (`{}`) stay `status:"parsed"` — deep card-schema validation remains delegated to a2a-tck (spec Edge Cases; out of scope). The diagnostic string builder is exported from `src/adapters/a2a/card.ts` (e.g. `formatInvalidCardDiagnostic(reason, discoveredFrom)`), consumed by `gradeStaticLintCase` (IC-02) and the single-file guard (IC-03) — 'same string as the suite path' is then structural; no new lane edge, since card.ts is IC-01's file and a declared dependency of both IC-02 and IC-03.
- **PD-2 (classification bucket; OQ-3)**: suite path — `gradeStaticLintCase` (`src/adapters/a2a/index.ts:112-169`) calls `parseAgentCardResult` at the current parse site (`index.ts:126`); on `invalid-input` it returns `erroredResult(kase, diagnostic)` (`index.ts:381-391`) before any lint step. This bucket is intrinsically never inverted by control (`applyControlInversion` returns errored unchanged, `index.ts:346-361`), counts into `failed` (`index.ts:630`) → exit 1, and `detail.error` is already projected (`src/cli/report/static.ts:608-629`). Single-file path — `src/cli/index.ts:546-554` sees only `report.ok`, so it gets an explicit invalid-input guard before `a2aLintCard` (`index.ts:550`): print the diagnostic as a human line on stdout via `io.outLine` (same channel as the serialized report today), produce no lint report, and capture no report projection for the invalid card; then `return 1`. Rejected alternative: finding-based error severity — it inverts on `control:true` cases without an explicit guard (the OQ-3 asymmetry recorded at research.md:116-122) and would churn `lintCard` (`lint.ts:134-179`) for well-formed cards. The file-read-failure guard (`index.ts:117-122`) is preserved as the pre-existing sibling failure class.
- **PD-3 (diagnostic subclasses; OQ-4)**: three reason classes — `empty-file` (content empty or whitespace-only), `malformed-json` (`JSON.parse` throws), `non-object-top-level` (parsed value is `null`, an array, or a scalar). The diagnostic message names the class, carries the fixture path, and cites the rubric path (`docs/rubric/a2a-card-input.md`); it is present in human output (PD-7) and structured results (`detail.error`). Deterministic: fixed strings only.
- **PD-4 (signed-case interaction; OQ-5)**: pre-empt — an invalid-input case never reaches `lintCard`/JWS; `signed.expectVerified` on an unparseable card yields the input-error result, not a signature finding. The accidental guard at `lint.ts:164-169` is untouched (C-002).
- **PD-5 (planner parity; OQ-6)**: `src/cli/request-plan.ts:255` is explicitly out of scope per C-002 — planning behavior preserved byte-for-byte; no change, no new test obligation beyond the existing suite staying green.
- **PD-6 (regression fixtures; OQ-7)**: new offline fixtures only. Existing `tests/fixtures/a2a/manifest.json` and `manifest.controls.json` are NOT modified — their pins (`tests/a2a/manifest.test.ts:78-86` totalCases identity, `:111-121` `failed:0` → exit 0, `:133-146` skipped-never-failed; `tests/a2a/control-errored.test.ts:113-118` errored-control behavior) must stay green untouched. New manifests: `manifest.invalid-card.json` (invalid-input cases only) and `manifest.mixed-invalid.json` (one invalid-input case + a valid sibling reusing `cards/valid.json`), both `gradingClass: "static-lint"`, no endpoint required.
- **PD-7 (human-output extension; NFR-001)**: `formatA2aSummaryHuman` (`src/cli/index.ts:1993-2017`) renders only `PASS/FAIL/SKIP <id>: <description>`; extend the FAIL branch to append the case's `detail.error` when present (e.g. `FAIL <id>: <description> — <error>`) — this also applies to the pre-existing file-read-failure class (its `detail.error` is already present, index.ts:121); its human FAIL line gains the same suffix, and no pin asserts that line (manifest.test.ts:665,699 are structured `toContain` pins). `--json` already carries `detail`. Zero-control summary lines stay byte-identical (existing IC-05 contract, `cli/index.ts:1996-2005`).
- **PD-8 (rubric; M-07 option (a), DM `01MA4K8XSAYR6RP7K87H2S7AWG`)**: author a NEW published rubric `docs/rubric/a2a-card-input.md` (what counts as a readable Agent Card, the three failure classes, the diagnostic and its surfaces, the exit-code mapping) and add its row to `docs/rubric/index.md` via the sanctioned index mechanism; run `node scripts/check-rubric-citations.mjs` and keep it clean. **Do NOT assume RG-006 closure** — RG-006 (`docs/rubric/recorded-gaps.md:74-82`) lists tools/memory/heartbeat/crosslayer with status accepted-tradeoff; a2a is not among them. This is a new gap closure, docs-only, and `recorded-gaps.md` is not edited. FR-005 wording stays as written.

## Traceability (spec → plan)

| Spec item | Plan coverage |
|---|---|
| FR-001 (unreadable cards fail static grading) | PD-1, PD-2, PD-3; IC-01, IC-02, IC-03 |
| FR-002 (non-object top-level rejected) | PD-1 (`non-object-top-level` reason), PD-3; IC-01, IC-04 |
| FR-003 (well-formed cards keep full checks) | ratchet: lint path untouched (PD-4, C-002); IC-02/IC-04 keep existing well-formed fixtures green (SC-004) |
| FR-004 (verdicts agree across surfaces) | PD-2 (suite + single-file), PD-7 (human output), existing projection `static.ts:260,608-629`; IC-03, IC-04 |
| FR-005 (rubric documents diagnostic + exit code) | PD-8; IC-05 |
| NFR-001 (safe legible diagnostic, both surfaces) | PD-3, PD-7; IC-01 (message), IC-03 (human), IC-02 (structured) |
| NFR-002 (offline, deterministic, < 10 s) | PD-6 (new offline fixtures); IC-04 |
| C-001 (offline regression, suite green) | PD-6; IC-04 |
| C-002 (scope boundary: transport/signature/controls preserved) | PD-4, PD-5; `transport.ts:109`, `lint.ts:164-169`, `index.ts:346-361` untouched |
| C-003 (non-throwing parser contract preserved) | PD-1 (`parseAgentCard` behavior byte-identical); IC-01 pins |
| SC-001 (0% invalid cases passed/skipped) | IC-02, IC-04 tests |
| SC-002 (full offline suite passes) | all ICs; `pnpm test` |
| SC-003 (surfaces agree, standalone + mixed) | IC-03, IC-04 |
| SC-004 (well-formed fixtures keep verdicts) | IC-02 ratchet assertion; existing `tests/a2a/manifest.test.ts` untouched |
| SC-005 (0 endpoint calls) | PD-6; IC-04 |
| OQ-2…OQ-7 | research.md D4–D9 |
| M-07 carried item | PD-8 (no RG-006 closure assumed) |
| US-1…US-5 (user stories) | via FR/NFR rows: US-1→FR-001 (PD-1, PD-2, PD-3; IC-01, IC-02, IC-03 — single-file scenario 3 pinned by IC-03), US-2→FR-002 (PD-1, PD-3; IC-01, IC-04), US-3→FR-003 (PD-4 ratchet, C-002; IC-02, IC-04), US-4→FR-004 (PD-2, PD-7; IC-03, IC-04; scenario 3 rubric→FR-005/PD-8/IC-05), US-5→NFR-002/C-001 (PD-6; IC-04) |
| OQ-13 (bound: explicit parse result at the adapter boundary) | PD-1 (mechanism), PD-2 (bucket); bound in spec — not relitigated |

## Complexity Tracking

No charter violations. One recorded deviation: model routing (spark/Qwen4-35B-A3B:high instead of the ground-rules-named Opus plan author) — harness pool constraint, recorded in the header per ground rules.

## Implementation Concern Map

*Concerns, not work packages: `/spec-kitty.tasks` decides the WP split. Owned-files sets below are disjoint by construction (≤ 26 lanes available; this mission needs 5).*

| ID | Concern | Owns (files) | Depends on | Split hint |
| --- | --- | --- | --- | --- |
| IC-01 | Boundary parse result: `parseAgentCardResult` + reason classes (PD-1, PD-3) and parser pin updates/additions; `parseAgentCard` behavior byte-identical (C-003). TDD: update the `emptyCard`-shape pins at `tests/a2a/card.test.ts:74-94,126-145` only where the plan's mechanism changes that surface, keep the non-throwing pins green; the diagnostic builder's unit tests (`formatInvalidCardDiagnostic`, PD-1) are added here. | `src/adapters/a2a/card.ts`, `tests/a2a/card.test.ts` | none | one unit: one file pair |
| IC-02 | Suite grader consumes the parse result → `erroredResult` input-error (PD-2 suite half, PD-4); well-formed path untouched (FR-003 ratchet assertion in the new test file). | `src/adapters/a2a/index.ts`, `tests/a2a/invalid-card.test.ts` | IC-01 | one unit |
| IC-03 | CLI surfaces: single-file invalid-input guard + human formatter diagnostic (PD-2 single-file half, PD-7); exit 1 on unparseable single file (US-1 scenario 3). | `src/cli/index.ts`, `tests/a2a/cli-surfaces.test.ts` | IC-01 | one unit |
| IC-04 | Offline regression fixtures + packaged-CLI aggregation: standalone + mixed manifests, zero endpoint calls, existing pins untouched (PD-6, SC-001/003/005, C-001). | `tests/fixtures/a2a/cards/` (new files only), `tests/fixtures/a2a/manifest.invalid-card.json`, `tests/fixtures/a2a/manifest.mixed-invalid.json`, `tests/a2a/aggregation-invalid-card.test.ts` | IC-01, IC-02, IC-03 | one unit; may split fixtures vs test if tasks phase prefers |
| IC-05 | Published a2a rubric + index row (PD-8, FR-005); diagnostic wording finalized by then; `scripts/check-rubric-citations.mjs` clean. | `docs/rubric/a2a-card-input.md`, `docs/rubric/index.md` | IC-01 (wording) | docs-only, independent lane |

**Cross-cutting acceptance (checked at WP review and re-run by the orchestrator before merge)**: `pnpm build`; `pnpm typecheck`; `pnpm typecheck:tests`; `pnpm test` (full suite green, offline); `node scripts/check-rubric-citations.mjs`; manual CLI checks from `quickstart.md` (single-file exit 1 + diagnostic; `a2a run` on both new manifests exit 1 with agreeing surfaces); SonarCloud new-code coverage ≥ 80% on the new branches.

**Out of scope (restated)**: live transport semantics, signature policy, control-case semantics, request planner, deep card-schema validation for readable-but-minimal objects, `recorded-gaps.md` edits, RG-006 closure.

## Verification

See `quickstart.md` for the exact reproduction commands. Gate order per WP: unit tests first (fast feedback), then full suite once per landing (no parallel duplicate runs).