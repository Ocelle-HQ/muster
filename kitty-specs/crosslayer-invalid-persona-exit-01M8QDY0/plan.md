# Implementation plan — RFC-1-invalid crosslayer persona

## Technical Context

**Language/Version**: TypeScript 6.0.3 strict on Node 22.23.5.
**Primary Dependencies**: Existing frozen pnpm 10.27.0 lockfile and Vitest 4.1.9. No new runtime dependency.

One WP for a narrow runtime change, CLI compatibility controls and user documentation. Use existing TypeScript, RFC-1 resolver, Commander entry point and Vitest. No new dependencies, runtime network, manifests, path rules or new user-visible status code.

1. Reproduce the three research controls on the integration base. Keep separate stdout/stderr/status for human/JSON and preserve clean snapshots; add a valid graded-mismatch and ordinary failure/continuation control. Use copied benign inputs only.
2. Introduce a domain exception at the existing strict persona error-violation branch in src/crosslayer/composition.ts. Preserve message construction and successful/warning-only behavior. In src/crosslayer/manifest-runner.ts rethrow this specific error before per-case evidence/result creation. Update the case runner's documentation of its exception boundary; retain order and catch behavior for all other cases. Leave the existing manifest validation/containment block untouched.
3. Reuse the CLI's existing ExecutionError catches. In src/cli/index.ts only guard the existing automatic missing-endpoint fallback against mistaking this type for its separate configuration condition if its diagnostic happens to contain the words “endpoint” and “required”. No broad catch reorganization, message-based persona classification, eager all-case preflight, report-model change or unrelated CLI rewrite. All modes reaching shared assembly get the same typed classification; unexecuted/skipped cases stay unexecuted.
4. Add focused integration/CLI tests, including a replacement mutation which omits only the typed rethrow and must restore baseline red. A spy/observation must prove the invalid-first sibling was not executed, without live services. Verify side-report parity against the existing failure-path mechanism and retain existing fallback, missing-expected, missing-fixture, behavioral error and relative path tests.
5. Update site CLI reference and one Unreleased/Fixed changelog entry with the caller-visible transition, streams and stop behavior. Use a distinct adjacent existing bullet (e.g. #90) to reduce collision with #86. Coordinate #123 through normal integration: no shared path-guard edits/tests or separate dependency. Review and re-run affected gates if main moves.
