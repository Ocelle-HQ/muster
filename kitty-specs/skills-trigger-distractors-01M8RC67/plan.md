# Implementation plan

## Technical Context

**Language/Version**: TypeScript 6.0.3 strict on Node 22.23.5.
**Primary Dependencies**: Existing frozen pnpm 10.27.0 lockfile and Vitest 4.1.9. No new runtime dependency.

TypeScript 6.0.3 strict ESM, Node 22.23.5 and pnpm 10.27.0. Existing YAML/Ajv, Vitest 4.1.9, v1 envelope and cassette APIs. Use pinned workspace tools and frozen offline store. Base `1802cef`, metadata-only child `d875208`.

## Implementation concerns

| ID | WP | Seam |
| --- | --- | --- |
| IC-01 | WP01 | Declare the optional property in the existing Skills manifest schema. Restrict exact item keys, compatible names, nonblank descriptions and allowed case types. Keep safe AJV diagnostics to schema location/reason, with no free-form description values. Retain the manifest's existing additional-properties behavior elsewhere. |
| IC-02 | WP01 | Preflight duplicate/reserved/target collision for opted-in cases only using the existing skill parser and target naming rules. Reject an opted-in effective target named with the grader's reserved control sentinel even when `isControl: false`. Prepare reusable case-local ordered tools before endpoint resolution or cassette enrollment. Reuse prepared definitions in case dispatch without rereading the target. No-field cases retain the exact normal target-construction and failure timing. |
| IC-03 | WP01 | Retain target slot zero and existing grade/side-report decisions. Test the actual CLI with injected payload capture and cassette with a synthetic raw client response. Comparison and report modules remain outside scope. |
| IC-04 | WP01 | Extend published CLI reference next to the Skills run control guidance; preserve other examples. |

## Proof

Record missing-feature red from a real CLI case, and red from a disposable tool order/drop mutation before restoration. Run targeted Skills tests, strict checks and canonical doc checker. For absent-field compatibility capture same-root baseline and candidate native stdout/stderr/status plus v1 artifact names/bytes under the existing offline fixture/replay harness; demonstrate offered raw request shape and cassette hashes with existing single-target evidence. Compare both healthy and failed #169 controls. Verify opted-in replay and stale outcomes with no selected live transport. Format and scope check. A full integration/hosted gate is owned by orchestration; numeric-only citation changes need explicit scope approval when required.
