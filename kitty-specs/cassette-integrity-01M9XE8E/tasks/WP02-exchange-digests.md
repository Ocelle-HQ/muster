---
work_package_id: WP02
title: Exchange digests — stamp, verify, bump, migrate, bind, document
dependencies:
- WP01
requirement_refs:
- FR-002
- FR-003
- FR-004
- FR-005
- FR-006
- FR-007
planning_base_branch: feat/cassette-integrity
merge_target_branch: feat/cassette-integrity
branch_strategy: Planning artifacts for this mission were generated on feat/cassette-integrity. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/cassette-integrity unless the human explicitly redirects the landing branch.
created_at: '2026-12-16T00:00:00Z'
subtasks:
- T007
- T008
- T009
- T010
- T011
- T012
- T013
- T014
history: []
agent_profile: architect-alphonso
model: high
authoritative_surface: src/core/cassette/
create_intent:
- src/core/cassette/digest.ts
- scripts/migrate-cassettes-v2.mts
- tests/cassette/integrity-digest.test.ts
- tests/cassette/integrity-binding.test.ts
execution_mode: code_change
owned_files:
- src/core/cassette/digest.ts
- src/core/cassette/types.ts
- src/core/cassette/store.ts
- src/core/cassette/index.ts
- src/cli/memory-cassette.ts
- src/cli/skill-heartbeat-cassette.ts
- scripts/migrate-cassettes-v2.mts
- fixtures/cassettes/crosslayer/recording/_suite-index.json
- fixtures/cassettes/crosslayer/recording/baseline-82f75e3eee8b4d955d1dfe7d53d70f6b2eb3f8d94029d89173fa1944483a260f.json
- fixtures/cassettes/crosslayer/recording/baseline-ef19660d87061068394ccdfc71962974d5ffc47dad83e46be6a5558ba9f3b356.json
- fixtures/cassettes/crosslayer/recording/treatment-82f75e3eee8b4d955d1dfe7d53d70f6b2eb3f8d94029d89173fa1944483a260f.json
- fixtures/cassettes/crosslayer/recording/treatment-ef19660d87061068394ccdfc71962974d5ffc47dad83e46be6a5558ba9f3b356.json
- fixtures/cassettes/discrimination-control/_suite-index.json
- fixtures/cassettes/discrimination-control/rigged-case.json
- fixtures/cassettes/heartbeat/recording/_suite-index.json
- fixtures/cassettes/heartbeat/recording/hb-action.json
- fixtures/cassettes/heartbeat/recording/hb-idempotency.json
- fixtures/cassettes/heartbeat/recording/hb-quiet.json
- fixtures/cassettes/memory-utilization/recording/_suite-index.json
- fixtures/cassettes/memory-utilization/recording/cap-of-zero.json
- fixtures/cassettes/memory-utilization/recording/judged-lift.json
- fixtures/cassettes/memory/recording/_suite-index.json
- fixtures/cassettes/memory/recording/privacy-sample.json
- fixtures/cassettes/memory/recording/recall-sample.json
- fixtures/cassettes/skills/recording/_suite-index.json
- fixtures/cassettes/skills/recording/forecast-routing.json
- fixtures/cassettes/skills/recording/weather-routing.json
- fixtures/cassettes/sop/recording/_suite-index.json
- fixtures/cassettes/sop/recording/sop-2c5005502c32fa87aabd14f4c4ee412b4a4766b16ecb707d596f2fe8659c91c3.json
- fixtures/cassettes/sop/recording/sop-5fdbf1804b74514188acd3d923d67e1e6408943fec498c303b8c21e8294160b6.json
- tests/cassette/store.test.ts
- tests/cassette/client.test.ts
- tests/cassette/integrity-digest.test.ts
- tests/cassette/integrity-binding.test.ts
- docs/guides/cassette-format.md
tags: []
tracker_refs: []
---

# WP02 — Exchange digests (FR-002/003/004/005/006/007)

