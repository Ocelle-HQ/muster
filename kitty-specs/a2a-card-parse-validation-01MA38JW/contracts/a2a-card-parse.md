# Contract: A2A card parse boundary (M51)

Mission: `kitty-specs/a2a-card-parse-validation-01MA38JW`. Normative for FR-001/FR-002/FR-004; cited by the new rubric `docs/rubric/a2a-card-input.md` (PD-8). All code citations verified at HEAD `a81faf3`.

## Boundary function (new)

```ts
// src/adapters/a2a/card.ts
export type AgentCardParseReason =
  | "empty-file"            // content empty or whitespace-only
  | "malformed-json"        // JSON.parse throws
  | "non-object-top-level"; // parsed value is null, an array, or a scalar

export type AgentCardParseResult =
  | { status: "parsed"; card: AgentCard }
  | { status: "invalid-input"; reason: AgentCardParseReason; discoveredFrom: string; raw: unknown }; // raw = the parsed top-level value; null for empty-file/malformed-json

export function parseAgentCardResult(
  rawJson: string,
  discoveredFrom: string
): AgentCardParseResult;
```

Rules:
1. `status:"parsed"` iff the top level parses as a JSON object. Readable-but-minimal objects (`{}`) are `parsed` — deep schema validation is out of scope (delegated to a2a-tck).
2. The function never throws.
3. `parseAgentCard` (`src/adapters/a2a/card.ts:180-211`) is re-expressed as a delegation that discards `status` and returns `emptyCard(discoveredFrom, result.raw)` — byte-identical for every reason class, including `raw` for non-object top levels (`card.ts:190-192`). Its observable behavior is byte-identical: non-throwing, `emptyCard` shape (`card.ts:124-134`), `raw` semantics preserved for JWS (`src/adapters/a2a/signature.ts:120-137`). Callers `src/adapters/a2a/transport.ts:109` and `src/cli/request-plan.ts:255` are untouched (C-003).
4. The diagnostic string builder is exported from `src/adapters/a2a/card.ts` (e.g. `formatInvalidCardDiagnostic(reason, discoveredFrom)`), consumed by `gradeStaticLintCase` (IC-02) and the single-file guard (IC-03) — 'same string as the suite path' is then structural; no new lane edge, since card.ts is IC-01's file and a declared dependency of both IC-02 and IC-03.

## Suite grading contract (changed at one site)

`gradeStaticLintCase` (`src/adapters/a2a/index.ts:112-169`), at the current parse site (`index.ts:126`):

- `status:"parsed"` → unchanged: `lintCard` → graded `CaseResult` with `detail.findings` (FR-003 ratchet).
- `status:"invalid-input"` → `erroredResult(kase, diagnostic)` (`index.ts:381-391`) **before** any lint/JWS step (PD-4 pre-empt). The diagnostic is a non-empty, deterministic string naming the reason class, the fixture path, and the rubric citation (`docs/rubric/a2a-card-input.md`).
- Result properties: `passed:false`, `skipped:false`, `errored:true`, `detail.error:<diagnostic>`.
- Consequences (all existing machinery, no change): never inverted by control (`applyControlInversion`, `index.ts:346-361`); counted in `failed` (`index.ts:630`); projected via `detail.error` (`src/cli/report/static.ts:608-629`); suite exit 1 (`src/cli/index.ts:1985`).
- The file-read-failure guard (`index.ts:117-122`) is preserved unchanged as the pre-existing sibling failure class.

## Single-file check contract (changed at one site)

`muster check <file> --adapter a2a` (`src/cli/index.ts:546-554`):

- `status:"invalid-input"` → print the diagnostic as a human line on stdout via `io.outLine` (same channel as the serialized report today), produce no lint report, and capture no report projection for the invalid card; then `return 1`.
- `status:"parsed"` → unchanged: `a2aLintCard` → serialized report → `report.ok ? 0 : 1`.

## Human summary contract (extended)

`formatA2aSummaryHuman` (`src/cli/index.ts:1993-2017`): a FAIL line for a case whose `detail.error` is a string renders `  FAIL <id>: <description> — <error>`. All other lines byte-identical, including the zero-control summary line (existing IC-05 contract, `cli/index.ts:1996-2005`). `--json` output unchanged in shape (already carries `detail`).

## Exit-code mapping (documented in the rubric, FR-005)

| Condition | Exit | Source |
|---|---|---|
| all cases conform | 0 | `src/cli/index.ts:1985` (unchanged) |
| any case failed — including invalid-input | 1 | `failed` count via `erroredResult` (PD-2) |
| manifest load/run error (ExecutionError-raised) | 2 | throw at `src/cli/index.ts:1970-1973` → handler `:3516-3522`; per-case fixture read failures are failed cases (row above) → exit 1 |
| single-file unparseable card | 1 | new guard (PD-2) |

## Rubric citation (FR-005)

New published rubric `docs/rubric/a2a-card-input.md` documents: the readable-card definition, the three failure classes, the diagnostic and its surfaces (human + structured), and the exit-code mapping above. Index row added to `docs/rubric/index.md`; `node scripts/check-rubric-citations.mjs` must pass. This is a **new** gap closure — RG-006 (`docs/rubric/recorded-gaps.md:74-82`) is not closed by it (a2a is not among its four adapters; M-07 ruling).