# Implementation plan

## Technical Context

**Language/Version**: TypeScript 6.0.3 strict on Node 22.23.5.
**Primary Dependencies**: Existing frozen pnpm 10.27.0 lockfile and Vitest 4.1.9. No new runtime dependency.

## Technical context

Language/Version: Node 22 ESM, Cucumber.js 12.2.0, pnpm frozen lock. Testing: executable Gherkin plus existing Vitest native/guard contracts, offline fixtures and actionlint. Storage: per-run private candidate and public allowlisted evidence directory. Deployment: read-only hosted rehearsal; existing disabled Release workflow. Dependency boundary: dev-only, no public exports, production dependencies or shipped fixture bytes altered.

| Concern | Owner | Deliverable |
|---|---|---|
| IC-01 candidate, executable cases | WP01 | Extract four checked case operations from existing runner, execute them through real Gherkin steps. Preserve controlled destination and native assertions. |
| IC-02 measured evidence | WP02 after WP01 | Validate actual Cucumber completion and native rows, safe JUnit/report/receipt and upload binding through one pure admission predicate. Retire active external QA assets and holds only with replacement guard. |
| IC-03 release and hosted rehearsal | WP02 | Update release job, add isolated offline rehearsal and ensure both candidate-bound publication paths still fail closed. |

Run one known-good then mutate the packed candidate; demonstrate intended case failure. Mutation-test the shared gate with a healthy runner and invalid receipt under both fixed-mode callsites using publisher spies. Probe empty/missing or wrongly attributed data and synthetic transport failure. Inspect package tarball whitelist, bin/version, production closure, both typechecks, build, focused test suites, actionlint, existing release/confidence checks. Keep release disabled, preserve existing CI and governance history.
