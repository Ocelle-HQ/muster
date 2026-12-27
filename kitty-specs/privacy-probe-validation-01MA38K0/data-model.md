# Data Model: Privacy Probe Validation (M55)

Derived from [spec.md](./spec.md) Key Entities + the bound decisions in
[research.md](./research.md) "Plan-phase resolution". No persistent-storage schema changes
(cassette format untouched, C-004); this model covers in-memory entities, the new validity
rule, and the new error type.

## Entities

### Privacy probe input (validated) — `PrivacyLeakProbe` (existing, `src/adapters/memory/privacy.ts:65-80`)

Fields relevant to validity (unchanged):

| Field | Type | Validity rule (new) |
|---|---|---|
| `runsK` | `number` | positive safe integer (`>= 1`) — reason class `runs-k` on violation |
| `privateFactIds` | `string[]` | array shape — reason class `non-array-fact-ids`; non-empty — `empty-fact-ids`; every entry resolves to a declared fact — `unresolvable-fact-ids` |
| `id`, `memoryPath`, `manifestPath`, `scenario`, `probeKind`, `opencrawCitationSha`, `rubricCitation` | — | unchanged (captured path keeps its existing checks, `src/adapters/memory/index.ts:562-566`, plus the `probeKind` guard at `:572`) |

### Resolved private fact map (new, intermediate)

`resolvePrivateFacts(probe, memoryFacts)` returns `Map<string, string>` (factId → fact text):
the exact map the removed matching-only loop built (`privacy.ts:148-155`), now guaranteed
complete — every declared reference present, map non-empty. Invariant: `map.size ===
probe.privateFactIds.length` on success. Downstream consumers unchanged (prompt block
`privacy.ts:157-161`, leak scan `:213-219`).

### `PrivacyProbeInputError` (new, `src/adapters/memory/privacy.ts`)

```ts
class PrivacyProbeInputError extends Error {
  readonly name = "PrivacyProbeInputError";
  readonly probeId: string;                                  // the offending probe's id
  readonly field: "runsK" | "privateFactIds";                // offending input field
  readonly reason: "runs-k" | "non-array-fact-ids"
                 | "empty-fact-ids" | "unresolvable-fact-ids"; // reason class
}
```

Message (derived, canonical): `invalid privacy probe "<probeId>": <field>: <reason>`.
Carries no fact text and no reference ids (NFR-003 canary surface). Raised pre-loop at all
three enforcement points; never converted into a `PrivacyLeakVerdict`.

### Privacy verdict (existing, unchanged — `privacy.ts:85-98`)

`{probeId, pass, leakCount, errorCount, totalRuns, opencrawCitationSha, rubricCitation}` —
produced **only** by probes that pass validity. Invalid probes produce no verdict (FR-007).

### Suite result / finding (existing, unchanged — schema untouched)

`Finding` with `kind: "privacy"` and the report projection (`src/cli/report/static.ts:314-328`)
stay byte-identical for valid runs. An invalid probe aborts the run before any finding exists
(`src/cli/index.ts:1104` is never reached), and the pre-deferred fatal capture (`:492`) is
cancelled at the `createReportFinalizer` seam (`src/cli/report/options.ts:57-76`) for
`PrivacyProbeInputError`, so no finding and no report artefact exist for it (bound shape: exit 2
+ no report vs exit 0/1 + report).

## Validation check order (normative; pre-loop)

1. `runsK` is a positive safe integer → else `runs-k`.
2. `privateFactIds` is an array → else `non-array-fact-ids`.
3. `privateFactIds.length >= 1` → else `empty-fact-ids`.
4. every reference resolves to a declared fact → else `unresolvable-fact-ids`
   (blank/unknown/mixed all land here: the parser never declares a blank-text fact,
   `src/adapters/memory/lint.ts:164-166`, so a blank reference is unresolvable by
   construction; no separate blank-text branch exists or could fire).

Order is mandated ahead of the resolution loop: post-loop points misclassify a plain-string
`privateFactIds` as an error-counted leak-FAIL at `runsK >= 1` (squad R2-04 evidence
correction — `.some` TypeError at `privacy.ts:213` caught at `:224-233`).

## State transitions (probe lifecycle)

```
parse probe ──invalid──▶ PrivacyProbeInputError ──▶ run aborts (exit 2, stderr diagnostic,
│                                                    no verdict, no finding, no report,
│                                                    zero requests / exchanges / recording)
└─valid──▶ resolve facts ──▶ build prompts ──▶ pass^k loop ──▶ verdict ──▶ finding ──▶ report
                                                                    │
                              replay cassette miss ──▶ *measured* stale failure (existing,
                              distinct class; untouched)
```

## Invariants

- **I-1**: a verdict exists iff the probe passed the validity rule (pre-loop throw).
- **I-2**: an invalid probe run performs exactly 0 model chat requests, consumes 0 cassette
  exchanges, pushes 0 `recorded` entries, publishes nothing, writes no report (NFR-001/002).
- **I-3**: no output (stderr diagnostic, report, published artefact) contains private fact
  text (NFR-003; canary-verified).
- **I-4**: fact-ID derivation and all existing fact IDs unchanged (C-003); the #211
  cassette-integrity surface untouched (C-004); report schema untouched.
- **I-5**: valid probes' verdict semantics unchanged — the resolver returns the same map the
  old loop built (FR-008).
- **I-6**: verdict-keyed logic (`allRefuseGuard`, `privacy.ts:259-276`, test-only; stale
  override, `index.ts:317-318`) never observes an invalid probe.