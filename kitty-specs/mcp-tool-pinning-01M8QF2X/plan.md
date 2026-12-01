# Implementation plan

## Technical Context

**Language/Version**: TypeScript 6.0.3 strict on Node 22.23.5.
**Primary Dependencies**: Existing frozen pnpm 10.27.0 lockfile, Vitest 4.1.9 and Ajv. Use the existing canonical JSON and report pipeline. Node fs and crypto provide read/write/hash functionality. No new dependency, action, runtime network client, report schema or security policy.

## Implementation concern map

| ID | Owner | Change |
| --- | --- | --- |
| IC-01 | WP01 | Capture legacy CLI red controls. Pin the upstream Tool field definitions and house rules. Implement typed local descriptor validation, pin hashing and tests. |
| IC-02 | WP01 | Register `tools pin` in the tools command block and delegate to the dedicated writer. Complete validation before publication. Publish only completed bytes and refuse existing destinations. Own canonical rubric and index entry. |
| IC-03 | WP02 | Add the optional `mcp` manifest case and strict opt-in mapping, pin parser and comparer. Refactor descriptor loading just enough to share one raw JSON snapshot with the old drift parser. Valid opted-in cases retain lint/drift and add MCP facts; invalid opted-in shapes produce findings while retaining lint. Existing unmodified cases keep the same output, exceptions and execution path. |
| IC-04 | WP02 | Project native MCP facts as ordinary `tools` findings and add CLI integration tests. Reuse existing report rule/fingerprint machinery with named stable discriminators; do not make a new report schema shape. Supply an offline example and guide. |
| IC-05 | WP02 | Change only the tools row of the fixture generator, regenerate JSON and direct Markdown/JUnit/stack derivatives, update the exact existing stack-count assertion, and verify canonical, scope, toolchain and #144 carry. |

Both WPs edit `src/cli/index.ts` in sequence. Keep additions within the tools section after existing canonical numeric citations (currently through :2194). Use a local module load in the new command if an earlier import would move those anchors. The compiler/test proof precedes hosted checks. The orchestrator owns the draft/landing boundary after #143.

## Race and compatibility boundaries

Opt-in manifest `mcp` references the case's existing `envDescriptorPath`. Avoid two reads of that descriptor for a single opted-in case. Separate malformed JSON/filesystem/config errors from reportable malformed tool entries. Retain the current legacy TOOLS.md parser, normalized drift findings and expectation semantics. Only add the optional MCP result on opted-in cases. The new validation gate cannot become green by inverting a pre-existing legacy `expect: fail`; see the CLI contract. Reject selection scenarios on an opted-in case so the check remains offline even with an ambient endpoint. Unmodified cases in a mixed manifest remain ordinary legacy cases and keep their original selection behavior.

Exercise producer and renderer fixture chains before merge. If #144 lands first, use its existing stable fingerprint and schema APIs. If #146 integrates first, record the affected fixtures and notify the orchestrator to carry them into #144. No copied upstream schema or programmatic external-reference resolution is needed.
