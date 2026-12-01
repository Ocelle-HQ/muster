# Implementation plan

## Technical Context

**Language/Version**: TypeScript 6.0.3 strict on Node 22.23.5.
**Primary Dependencies**: Existing frozen pnpm 10.27.0 lockfile and Vitest 4.1.9. No new runtime dependency.

TypeScript ESM, Node 22, pnpm 10.27.0, Commander and Vitest locked in pnpm-lock.yaml. Use the existing offline toolchain and repository gates. No dependency changes.

## Implementation concern map

| Concern | Implementation and ownership |
| --- | --- |
| IC-01 Configuration diagnosis | WP01 owns only the SOP CLI boundary in src/cli/index.ts. Replace the unconfigured fallback with a per-invocation client that notes whether chat was actually attempted and throws one safe constant. Keep the existing fallback model/base provenance and the source resolution order. After the runner returns, emit the constant once via io.errLine if it was called. |
| IC-02 Public contract | WP01 owns the SOP help and comments, and the SOP section of site/src/content/docs/reference/cli.md. Preserve the existing cassette instructions. |
| IC-03 Proof and dependent citations | WP01 owns scoped cases in tests/sop/cli.test.ts. Update only numeric anchors in docs/rubric/recorded-gaps.md if the canonical check proves that changed CLI lines displaced references, subject to the narrow shift allowance. |

The endpoint diagnostic is tied to actual use of the fallback, avoiding extra manifest parsing, false attribution for malformed or lint-only runs and guessing based on provider error strings. Ensure both the default fallback and the existing explicit-run override path share the same invocation-local client. Replay and record keep their own source selection and error semantics. No derivation from report content is needed. Exercise plain and standalone run-override fallbacks in the same process, then a clean invocation. Request and read an actual v1 JSON side artifact for one affected invocation, compare the established report evidence, and assert the unchanged failed case count.

## Gates

First capture actual current-main help, no-source behavioral human/JSON, static-only, and valid no-env cassette replay. Add the scoped red controls before implementing. Run focused SOP CLI/cassette/NI tests, source and test type check, build, canonical citation and register checks, the offline CLI cases and the site build for the changed reference. Full and SonarCloud gates from repository CI apply on exact PR head.
