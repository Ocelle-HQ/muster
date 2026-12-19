---
version: "1.0.0"
date: "2026-12-19"
status: "normative"
---

# A2A Card-Input Rubric

## Introduction and provenance

**[MUSTER-OWN]** — this whole document is muster's own rule; it cites no
upstream source. It defines what counts as a readable Agent Card at the
adapter boundary, the three invalid-input failure classes, the deterministic
diagnostic both surfaces emit, and the exit-code mapping for the A2A adapter.
It is a new gap closure (mission `a2a-card-parse-validation-01MA38JW`, plan
PD-8, M-07 option (a)); it does NOT close RG-006 — see "Gap status" below.

This document is the normative citation target for the A2A adapter's
invalid-card diagnostic `formatInvalidCardDiagnostic`
(`src/adapters/a2a/card.ts:272-277`), which cites this file by path through
the constant `A2A_CARD_INPUT_RUBRIC` (`src/adapters/a2a/card.ts:264`). Two
consumers share that one string: the suite grader
`gradeStaticLintCase` (`src/adapters/a2a/index.ts:113-176`), which emits it
at `formatInvalidCardDiagnostic` (`src/adapters/a2a/index.ts:131`), and the
single-file `muster check <file> --adapter a2a` guard at
`parseAgentCardResult` (`src/cli/index.ts:549-555`).

## Readable Agent Card

An Agent Card input is readable at the boundary iff its top level parses as a
JSON object. `parseAgentCardResult` (`src/adapters/a2a/card.ts:201-242`)
returns `status: "parsed"` exactly under that condition and never throws.
Readable-but-minimal objects (`{}`) are readable: deep card-schema validation
is out of scope and delegated to a2a-tck —
`delegationNote` (`src/adapters/a2a/card.ts:378-380`) records
`schemaValidation: "delegated:a2a-tck"` on the lint report of every parsed
card.

## Failure classes

The three failure classes are the `AgentCardParseReason` union (`src/adapters/a2a/card.ts:174-177`),
each with one fixed condition:

| reason | condition | emission site |
|---|---|---|
| `empty-file` | content empty or whitespace-only | `empty-file` (`src/adapters/a2a/card.ts:206`) |
| `malformed-json` | `JSON.parse` throws | `malformed-json` (`src/adapters/a2a/card.ts:213`) |
| `non-object-top-level` | parsed value is `null`, an array, or a scalar | `non-object-top-level` (`src/adapters/a2a/card.ts:219`) |

## The diagnostic

`formatInvalidCardDiagnostic` (`src/adapters/a2a/card.ts:272-277`) builds one
string per call:

```text
invalid agent card input (<reason>): <discoveredFrom>; see docs/rubric/a2a-card-input.md
```

- `<reason>` is one of the three failure classes above.
- `<discoveredFrom>` is the fixture path (suite path) or the absolute card
  path (single-file path).
- The trailing clause cites this rubric by path, satisfying the charter's
  cite-a-normative-source rule for this diagnostic.

The string is byte-stable: fixed text per class, no timestamps, no
randomness, no locale-dependent formatting.

The same string is present on both surfaces:

- **Human output.** The single-file guard prints it as one stdout line via
  `formatInvalidCardDiagnostic` (`src/cli/index.ts:553`); the suite renders
  it as the FAIL-line suffix `  FAIL <id>: <description> — <error>` inside
  `formatA2aSummaryHuman` (`src/cli/index.ts:1999-2030`).
- **Structured results.** The suite grader returns the diagnostic through
  `erroredResult` (`src/adapters/a2a/index.ts:388-398`): `passed: false`,
  `skipped: false`, `errored: true`, `detail.error` carrying the diagnostic,
  before any lint or JWS step. `--json` carries `detail` unchanged; the
  report projection `projectA2aStaticCase` (`src/cli/report/static.ts:608-629`)
  forwards `detail.error` as the case's `error` field.

A control can never invert an errored case: `applyControlInversion`
(`src/adapters/a2a/index.ts:353-368`) returns skipped or errored results
unchanged, so an invalid-input case always counts as a failure.

## Exit-code mapping

Re-derived from the landed tree (post-guard-insertion anchors):

| condition | exit | source |
|---|---|---|
| all cases conform | 0 | `doA2aRun` (`src/cli/index.ts:1950-1992`) |
| any case failed — including invalid-input | 1 | `failed` (`src/adapters/a2a/index.ts:637`) via `erroredResult` (`src/adapters/a2a/index.ts:131`) |
| manifest load/run error (ExecutionError raised) | 2 | `ExecutionError` (`src/cli/index.ts:1977-1979`) thrown, caught by the handler at `exitCode = 2;` (`src/cli/index.ts:3534`) |
| single-file unparseable card | 1 | guard at `parseAgentCardResult` (`src/cli/index.ts:549-555`) |

Per-case fixture read failures are failed cases, not manifest errors: the
sibling `erroredResult` (`src/adapters/a2a/index.ts:122`) keeps them in the
`failed` count, so they exit 1 like any other failed case.

## Gap status

This document is a NEW gap closure: the A2A adapter's parse-failure check now
cites a published rubric instead of an in-code string alone. `RG-006`
(`docs/rubric/recorded-gaps.md:74-82`) is NOT closed by it — RG-006 lists the
tools, memory, heartbeat, and crosslayer adapters with status
`accepted-tradeoff`; a2a is not one of its four adapters, and
`docs/rubric/recorded-gaps.md` is otherwise unchanged by this closure: the
branch's only edit to it is the five-anchor re-pin recorded as tasks.md R-9.