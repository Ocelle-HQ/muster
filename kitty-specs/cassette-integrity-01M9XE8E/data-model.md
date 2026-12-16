# Data model — cassette v2 (M43)

## On-disk changes (`schemaVersion: "1"` → `"2"`)

`CassetteCaseFile` (`src/core/cassette/types.ts:101-105`): unchanged except `schemaVersion: "2"` and each exchange gaining one field:

```ts
// added to both CassetteExchange variants (types.ts:76-97)
exchangeDigest: string;  // 64-char lowercase hex; see contract for the normative definition
```

`CassetteSuiteIndex` (`types.ts:114-119`): shape unchanged; `schemaVersion: "2"`.

Digest input (identical for stamp and verify): `sha256_hex(canonicalJson(exchange \ {durationMs, exchangeDigest}))` — both keys removed; at verify time the parsed exchange contains `exchangeDigest`, so excluding it is what makes the formula well-defined. Covered keys: `kind`, `requestHash`, `ordinal`, `request`, `response`, `provenance`. Any recorded-exchange edit (other than `durationMs`) trips verification (BD-5).

## Typed errors (`src/core/cassette/errors.ts`)

One new class beside `CassetteMissError` (unchanged):

```ts
type CassetteIntegrityReason = "corrupt" | "version" | "digest" | "shape" | "io";

class CassetteIntegrityError extends Error {
  readonly reason: CassetteIntegrityReason;
  readonly caseId?: string;      // when attributable
  readonly detail: string;       // human message; version reason names the failing surface's re-record invocation
}
```

- `corrupt`: invalid JSON (replaces the raw `SyntaxError` at `store.ts:63/83` and the plain `Error("Invalid cassette JSON")` at `memory-cassette.ts:57`; heartbeat's swallowed-parse path becomes `corrupt` once `readOptional` rethrows typed).
- `io`: non-ENOENT read failure (`memory-cassette.ts:54` "Cannot read cassette metadata"; heartbeat `readOptional` analog).
- `version`: `schemaVersion !== "2"` — message states the cassette predates digest support and names the failing surface's re-record invocation (per-surface `--record`; the behave seam notes `--force` or a fresh directory — it refuses an existing target without `--force`). Rejection behavior lands with WP02 (bump + migration together); WP01's store check is self-consistency (`!== SCHEMA_VERSION`), so v1 fixtures stay green until the bump.
- `digest`: valid-hex `exchangeDigest` mismatch at load — message names case + exchange identity.
- `shape`: valid JSON failing the strict v2 shape check — missing/unknown/ill-typed fields, duplicate `requestHash:ordinal` **pairs** (bare repeated ordinals are legitimate: k-of-n cases), malformed digest format (missing/non-string/wrong-length/non-hex), ambiguous case identity (`memory-cassette.ts:67`, heartbeat `validateIds`), inconsistent cross-exchange provenance (`memory-cassette.ts:448`). Strict rejection is **new** v2 behavior on all three seams (the existing validators check fields/types only; `store.ts` has no shape validation) — safe for current fixtures (all 243 exchanges carry exactly the known keys).

CLI mapping: the top-level catch (`src/cli/index.ts:~3497-3511`) prints `CassetteIntegrityError.message` cleanly and exits 2 for the behave/store seam; the memory (`:1076/:1091-1094`) and heartbeat (`:1737-1741`) seams keep their `ExecutionError` wrapping (message preserved, command-prefixed) — the exit-2 + clean-message outcome holds on every path.

## Verification points

- `store.ts` `readCassetteCase`/`readCassetteSuiteIndex`: the read try/catch (`:58-62`/`:78-82`) wraps **only the read**; version, shape and digest checks go **after** it (parse at `:63/:83` is already outside), so nothing typed is swallowed.
- `memory-cassette.ts` `optionalFile` (`:50-58`) and heartbeat `readOptional` (`:63-70`): these blanket-catch and rethrow plain Errors — they must rethrow `CassetteIntegrityError` (or move parse/checks out of the catch).
- Their guard sites (`memory-cassette.ts:75-76/:113-114`, `skill-heartbeat-cassette.ts:77/:112-113`) become the typed `version`/`shape` errors.

## Writer seams (four paths, not three)

Stamping goes at the per-file serialization choke points, not at callers:

1. `writeCassetteCase` (`store.ts:44-48`) — core choke point (caller-side stamping would force edits across ~12 test call sites and leave an un-stamped-write class).
2. `MemoryCassette.finish()` (`memory-cassette.ts:~531-532`).
3. `publishEntry` (`memory-cassette.ts:275-283`) — the capped-behave publish path (`index.ts:910-912/977/995` → `memory-cassette.ts:413-425`), which calls neither `writeCassetteCase` nor `finish()`.
4. heartbeat stamp site (`skill-heartbeat-cassette.ts:~338-345`).

Re-recording an existing directory overwrites only the files it writes (existing semantics, unchanged).

## Migration (`scripts/migrate-cassettes-v2.mts`, tsx)

Input: `fixtures/cassettes/` (16 case files + 7 suite indexes; the 7 non-cassette JSONs are skipped — they carry no `schemaVersion`). Per case file: compute each exchange's digest, add `exchangeDigest`, bump `schemaVersion`, re-serialize with `canonicalJson` (P-2: files are already canonical-form → diff limited to the `schemaVersion` change and added `exchangeDigest` fields). Per index: bump `schemaVersion` only. Idempotent: re-running on a v2 tree is a no-op. `rigged-case.json` keeps its exact content plus the digest (grading still fails its replay).

Byte-checks (IC-04 checklist): (1) post-migration run of the real v2 verifier over all 23 files; (2) `git diff --name-only` assertion that the 7 non-cassette JSONs are unchanged; (3) rigged-case diff limited to the `schemaVersion` `"1"`→`"2"` change and added `exchangeDigest` fields, and its replay still fails the graders (non-vacuity).