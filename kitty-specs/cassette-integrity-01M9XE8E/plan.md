# Implementation Plan: Cassette Integrity (M43, muster#211)

**Branch**: `kitty/mission-cassette-integrity-01M9XE8E` | **Date**: 2026-12-15 | **Spec**: [spec.md](./spec.md)
**Input**: Mission specification from `kitty-specs/cassette-integrity-01M9XE8E/spec.md` (R4-revised, post-spec squad R6 PASS).

All planning questions were settled by operator decisions BD-1..BD-5 before planning (see spec.md "Binding decisions" and [research.md](./research.md)); `spec-kitty plan` ran non-interactively. The three auto-generated plan-flow DM stubs (plan.approach / plan.risks / plan.dependencies — empty options and answers, "owner deferred during plan interview") remain `deferred` in the ledger; their questions were superseded before planning, and they are sentinel-marked below for `decision verify` hygiene. None touches a BD slot.

[NEEDS CLARIFICATION: plan-interview stub — approach question superseded by BD-1..BD-5] <!-- decision_id: 01M9XJY170S2DK4V0EJ72YX589 -->
[NEEDS CLARIFICATION: plan-interview stub — risks question superseded by the plan-phase risk table] <!-- decision_id: 01M9XJY1JZ2QQXVJ7159RA8V10 -->
[NEEDS CLARIFICATION: plan-interview stub — dependencies question settled by the mission brief] <!-- decision_id: 01M9XJY1ZWD93XAPDN2R80KBTY -->

## Summary

Give replayed cassettes checked integrity semantics (BD-1 = model (b)+(c)): every recorded exchange gains an `exchangeDigest` (sha256 over `canonicalJson(exchange \ {durationMs, exchangeDigest})`, BD-5 — the digest field itself excluded so stamp and verify agree), stamped at the four writer choke points and verified at case-load on all three load seam families (BD-4); `SCHEMA_VERSION` bumps to `"2"` with one-way v1 rejection; every cassette load/validation failure becomes a typed cassette error mapped to a clean exit-2 message; the 23 cassette fixtures migrate via a tsx script; the existing report binding (role `cassette`) is pinned with a test; and `docs/guides/cassette-format.md` gains a precise threat-model section. Fail-fast typed abort at suite load — no per-case integrity routing (P-3).

## Technical Context

**Language/Version**: TypeScript on Node 22 LTS, pnpm single package (charter).
**Primary Dependencies**: none new — `node:crypto` sha256, existing `canonicalJson` (`src/core/canonical-json.ts`), existing tsx ^4.21.0 for the migration script (P-5, P-7).
**Storage**: cassette files on disk (`fixtures/cassettes/`: 16 case files + 7 suite indexes; 7 sibling non-cassette JSONs untouched).
**Testing**: Vitest; new-code coverage ≥80% (charter Quality Gates); red-first tests for every behavior change (SC-001); `rigged-case.json` non-vacuity stub stays green.
**Target Platform**: Linux CLI + CI (GitHub Actions ubuntu-latest); CLI exit codes are the product surface (charter).
**Project Type**: single package (`src/core`, `src/cli`, `src/adapters`, `tests`, `scripts`, `fixtures`, `docs`).
**Performance Goals**: NFR-002 — O(exchange size) sha256 per exchange at load; no added I/O.
**Constraints**: core/adapters boundary (C-005, guarded by `tests/unit/invariants.test.ts` NI-002); no secrets in repo (digest inputs are exchange content; provenance hostname-only); errored run = failed run everywhere, never skipped (charter Testing Standards); no signatures/key management (C-002).
**Scale/Scope**: 3 load seam families, 7 CLI surfaces, 4 writer choke points, 18 enumerated leak sites (16 plain-Error + 2 SyntaxError), 23 fixture files, 1 guide section.

## Charter Check

*GATE: passed pre-research and re-checked post-design.*

