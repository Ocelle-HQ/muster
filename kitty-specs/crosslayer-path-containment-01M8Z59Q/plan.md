# Implementation plan

## Technical Context

**Language/Version**: TypeScript 6.0.3 strict on Node 22.23.5.
**Primary Dependencies**: Existing frozen pnpm 10.27.0 lockfile and Vitest 4.1.9. No new runtime dependency.

Technical context: TypeScript, Node 22, pnpm, Vitest; native filesystem and path APIs, existing report binding and planner. No external runtime dependency. One WP owns the two reader sites and planner integration so preflight, actual consumption and report observation change together.

IC-01: Implement a narrow crosslayer resolver/reader with injectable path and metadata operations, bound to one manifest invocation. Reject disallowed/unverifiable policy before content access. IC-02: Integrate case includes, ordinary static/behavioral composition and the actual planner callback; preserve ordered preflight and public logical identities. IC-03: Exercise benign injected decisions, positive content/capture, filtering/dry-run and focused compatibility checks. Keep default reader for unrelated direct composition consumers. For existing missing fixtures, distinguish native I/O error from boundary rejection rather than changing status for unrelated input.

Verification uses the explicit new neutral tests, existing benign static test selections and typechecks/build with no provider credentials. Inspect the existing suite's case names before running any wider test that could construct an unsafe fixture. Do not run issue reproduction recipes. GitHub CI/Windows execution, if available later, is recorded separately from portable path-unit coverage.
