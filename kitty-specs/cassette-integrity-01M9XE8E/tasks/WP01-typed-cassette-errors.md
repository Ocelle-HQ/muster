---
work_package_id: WP01
title: Typed cassette errors — corruption/version/shape/io on every seam
dependencies: []
requirement_refs:
- FR-001
- FR-005
planning_base_branch: feat/cassette-integrity
merge_target_branch: feat/cassette-integrity
branch_strategy: Planning artifacts for this mission were generated on feat/cassette-integrity. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/cassette-integrity unless the human explicitly redirects the landing branch.
created_at: '2026-12-16T00:00:00Z'
subtasks:
- T001
- T002
- T003
- T004
- T005
- T006
history: []
agent_profile: reviewer-renata
model: high
authoritative_surface: src/core/cassette/
create_intent:
- tests/cassette/integrity-errors.test.ts
execution_mode: code_change
owned_files:
- src/core/cassette/errors.ts
- src/core/cassette/store.ts
- src/core/cassette/index.ts
- src/cli/memory-cassette.ts
- src/cli/skill-heartbeat-cassette.ts
- src/cli/index.ts
- tests/cassette/integrity-errors.test.ts
- tests/cassette/replay-client.ts
- tests/cassette/replay-client.test.ts
tags: []
tracker_refs: []
---

# WP01 — Typed cassette errors (FR-001, FR-005)

## Objective

Every cassette load/validation failure on the seven cassette surfaces becomes a typed `CassetteIntegrityError` with a clean exit-2 message; no "unexpected error" leaks. Lands regardless of the digest work (issue WP1).

## Red first

`tests/cassette/integrity-errors.test.ts` must fail for the right reason before the change: corrupt JSON today surfaces as "unexpected error" (store seam, raw `SyntaxError`) or a plain `Error` (CLI seams), never `CassetteIntegrityError`.

## Subtasks

