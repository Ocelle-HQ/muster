# Implementation plan

## Technical Context

**Language/Version**: TypeScript 6.0.3 strict on Node 22.23.5.
**Primary Dependencies**: Existing frozen pnpm 10.27.0 lockfile and Vitest 4.1.9. No new runtime dependency.

TypeScript ESM, Node 22, pnpm 10.27.0, Commander and Vitest locked in pnpm-lock.yaml. Use the existing offline toolchain and native CLI harness. No new dependencies or schema revision.

## Implementation concerns

| ID | Concern | Ownership and strategy |
| --- | --- | --- |
| IC-01 | Source and raw verdict | WP01 owns the Skills-only CLI result construction in src/cli/index.ts. Evaluate only manifest-declared controls. Call the existing shared predicate with the raw TriggerVerdict, then require no stale observations. Set `controlDiscriminated = checkControlDiscriminated(raw).discriminated && !hasStale`. Keep both raw axes and raw bool, and use effective passed for the existing reduction. |
| IC-02 | Output parity | WP01 owns Skills result types and optional report projection in that same CLI block. Put boolean `graderRawPassed` and `controlDiscriminated` in case `evidence.measurements` and preserve existing aggregate axis rates. Omit both measurements and native fields for undeclared, ungraded and skipped cases. Preserve skipped/errored statuses and unaffected case bytes. Native human pass/fail and totals reflect the effective status. |
| IC-03 | Existing tests and public explanation | Existing tests expecting the CLI to return its raw verdict need narrowly scoped updates; keep the #73 mock route and the native grader warning assertions. Update only the affected Skills rows in the legacy report corpus. Use the SOP-independent Skills public reference section. |

The old direct CTS check contains the exact safeguards needed for error, evidence and threshold handling. A2A's boundary already follows the desired control contract and remains unchanged. The change is intentional for the Skills CLI's effective `passed` field. Existing consumers can use the new raw field when they need grader semantics.

## Verification

Record the current-main injected red before a product edit. Use real CLI command parsing and configured synthetic tool clients plus checked fixtures for static, missing, stale and A2A controls. Verify native human and JSON, saved v1, and direct CTS jointly. Run both strict checks, build, focused suites and canonical citation/register. If canonical citations shift, update only affected numeric anchors under narrow approval. Site build for the reference and hosted full/Sonar are exact-head gates.