- **Testing Standards** — Vitest; fixture suites are the acceptance surface; "an errored run counts as a failed run everywhere — never skipped, never retried" matches digest-mismatch → typed error → failed run (never skipped). "Every judge-backed grader ships with a rigged-impossible control case" — `fixtures/cassettes/discrimination-control/rigged-case.json` keeps its rigged content through migration; its replay still fails the graders (spec Edge). PASS.
- **Quality Gates** — strict tsc, full Vitest suite, SonarCloud new-code coverage ≥80%: new code (digest helper, typed errors, seam wiring, migration script effects) is test-covered via SC-001; no implementation before spec/plan/tasks lock — this mission is in the gate. PASS.
- **Deployment Constraints** — no credentials in repo; digest covers exchange content only, provenance stays hostname-only; no hosted service. PASS.
- **Repo hard rules** — no `src/core/` → `src/adapters/` import (C-005); digest helper lives in `src/core/cassette/`; seams in `src/cli/` import core. PASS.

## Project Structure

### Documentation (this mission)

```
kitty-specs/cassette-integrity-01M9XE8E/
├── spec.md              # R4-revised, squad R6 PASS
├── research.md          # probes P-1..P-7
├── plan.md              # this file
├── data-model.md        # v2 schema + typed error shapes
├── quickstart.md        # migrate + verify commands
├── contracts/
│   └── cassette-v2.md   # on-disk contract change
├── reviews/
│   └── spec.squad.md    # R1-R6 record
└── tasks.md             # Phase 2 output
```

### Source Code (repository root)

```
src/core/cassette/
├── digest.ts            # NEW: computeExchangeDigest + verifyExchangeDigest
├── errors.ts            # NEW classes: CassetteIntegrityError (+ reason union)
├── types.ts             # SCHEMA_VERSION "1"→"2"; exchange gains exchangeDigest
├── store.ts             # typed version/shape/digest checks after the read try/catch
├── client.ts            # unchanged (C-001 keying untouched)
├── hash.ts              # unchanged (C-001)
├── index.ts             # public barrel — exports CassetteIntegrityError (WP01) + digest API (WP02)
src/cli/
├── index.ts             # top-catch maps CassetteIntegrityError → clean exit-2 message
├── memory-cassette.ts   # guards/leaks → typed errors; finish()/publishEntry stamp digest
├── skill-heartbeat-cassette.ts  # same
├── sop-crosslayer-cassette.ts   # wraps MemoryCassette — inherits, no edit unless types force
scripts/
└── migrate-cassettes-v2.mts     # NEW: in-place digest add + version bump (tsx)
fixtures/cassettes/              # 23 files migrated (16 cases + 7 indexes)
tests/cassette/                  # tamper/corruption/version/digest tests + binding assertion
docs/guides/cassette-format.md   # integrity section
```

**Structure Decision**: single package; one shared core digest helper consumed by all three seams (no per-seam duplication); migration script follows the `scripts/*.mts` + tsx precedent (P-5).

## Complexity Tracking

No charter violations — Complexity Tracking left empty by design.

## Implementation Concern Map

### IC-01 — Exchange digest helper (core)

- **Purpose**: single canonical digest computation/verification for all seams; keeps C-003 (no second canonicalization).
- **Relevant requirements**: FR-002, FR-003, NFR-001, NFR-002, C-003.
- **Affected surfaces**: `src/core/cassette/digest.ts` (new), `src/core/cassette/types.ts`.
- **Sequencing/depends-on**: none (first code concern).
- **Risks**: digest must exclude `durationMs` and `exchangeDigest` exactly (P-1; R2-1 — a self-referencing input fails every load); store.ts checks go after the read try/catch (which wraps only the read); the real swallowers are heartbeat `readOptional` and memory `optionalFile`, which must rethrow typed errors (R2-4).

### IC-02 — Typed cassette errors + CLI mapping

- **Purpose**: every enumerated corruption/version/digest/shape/io failure becomes a typed error with a clean exit-2 message; no "unexpected error" leaks.
- **Relevant requirements**: FR-001, FR-005, C-006, US2.
- **Affected surfaces**: `src/core/cassette/errors.ts`, `src/cli/index.ts` (top catch `~:3508-3510`), `src/cli/memory-cassette.ts`, `src/cli/skill-heartbeat-cassette.ts`.
- **Sequencing/depends-on**: none; IC-03 consumes its error class.
- **Risks**: the full leak family is enumerated in FR-001 (18 sites; R5 folded `:82` + the "Ambiguous cassette case identity" pair); missing one leaves an "unexpected error" path. The top-catch `instanceof` branch serves the behave/store seam; memory/heartbeat keep their `ExecutionError` wrapping (message preserved, command-prefixed) — the exit-2 + clean-message outcome holds on every path (R2-5).