- **T001** — `errors.ts`: add `CassetteIntegrityError` (reason union `corrupt | version | digest | shape | io`; optional `caseId`; `detail` message). Keep `CassetteMissError` untouched.
- **T002** — `store.ts`: wrap `JSON.parse` (`:63/:83`) → `corrupt`; add version check (`schemaVersion !== SCHEMA_VERSION` — self-consistency: v1 fixtures stay green until WP02's bump; the "predates digest support" rejection message lands with WP02; message names the failing surface's re-record invocation — per-surface `--record`; behave seam notes `--force`/fresh dir) and strict shape check (missing required fields; unknown fields; duplicate `requestHash:ordinal` **pairs**; ill-typed fields; malformed digest format) **after** the read try/catch — never raise inside the catch (the catch wraps only the read; a typed error raised inside it would be swallowed into `undefined`).
- **T003** — `memory-cassette.ts`: convert the enumerated leaks — `:54` io, `:57` corrupt, `:67` shape (ambiguous identity — keep the verbatim "Ambiguous" substring, pinned by `memory.test.ts:155` + `sop.test.ts:121`), `:76` version/shape per site, `:80` shape (case count), `:114` version/shape (version check takes precedence), `:118` shape, `:120` shape (duplicate pair), `:448` shape (inconsistent provenance); `optionalFile` rethrows `CassetteIntegrityError` (or moves parse out of the catch).
- **T004** — `skill-heartbeat-cassette.ts`: convert `:58` shape, `:70` io, `:79` version/shape, `:82` shape (case count), `:113` version/shape (version check takes precedence), `:118` shape, `:120` shape; `readOptional` rethrows typed — JSON parse failure → `corrupt`, non-ENOENT read failure → `io` (the blanket catch at `:69-71` conflates them today).
- **T005** — `index.ts`: top-catch (`~:3497-3511`) maps `CassetteIntegrityError` → clean exit-2 message for the behave/store seam; memory (`:1076/:1091-1094`) and heartbeat (`:1737-1741`) keep their `ExecutionError` wrapping (message preserved, command-prefixed) — the exit-2 + clean-message outcome holds on every path.
- **T006** — Tests (`integrity-errors.test.ts`): corrupt case file + corrupt suite index on the store seam and both CLI seams; unsupported-version scratch file → typed `version` error (re-points `replay-client.test.ts:28-52`'s schema-version and duplicate-ordinal cases at the typed errors — those expectations must stay stable at WP02 head too); missing required fields → `shape`; malformed digest format → `shape`; duplicate-pair → `shape` while repeated bare ordinals still load (k-of-n cases); ambiguous identity → `shape` (message keeps the verbatim "Ambiguous" substring — pinned by `memory.test.ts:155`, `sop.test.ts:121`); non-ENOENT read → `io`; untouched well-formed cassette unchanged.

## Acceptance

SC-001 rows for corruption/shape/io green + version reason via an unsupported-version scratch file; `pnpm test` green; no "unexpected error" path remains for the 18 enumerated sites (16 plain-Error + 2 SyntaxError). The v1-rejection line (typed "predates digest support" message, FR-005) lands with WP02's bump.

## Rules

Agents never commit/merge/push — orchestrator commits after scope + keycheck. Strict shape rejection is NEW v2 behavior (existing validators don't reject unknown keys) — state it in the test names so the novelty is visible.

## Activity Log

### 2026-12-16 — WP01 implementation (omp worker)

**Files changed (all owned; no out-of-map edits):**
- `src/core/cassette/errors.ts` (T001): `CassetteIntegrityReason` + `CassetteIntegrityError` (reason / optional caseId / detail); `CassetteMissError` untouched.
- `src/core/cassette/index.ts` (barrel, ruling 4): exports `CassetteIntegrityError` + `CassetteIntegrityReason`.
- `src/core/cassette/store.ts` (T002): `JSON.parse` → `corrupt` at both readers; version check (`schemaVersion !== SCHEMA_VERSION` — self-consistency, v1 fixtures stay green until WP02's bump); strict shape check (missing/unknown/ill-typed fields, duplicate `requestHash:ordinal` pairs, malformed digest format — an absent digest stays legal until WP02's bump) after the read try/catch, never inside it. Version message names `behave run --record` plus the `--force`/fresh-dir note.
- `src/cli/memory-cassette.ts` (T003): converted :54 io, :57 corrupt, :67 shape (verbatim "Ambiguous"), :75-76 version-first split, :80 shape, :113-114 version-first split, :118 shape, :120 shape, :448 shape; `optionalFile` rethrows typed.
- `src/cli/skill-heartbeat-cassette.ts` (T004): converted :58 shape, :70 io/corrupt split (ruling 5: parse failure → `corrupt`, non-ENOENT read failure → `io`), :77-79 version-first split, :82 shape, :112-113 version-first split, :118 shape, :120 shape; `readOptional` rethrows typed. The corrupt message keeps the original "Cannot read valid cassette metadata: <path>" wording — `skills.test.ts:244` pins the substring "cassette metadata" (found via full-suite failure; not on the changed-assertion watchlist).
- `src/cli/index.ts` (T005): top catch maps `CassetteIntegrityError` → clean exit-2 message beside `ExecutionError`; memory/heartbeat `ExecutionError` wrapping unchanged (message preserved, command-prefixed). The import was merged into an existing line — index.ts stays at 3553 lines (zero shift) because `docs/rubric/recorded-gaps.md` line-cites evidence into this file (RG-007/RG-010); a +1-line insertion broke 5 evidence citations and was reworked instead of editing the doc.
- `tests/cassette/integrity-errors.test.ts` (new, T006): 20 tests — corrupt case + corrupt suite index on the store, memory and heartbeat seams; unsupported-version scratch file → `version` on all three seams; missing/unknown/ill-typed fields, malformed digest format, duplicate pair (repeated bare ordinals still load, k-of-n) on the store seam (strict rejection named as NEW v2 behavior in test titles); ambiguous identity (verbatim "Ambiguous"); non-ENOENT read → `io` (memory + heartbeat); untouched committed fixture loads unchanged; behave CLI wiring (exit 2, clean message, no "unexpected error").
- `tests/cassette/replay-client.ts` + `tests/cassette/replay-client.test.ts`: re-pointed at typed errors (ruling 2) — `load()` throws `CassetteIntegrityError` (`version` reason for a schema mismatch, `shape` otherwise); expectations assert `instanceof` + `reason` — stable if `SCHEMA_VERSION` later becomes "2" (no literal version in the expectations).

**Gates:**
- Red-first (scoped, `npx vitest run tests/cassette/integrity-errors.test.ts` — `pnpm vitest` selector unavailable, vitest not on the pnpm bin): **19 failed / 1 passed**, for the right reasons — `CassetteIntegrityError` not exported yet (instanceof received `undefined`), no version check existed (nothing thrown), CLI seam leaked the raw `SyntaxError` as "muster: unexpected error: Expected property name or '}' …".
- Scoped green: `integrity-errors.test.ts` + `replay-client.test.ts` → **25/25 passed**.
- Full `pnpm test` (first run): 5 failed / 3312 passed — 1× `skills.test.ts:244` ("cassette metadata" pin → fixed by keeping the original heartbeat wording) + 4× register/rubric-citation tests (caused by my +1-line import insertion shifting line-cited evidence in `src/cli/index.ts` → fixed with the zero-shift import merge; no doc edits).
- Full `pnpm test` (final): **189 files passed, 3317 passed / 4 skipped / 0 failed**.

**Regression coverage — the four re-pointed assertions in `replay-client.test.ts:28-52`** (contract forbids worktrees; regressions were introduced in place, restores verified byte-identical by md5):
1. *case ID* — original guarantee: a case file whose `caseId` mismatches the requested id is rejected before replay (`/Invalid or missing cassette case/`). Replacement asserts reason `shape`. Reproduced: removed `file.caseId !== caseId` from the helper → the "case ID" case failed (nothing thrown); restore → green.
2. *schema version* — original: an unsupported schema version is rejected before replay. Replacement asserts reason `version` (SCHEMA_VERSION-relative). Reproduced: removed the store `parseCaseFile` version check AND the helper version check → the "schema version" case failed; restore → green.
3. *stored request* — original: request content that does not match the stored `requestHash` is rejected before replay. Replacement asserts reason `shape`. First reproduction attempt stayed green (the helper's ordinal-sequence check caught single-exchange tampering indirectly) → revised the case to tamper with every exchange identically (ordinal sequence stays valid; only the hash check can detect). Reproduced: removed the hash check → the "stored request" case failed; restore → green.
4. *duplicate ordinal* — original: duplicate `requestHash:ordinal` pairs are rejected before replay. Replacement asserts reason `shape`. Reproduced: removed the store duplicate-pair check AND the helper ordinal check → the "duplicate ordinal" case failed; restore → green.

**Interpretations:**
- The store read catch still swallows non-ENOENT read failures to `undefined` — T002 scopes the store seam to corrupt/version/shape; `io` is enumerated only for the memory/heartbeat seams.
- Version messages name the failing surface's re-record invocation; no "predates digest support" wording (WP02's, ruling 1).
- Strict unknown-field rejection is new v2 behavior — stated in test titles; the existing CLI-seam validators keep their required-fields-only checks (WP01 converts error types, not validator semantics).
- `pnpm build` / `pnpm typecheck:tests` not run — tasks.md assigns those to WP02 acceptance.