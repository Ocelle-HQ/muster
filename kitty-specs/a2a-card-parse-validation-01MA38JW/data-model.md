# Data Model: A2A card parse validation (M51)

Mission: `kitty-specs/a2a-card-parse-validation-01MA38JW`. All citations verified at HEAD `a81faf3` (src/tests byte-identical to `2208901`).

## Entities

### Agent Card input
The raw card content read from a static fixture file — the input graded by the static path.
- Existing read path: `readReportInputSync` in `gradeStaticLintCase` (`src/adapters/a2a/index.ts:117-122`); read failure → existing `erroredResult` guard (preserved).
- New subclasses of *content* unreadability (PD-3): `empty-file` (empty/whitespace-only), `malformed-json` (`JSON.parse` throws), `non-object-top-level` (parsed value is `null`/array/scalar).

### AgentCardParseResult (new — the explicit parse verdict, OQ-13 bound)
Discriminated union returned by the new boundary function `parseAgentCardResult` (PD-1, `src/adapters/a2a/card.ts`):

| Variant | Fields | Meaning |
|---|---|---|
| `parsed` | `status`, `card: AgentCard` | top level parsed as a JSON object; card built exactly as today |
| `invalid-input` | `status`, `reason: "empty-file" \| "malformed-json" \| "non-object-top-level"`, `discoveredFrom`, `raw: unknown` (the parsed top-level value; `null` for `empty-file`/`malformed-json`) | content exists but is not a readable card; no card is produced |

Invariants:
- `parseAgentCard` keeps its exact current observable behavior (non-throwing; `emptyCard` fallback; `card.raw` semantics for JWS, `src/adapters/a2a/signature.ts:120-137`) — implemented as a delegation that discards `status` (C-003).
- Readable-but-minimal objects (`{}`) are `parsed`; deep card-schema validation stays delegated to a2a-tck (out of scope).

### Static lint report (existing, unchanged)
`LintReport` (`src/adapters/a2a/lint.ts:56`; produced by `lintCard`, `lint.ts:134-179`): findings (discovery + structure + JWS) + `ok`. Byte-stable serialization (`serializeLintReport`, `lint.ts:196+`, RFC 8785). **Not touched by this mission** — invalid input never reaches it (PD-4 pre-empt).

### Case result (existing shape, new producer)
`CaseResult` (`src/adapters/a2a/types.ts:82-96`): `passed`/`skipped`/`errored?`/`detail?`. Invalid-input cases are produced by `erroredResult` (`src/adapters/a2a/index.ts:381-391`) with `detail: { error: <diagnostic> }` — the input-error class: `passed:false`, `skipped:false`, `errored:true`, never inverted by control (`applyControlInversion`, `index.ts:346-361`).

### Suite verdict (existing, unchanged)
`ManifestSummary` (`src/adapters/a2a/types.ts:105-111`): `totalCases = passed + failed + skipped`; `failed` counts non-skipped, non-passed (`index.ts:630`). Exit contract (mirrors contracts §Exit-code mapping): 0 = all conform (`src/cli/index.ts:1985`), 1 = any case failed — including invalid-input, 2 = manifest load/run error (ExecutionError-raised; throw at `src/cli/index.ts:1970-1973` → handler `:3516-3522`); per-case fixture read failures are failed cases → exit 1. Invalid-input cases land in `failed` → exit 1; the exit codes themselves are unchanged.

## Case lifecycle (state transitions)
```
manifest case (static-lint)
  → read fixture          ── fail ─→ erroredResult("Cannot read card fixture")   [existing, preserved]
  → parseAgentCardResult  ── invalid-input ─→ erroredResult(diagnostic)          [NEW, PD-2]
  → lintCard (well-formed only)         ─→ graded CaseResult (passed = report.ok) [unchanged, FR-003]
  → applyControlInversion   (errored returned unchanged; graded results inverted) [unchanged, C-002]
  → summary tally → exit code
```

Atomicity: per-case; no cross-case state. Determinism: the diagnostic string is fixed per reason class + fixture path (no Date/random/locale).

## Events / external surfaces affected

- Human summary (`formatA2aSummaryHuman`, `src/cli/index.ts:1993-2017`): FAIL lines gain ` — <detail.error>` when present (PD-7).
- Structured results (`--json`): `detail.error` already carried; report projection already maps it (`src/cli/report/static.ts:608-629`).
- Published rubric: new `docs/rubric/a2a-card-input.md` + index row (PD-8) — the normative citation for the diagnostic and exit-code mapping (FR-005).