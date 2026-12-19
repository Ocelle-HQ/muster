# Contract: cassette format v2 (additive-digest revision)

Normative for `fixtures/cassettes/**`, user recordings, and the seam families.

## Case file (`<caseId>.json`)

```jsonc
{
  "schemaVersion": "2",          // was "1"; only "2" accepted (C-006)
  "caseId": "<case-id>",
  "exchanges": [
    {
      "kind": "chat" | "chatWithTools",
      "requestHash": "<sha256-hex>",   // unchanged, C-001
      "ordinal": 1,                     // unchanged, C-001
      "request": { /* unchanged shape */ },
      "response": "…" | { /* unchanged */ },
      "provenance": { /* unchanged: requested model + endpoint hostname only */ },
      "durationMs": 123,                // optional, wall-clock; EXCLUDED from digest
      "exchangeDigest": "<64-char lowercase hex>"  // NEW: see below
    }
  ]
}
```

### `exchangeDigest` — definition (normative, identical for stamp and verify)

`exchangeDigest = sha256_hex(canonicalJson(exchange \ {durationMs, exchangeDigest}))`

The input is the exchange object with **both** `durationMs` and `exchangeDigest` removed — at verify time the parsed exchange contains `exchangeDigest`, so the formula must exclude it or every load self-mismatches. Covered keys: `kind`, `requestHash`, `ordinal`, `request`, `response`, `provenance`. `canonicalJson` (RFC 8785) makes the computation order-stable.

Format routing: missing, non-string, wrong length, or non-lowercase-hex `exchangeDigest` → `shape` error; valid hex that does not match the recomputed input → `digest` error.

### Strict shape (new v2 behavior)

Unknown fields on a `"2"` file are rejected. This is **new** v2 behavior on all seams — the existing validators (`isChatExchange`, heartbeat `isExchange`) check required fields/types only and `store.ts` has no shape validation today; enabling strict rejection is safe for the current fixtures (verified: all 243 exchanges carry exactly the known keys). The duplicate check rejects duplicate `requestHash:ordinal` **pairs** (as the existing validators do) — bare repeated `ordinal` values are legitimate and common (k-of-n cases), never an error by themselves.

## Suite index (`_suite-index.json`)

Shape unchanged; `schemaVersion: "2"`.

## Error contract (CLI surface)

`CassetteIntegrityError` reasons: `"corrupt" | "version" | "digest" | "shape" | "io"`.

| Condition | Reason | CLI outcome |
|---|---|---|
| invalid JSON in case file / index / suite metadata (incl. heartbeat's swallowed-parse path once `readOptional` rethrows typed) | `corrupt` | exit 2, clean message naming the file |
| non-ENOENT read failure | `io` | exit 2, clean message naming the file |
| `schemaVersion !== "2"` | `version` | exit 2, message names the failing surface's re-record invocation (per-surface `--record`; the behave seam additionally notes `--force` or a fresh directory, since it refuses an existing target without `--force`) |
| `exchangeDigest` valid-hex mismatch | `digest` | exit 2, message names case + exchange |
| strict-shape violation: missing/unknown field, ill-typed field, duplicate `requestHash:ordinal` pair, malformed digest format, ambiguous case identity, inconsistent cross-exchange provenance | `shape` | exit 2, clean message |
| replay key miss | `CassetteMissError` (unchanged) | existing stale labeling |

Wrapping nuance: the behave/store seam's typed errors reach the CLI top catch (`src/cli/index.ts:~3497-3511`) directly; the memory and heartbeat seams wrap adapter-run errors in `ExecutionError` with command prefixes (`index.ts:1076/1091-1094`, `:1737-1741`) — those seams keep the wrapping (message preserved); the exit-2 + clean-message outcome holds on every path.

## Compatibility

One-way: v1 is rejected, never upgraded. Out-of-repo user recordings get the same typed rejection. The 7 non-cassette JSONs under `fixtures/cassettes/` (behavioral manifests, tick-state) are not cassettes and are untouched.

`replayed: true` remains provenance attestation only; integrity is the digest. A forger with repo write access who recomputes digests is out of scope (no signatures, C-002). The report binding records the sha256 of every cassette file read during a run, making post-hoc drift **detectable** from the report data (the re-check surface is #144's, C-004).