## Objective

Per-case exchange digests verified at load on all three seam families (BD-4), digest covering the whole exchange minus `durationMs`/`exchangeDigest` (BD-5), `SCHEMA_VERSION` "2" with one-way v1 rejection, 23 fixture files migrated by script, report binding pinned by test, guide integrity section. Closes the demonstrated replay-time 1-of-3 silent-pass window.

## Shared-file protocol

Sequential after WP01 on the same branch. WP01 owns `store.ts`/`memory-cassette.ts`/`skill-heartbeat-cassette.ts` first; WP02 edits them only to add digest stamping/verification + the version bump — WP01's typed-error wiring stays intact.

## Red first

`tests/cassette/integrity-digest.test.ts` must fail before the change: a 1-of-3 response tamper passes silently today (the demonstrated dangerous window).

## Subtasks

- **T007** — `digest.ts`: `computeExchangeDigest(exchange)` = `sha256_hex(canonicalJson(exchange \ {durationMs, exchangeDigest}))`; `verifyExchangeDigest(exchange)` raises `CassetteIntegrityError("digest")` on valid-hex mismatch. Reuse `canonicalJson` (C-003).
- **T008** — `types.ts`: `SCHEMA_VERSION = "2"`; `exchangeDigest: string` (64-char lowercase hex) on both exchange variants.
- **T009** — Stamp at the FOUR writer choke points: `writeCassetteCase` (inside, `store.ts:44-48`), `MemoryCassette.finish()` (`memory-cassette.ts:~531-532`), `publishEntry` (`memory-cassette.ts:275-283` — the capped-behave publish path calls neither of the first two), heartbeat stamp site (`skill-heartbeat-cassette.ts:~338-345`). Stamping mutates the exchange/case object in place before `canonicalJson` (idempotent; the digest excludes `exchangeDigest`).
- **T010** — Verify at load on all three seam families, after the read try/catch; `readOptional`/`optionalFile` rethrow typed; digest format routing per contract (malformed → `shape` via WP01's shape check; valid-hex mismatch → `digest`).
- **T011** — `scripts/migrate-cassettes-v2.mts` (tsx, `pnpm exec tsx`): in-place digest add + version bump for the cassette files; skip files without `schemaVersion` (the 7 non-cassettes); idempotent; `rigged-case.json` keeps exact content + digest.
- **T012** — Migrate fixtures + IC-04 checklist: (a) post-migration verifier over all 23 files; (b) `git diff --name-only -- fixtures/cassettes` shows only the 23 cassette files (src/test edits are expected elsewhere); (c) rigged-case diff limited to the `schemaVersion` `"1"`→`"2"` change and added `exchangeDigest` fields, and its replay still fails the graders (non-vacuity stub stays green).
- **T013** — Tests (`integrity-digest.test.ts` + `integrity-binding.test.ts`): tamper = content edit of `response` (and a `chatWithTools` variant) — JSON-valid, type-preserving, expected reason `digest`, error names case + exchange (FR-003); positive control: a `durationMs`-only edit must not fail (BD-5/NFR-001 — also catches stamp/verify asymmetry); the tamper suite runs on all three load seam families (BD-4); all-tamper fails; missing `exchangeDigest` → `shape`; untouched v2 replays unchanged; binding — a cassette replay's report carries `cassette`-role observations whose sha256 equal the on-disk files.
- **T014** — `docs/guides/cassette-format.md` integrity section per FR-007: threat model precise (digests detect modification **without digest recomputation**; forger with repo write access out of scope, C-002; binding records the sha256 of every cassette file read, making post-hoc drift **detectable** from report data — re-check surface is #144's, C-004; `replayed: true` = provenance not integrity; v1 rejection by design; 1-of-3 window closed); every claim cites file:line verifiable at the WP head.

## Acceptance

SC-001 digest/binding rows + SC-001 version row (v1 cassette → typed "predates digest support" message — lands here with the bump; FR-005) + SC-002 (23 files migrated; the 7 non-cassettes untouched) + SC-003 green; `pnpm test`, `pnpm build` (tsc strict) and `pnpm typecheck:tests` green.

## Rules

Agents never commit/merge/push — orchestrator commits after scope + keycheck. Regenerate-not-merge for `fixtures/cassettes/**`: the migration script output is authoritative; no hand edits.

## Activity Log

### 2026-12-16 — WP02 implementation (omp / architect-alphonso)

**Files changed — owned (in `owned_files`):**
- `src/core/cassette/digest.ts` (new): `computeExchangeDigest` (sha256 of `canonicalJson` minus `durationMs`/`exchangeDigest`, BD-5/C-003), `verifyExchangeDigest` (typed `digest` error naming case + exchange), `isExchangeDigestFormatValid`.
- `src/core/cassette/types.ts`: `SCHEMA_VERSION` `"1"`→`"2"`; `exchangeDigest?: string` on both exchange variants (optional in the type, required at runtime by the v2 shape check; v1 files are rejected by the version gate before shape).
- `src/core/cassette/store.ts`: stamp in `writeCassetteCase` (:158); digest format routing (:118-119) + verify (:184-186) in `readCassetteCase`; version message names the failing surface's re-record invocation (:64-71); `EXCHANGE_KEYS` gains `exchangeDigest` (:48).
- `src/core/cassette/index.ts`: barrel exports the digest API (:19).
- `src/cli/memory-cassette.ts`: stamp at `publishEntry` (:300) and `finish()` (:552); format check (:129) + verify (:134-136) in `loadExchanges`; version message (:67-70).
- `src/cli/skill-heartbeat-cassette.ts`: stamp at `finish()` (:358); format check (:132) + verify (:138-140); version message (:56-59).
- `scripts/migrate-cassettes-v2.mts` (new): idempotent in-place migration (digest add + version bump for cassette files; skips the 7 non-cassettes without `schemaVersion`).
- `fixtures/cassettes/**` (23 files): migrated by the script (regenerate-not-merge; no hand edits). The 7 non-cassettes untouched.
- `tests/cassette/integrity-digest.test.ts` (new): tamper suite (1-of-3 + all-tamper + chatWithTools variant) on all three seam families, durationMs-only positive control, missing-digest→shape, v1 version rejection, untouched-v2 replays unchanged.
- `tests/cassette/integrity-binding.test.ts` (new): a real replay's report carries `cassette`-role observations whose sha256 equal the on-disk files.
- `tests/cassette/store.test.ts`, `tests/cassette/client.test.ts`: exchange literals gain stamped digests (ruling #7).
- `docs/guides/cassette-format.md`: §4.2 schemaVersion claim updated to `"2"`; new §7 integrity section (formula, stamp/verify sites, version gating, threat model, report binding), every claim citing file:line at the WP head.

**Files changed — out-of-map (recorded allowances, Main-approved 2026-12-16):**
- `tests/cassette/replay-client.test.ts`: "stored request" mismatch expected reason `shape`→`digest` (the mismatch is now caught by digest verification before the shape-only seam could). Same guarantee, correct typed reason.
- `tests/cassette/integrity-errors.test.ts`: `validExchange()` stamps a digest (v2 requires it); all k-of-n/pair assertions unchanged.
- `tests/cassette/sop.test.ts`, `tests/cassette/memory-fixtures.test.ts`, `tests/cassette/sop-crosslayer-fixtures.test.ts`: re-stamp `exchangeDigest` after each *incidental setup* mutation (provenance forcing / privacy injection / negative-control responses) so the cassette still loads and the test's actual subject (provenance+redaction / privacy detection / measured-failed verdict / host validation) is exercised. `sop.test.ts:98` (unexpected.invalid hostname) intentionally left un-re-stamped: it is deliberate corruption and now rejects via `digest` (exit 2, as asserted). The invalid-host loop (:179-183) IS re-stamped so host validation — the test's subject — still fires rather than digest pre-empting it.

**Gates (WP02 acceptance):**
- `pnpm test`: 191 files passed, 3333 tests passed, 4 skipped, 0 failed.
- `pnpm build` (tsc strict): green.
- `pnpm typecheck:tests`: green.

**Red-first evidence (T013, the demonstrated 1-of-3 window):** with the `readCassetteCase` verify loop temporarily removed (pre-change behavior), `tests/cassette/integrity-digest.test.ts -t "1-of-3 response tamper fails with a typed digest error naming case and exchange"` failed with `expected a CassetteIntegrityError, nothing was thrown` — the tamper replayed silently. With the loop restored: 15/15 pass. (Reproduced at WP head; the original pre-implementation run showed the same silent pass.)

**Regression-coverage evidence (changed assertions):**
- `replay-client.test.ts` "rejects a mismatched stored request before replay" (reason `shape`→`digest`). Original guarantee: a tampered stored request is rejected before replay. Reproduced regression: removed the verify loop from `store.ts` → focused run → `expected error to be instance of CassetteIntegrityError` (nothing thrown) → restored → green.
- `integrity-errors.test.ts` k-of-n literal (stamped digests). Original guarantee: repeated bare ordinals still load (no false-positive pair rejection). Reproduced regression: pair key narrowed to `requestHash` only → focused `-t "k-of-n"` run → false-positive `duplicate exchange pair` shape error → restored → green. (An ordinal-only key was tried first and did NOT bite — ordinals 1/2/3 are distinct — so the hash-only key is the regression that isolates the pair-key guarantee.)
- Migration idempotence: second `pnpm exec tsx scripts/migrate-cassettes-v2.mts` → `0 migrated, 23 already current, 7 non-cassettes skipped`.

**IC-04 checklist (T012):** (a) real v2 loader (`readCassetteCase`/`readCassetteSuiteIndex`) over all 23 post-migration files: 16 case files + 7 suite indexes load, 243 exchanges carry valid digests; (b) `git diff --name-only -- fixtures/cassettes` shows exactly the 23 cassette files, the 7 non-cassettes absent; (c) `rigged-case.json` diff limited to `schemaVersion` `"1"`→`"2"` + added `exchangeDigest` (content byte-identical modulo those two deltas), and `tests/cassette/discrimination-control.test.ts` stays green (2/2) — the rigged replay still fails the graders.

**Interpretations:**
- *Ruling #8 (WP01 follow-up, "unknown fields rejected on all seams")*: my verify/shape routing closes the **digest** side on all three seam families — a missing or malformed `exchangeDigest` routes to `shape` at the store (:118-119), memory (:129), and heartbeat (:132) seams, and a valid-hex mismatch routes to `digest` everywhere. The broader WP01 strict-shape behavior (rejecting *arbitrary* unknown fields) remains realized at the store seam only; the memory/heartbeat seams keep their own required-fields validators. That gap is WP01's territory, not expanded here (scope ruling #8).
- *Latent WP01 type errors surfaced by the WP02 build gate*: WP01 was gated on `pnpm test` only (vitest does not typecheck), so two `data as CassetteCaseFile`/`as CassetteSuiteIndex` casts (store.ts:126/:149, TS2352 under strict) and two `versionError(got: string)` calls receiving `unknown` (memory-cassette.ts:84/:124, skill-heartbeat-cassette.ts:90/:126, TS2345) were pre-existing. Fixed minimally within owned files: casts go through `unknown`; `versionError`'s parameter widened to `unknown` (the message templates the value verbatim). Behavior unchanged; both gates now green.
- *`exchangeDigest` optionality*: optional in the type (v1 files parse structurally) but required at runtime — the v2 shape check throws on a missing/malformed digest, and the version gate rejects v1 before shape ever runs.