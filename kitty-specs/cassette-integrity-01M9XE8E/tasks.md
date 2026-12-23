# Tasks — cassette-integrity (M43, muster#211)

Mission: `cassette-integrity-01M9XE8E` | Branch: `kitty/mission-cassette-integrity-01M9XE8E` | Topology: single-branch (two sequential WPs; the seam files overlap, so parallel lanes would serialize anyway).

Model routing note: the standing Sonnet/Opus seat routing is unavailable in the current harness pool; both WPs run on the pool default at high effort. Recorded departure (same as the spec/plan squads). WP02 carries 8 subtasks (guidance band 3–7, hard max 10) — within max; departure recorded here rather than merging T007+T008, which would blur the red-first boundary.

## WP01 — Typed cassette errors: corruption/version/shape/io on every seam (FR-001, FR-005)

- **model**: pool default, high (well-specified implementation; sonnet-class seat per routing table, unavailable)
- **profile**: reviewer-renata (implementer lens: boundary discipline)
- **owned_files**: `src/core/cassette/errors.ts`, `src/core/cassette/store.ts`, `src/core/cassette/index.ts` (barrel: export `CassetteIntegrityError` + reason type — new tests import via the barrel, matching `public-api.test.ts`), `src/cli/memory-cassette.ts`, `src/cli/skill-heartbeat-cassette.ts`, `src/cli/index.ts`, `tests/cassette/integrity-errors.test.ts` (new), `tests/cassette/replay-client.ts`, `tests/cassette/replay-client.test.ts`
- **Red first**: `integrity-errors.test.ts` fails for the right reason before the change — corrupt JSON today surfaces as "unexpected error"/plain Error, not `CassetteIntegrityError`.
- **Subtasks**:
  1. Add `CassetteIntegrityError` (reason union `corrupt | version | digest | shape | io`; optional `caseId`; `detail`) to `errors.ts`; keep `CassetteMissError` untouched.
  2. `store.ts`: wrap `JSON.parse` (`:63/:83`) → `corrupt`; add version check (`schemaVersion !== SCHEMA_VERSION` — self-consistency, so v1 fixtures stay green until WP02's bump; the "predates digest support" rejection message lands with WP02; message names the failing surface's re-record invocation; behave seam notes `--force`/fresh dir) and shape check (missing required fields, unknown fields, duplicate `requestHash:ordinal` pairs, ill-typed fields) **after** the read try/catch; never raise inside the catch.
  3. `memory-cassette.ts`: convert the enumerated leaks (`:54` io, `:57` corrupt, `:67` shape — keep the verbatim "Ambiguous" substring, `:76` version/shape per site, `:80` shape, `:114` version/shape (version check takes precedence), `:118` shape, `:120` shape, `:448` shape); `optionalFile` rethrows `CassetteIntegrityError` (or moves parse out of the catch).
  4. `skill-heartbeat-cassette.ts`: convert `:58` shape, `:70` io, `:79` version/shape, `:82` shape, `:113` version/shape (version check takes precedence), `:118` shape, `:120` shape; `readOptional` rethrows typed — JSON parse failure → `corrupt`, non-ENOENT read failure → `io` (the blanket catch conflates them today).
  5. `index.ts`: top-catch (`~:3497-3511`) maps `CassetteIntegrityError` → clean exit-2 message for the behave/store seam; memory/heartbeat keep `ExecutionError` wrapping (message preserved).
  6. Tests: corrupt case file + corrupt suite index (store seam and both CLI seams), unsupported-version scratch file → typed version error (re-points `replay-client.test.ts`'s schema-version and duplicate-ordinal cases at the typed errors), missing required fields → `shape`, malformed digest format → `shape`, duplicate-pair → `shape` (repeated bare ordinals still load), ambiguous identity → `shape` (message keeps the verbatim "Ambiguous" substring — pinned by `memory.test.ts:155`, `sop.test.ts:121`), non-ENOENT read → `io`; untouched well-formed cassette unchanged.
- **Acceptance**: SC-001 rows for corruption/shape/io green + version reason via an unsupported-version scratch file; `pnpm test` green; no "unexpected error" path remains for the 18 enumerated sites. The v1-rejection line (typed "predates digest support" message, FR-005) lands with WP02.
- **Hand-back**: orchestrator commits after scope + keycheck; no agent commits.

## WP02 — Exchange digests: stamp, verify, bump, migrate, bind, document (FR-002, FR-003, FR-004, FR-005, FR-006, FR-007)

- **model**: pool default, high (reasoning-heavy: format change across four choke points)
- **profile**: architect-alphonso (integrity-model discipline)
- **owned_files**: `src/core/cassette/digest.ts` (new), `src/core/cassette/types.ts`, `src/core/cassette/store.ts`, `src/core/cassette/index.ts` (barrel: digest API export), `src/cli/memory-cassette.ts`, `src/cli/skill-heartbeat-cassette.ts`, `scripts/migrate-cassettes-v2.mts` (new), `fixtures/cassettes/**` (23 files), `tests/cassette/store.test.ts`, `tests/cassette/client.test.ts`, `tests/cassette/integrity-digest.test.ts` (new), `tests/cassette/integrity-binding.test.ts` (new), `docs/guides/cassette-format.md`
- **Shared-file protocol** (vs WP01, sequential): WP01 lands first; WP02 edits `store.ts`, `memory-cassette.ts`, `skill-heartbeat-cassette.ts` and the `src/core/cassette/index.ts` barrel only to add digest stamping/verification and the version bump (barrel: WP01 exports the error API, WP02 adds the digest API) — WP01's typed-error wiring stays intact (WP02 is an editor on those files, WP01 is the owner).
- **Red first**: `integrity-digest.test.ts` fails before the change — a 1-of-3 tamper passes silently today.
- **Subtasks**:
  1. `digest.ts`: `computeExchangeDigest(exchange)` = `sha256_hex(canonicalJson(exchange \ {durationMs, exchangeDigest}))`; `verifyExchangeDigest(exchange)` → `CassetteIntegrityError("digest")` on valid-hex mismatch.
  2. `types.ts`: `SCHEMA_VERSION = "2"`; `exchangeDigest: string` on both exchange variants.
  3. Stamp at the four writer choke points: `writeCassetteCase` (inside, `store.ts:44-48`), `MemoryCassette.finish()` (`memory-cassette.ts:~531-532`), `publishEntry` (`memory-cassette.ts:275-283` — the capped-behave publish path), heartbeat stamp site (`skill-heartbeat-cassette.ts:~338-345`) — stamping mutates the exchange/case object in place before `canonicalJson` (idempotent; the digest excludes `exchangeDigest`).
  4. Verify at load on all three seam families (after the read try/catch; `readOptional`/`optionalFile` rethrow typed); digest format routing per contract (malformed → `shape` via WP01's shape check).
  5. `scripts/migrate-cassettes-v2.mts` (tsx): in-place digest add + version bump for the 23 cassette files (skip the 7 non-cassettes — no `schemaVersion`); idempotent; `rigged-case.json` keeps exact content + digest.
  6. Migrate fixtures; run the IC-04 checklist: (a) post-migration verifier over all 23 files; (b) `git diff --name-only -- fixtures/cassettes` shows only the 23 cassette files (src/test edits are expected elsewhere in the tree); (c) rigged-case diff limited to the `schemaVersion` change and added `exchangeDigest` fields + its replay still fails the graders.
  7. Tests: tamper = content edit of `response` (and a `chatWithTools` variant) — JSON-valid, type-preserving, expected reason `digest`, error names case + exchange (FR-003); positive control: a `durationMs`-only edit must not fail (BD-5); the tamper suite runs on all three load seam families (BD-4); all-tamper fails; missing `exchangeDigest` → `shape`; untouched v2 replays unchanged; v1 cassette → typed version message (lands with the bump); binding test — cassette replay's report carries `cassette`-role observations whose sha256 equal the on-disk files.
  8. `docs/guides/cassette-format.md` integrity section per FR-007 (threat model precise: modification-without-recomputation; forger out of scope C-002; binding makes post-hoc drift detectable, re-check surface #144's; v1 rejection by design; grep-verifiable cites at the WP head).
- **Acceptance**: SC-001 digest/binding rows + SC-002 (23 files migrated, non-cassettes untouched) + SC-003 green; `pnpm test` green; `pnpm build` (tsc strict) green.

## Orchestration rules (implement phase)

- Merge order: WP01 → WP02 (sequential, single branch; no lane materialisation).
- Key check (`ocelle-implement/scripts/keycheck.sh`) + write-scope check at every orchestrator commit.
- Regenerate-not-merge for `fixtures/cassettes/**` (migration script output is authoritative; no hand edits).
- History fold at accept: one commit per WP (plus the existing planning commits) before the PR; squash-merge only on the operator's explicit authorization.
- Pre-merge squad (R1–R3, report-only) before the PR; fixes land outside the squad, then re-verify.
- Fold invariants: keep a local backup ref of the pre-fold head; the rebuilt tree must be byte-identical.
- Conditional/unowned files (`sop-crosslayer-cassette.ts` per the plan tree) go through the OC_ALLOW/escalation route if types force an edit.

## Hand-back points

- Orchestrator commits each WP after scope + keycheck (agents never commit).
- PR creation, push, merge, label: orchestrator with operator authorization; branch deletion needs its own explicit yes.
- Issue #211 final acceptance update (SC-004): orchestrator after merge — post-squash-merge follow-up, not a WP.

## Operator steps

None required for this mission (no settings, secrets, or runners). Release remains on hold per the operator's standing instruction; the 2.0.0 release merge (#203) is a separate, operator-gated action.

## Follow-ups (post-merge, documented not WP'd)

- Revisit (b)/(c) hardening depth if the owner weighs CI-green-from-cassettes trust higher (issue #211 OQ-6 history).
- #144's re-check surface for cassette drift (C-004 keeps it in #144).