### IC-03 — Seam wiring: stamp + verify + version bump

- **Purpose**: all four writer choke points stamp `exchangeDigest` (`writeCassetteCase`, `MemoryCassette.finish()`, `publishEntry`, heartbeat stamp site — the capped-behave publish path calls neither `writeCassetteCase` nor `finish()`, R2-3/NEW-2); all three load seam families verify at case-load (fail-fast), enforce the typed version check, and reject unknown fields (new v2 behavior, R2-2).
- **Relevant requirements**: FR-002, FR-003, FR-005, NFR-003, C-006.
- **Affected surfaces**: `src/core/cassette/store.ts`, `src/cli/memory-cassette.ts`, `src/cli/skill-heartbeat-cassette.ts` (+ `sop-crosslayer-cassette.ts` only if types force).
- **Sequencing/depends-on**: IC-01 (helper), IC-02 (error class).
- **Risks**: shared files across concerns — single integrator (orchestrator) merges; store.ts's read try/catch wraps only the read (checks go after it, R2-4); heartbeat `readOptional`/memory `optionalFile` blanket-catches must rethrow `CassetteIntegrityError` (P-4).

### IC-04 — Fixture migration script

- **Purpose**: migrate the 23 cassette fixtures to v2 in place, byte-checkable; never re-record.
- **Relevant requirements**: FR-004, SC-002.
- **Affected surfaces**: `scripts/migrate-cassettes-v2.mts` (new), `fixtures/cassettes/` (23 files; 7 non-cassettes untouched).
- **Sequencing/depends-on**: IC-01 (digest helper), IC-03 (verifier accepts migrated files).
- **Risks**: P-2 — files are already canonical-form, so re-serialization changes only the `schemaVersion` line and adds `exchangeDigest` fields; `rigged-case.json` content semantics must not change. Checklist (R2-9): (1) post-migration run of the real v2 verifier over all 23 files; (2) `git diff --name-only` asserts the 7 non-cassette JSONs unchanged; (3) rigged-case diff limited to the `schemaVersion` change and added `exchangeDigest` fields, and its replay still fails the graders.

### IC-05 — Report binding verification (test + docs of existing machinery)

- **Purpose**: pin that cassette replays' reports carry `cassette`-role observations with the files' sha256.
- **Relevant requirements**: FR-006, US3.
- **Affected surfaces**: `tests/` (new assertion); no production code expected (P-6 chain verified present).
- **Sequencing/depends-on**: IC-03 (migrated fixtures replay under v2).
- **Risks**: if the test finds a gap in the chain, the fix is in-scope only if it stays within the binding revision's API (C-004).

### IC-06 — Guide integrity section

- **Purpose**: documented model matches code exactly, with grep-verifiable cites.
- **Relevant requirements**: FR-007, US4, SC-003.
- **Affected surfaces**: `docs/guides/cassette-format.md`.
- **Sequencing/depends-on**: IC-03 (final cites at merged SHA).
- **Risks**: overclaim language (R2-7) — threat model must say "unmodified without digest recomputation"; forger-out-of-scope (C-002); v1 rejection by design.

## Risks & Mitigations

| Risk | Mitigation |
|---|---|
| Typed error swallowed by a seam's catch-all → silent miss | store.ts checks after the read try/catch; heartbeat `readOptional`/memory `optionalFile` rethrow typed errors (IC-03); red-first test per seam |
| Migration perturbs a fixture's bytes beyond digest+version | IC-04 checklist: post-migration verifier run + `git diff --name-only` non-cassette assertion + rigged-case diff-shape check |
| Version bump breaks an un-enumerated surface | P-4 inventory is complete (7 surfaces, 3 families); SC-001 covers both CLI seams + store seam |
| Coverage gate miss on new code | SC-001 test list maps 1:1 to new code paths; migration script effects verified via replayed migrated fixtures |

SC-004 (issue #211 acceptance boxes) is a mission-level gate tracked via the issue, not an IC.

## Carried from spec squad (R4 "Carried to next phase")

Seam-family design (three loader families, four writer choke points), migration-script mechanics (IC-04, P-2), typed-error shape (IC-02), SC-001 red-first test list. Nothing above sev3 survives the spec squad.