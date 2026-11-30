# Implementation Plan: Aggregate versioned reports

**Branch**: feat/report-merge-aggregation | **Destination**: main through PR | **Specification**: [spec.md](spec.md)

## Technical Context

**Language/Version**: TypeScript 6.0.3 strict and Node 22.23.5
**Primary Dependencies**: Existing frozen pnpm 10.27.0 lock, Vitest 4.1.9 and Ajv 8.20.0, stock v1 schema plus validateReport
**Testing**: Isolated offline CLI and pure-function tests, #92 legacy byte harness, npm package inspection, full TypeScript/build/coverage checks

## Architecture and concern map

| Concern | Owner and dependency | Deliverable |
|---|---|---|
| IC-01 · merge invariants | WP01, independent | A pure mergeReports operation in src/core/report/merge.ts takes validated source basenames, unknown report values and caller toolVersion. Sort a copy, check version and input validation, merge suites/rules/observations, validate the result. Export via src/core/report/index.ts. Never mutate caller data. Test closure before registering commands. |
| IC-02 · CLI boundary and publication | WP02 after WP01 | Local discovery, controlled JSON parsing, canonical output/error handling and confined publication in src/cli/report/merge.ts. src/cli/index.ts only imports and registers a new report command group before buildProgram returns, using current VERSION, injected IO and command exit handling. Publish docs/guides/report-merge.md. |
| IC-03 · cross-repo artifact and release checks | WP03 after WP02 | Produce a canonical merged stack from the actual twelve #92 goldens, literal controls that distinguish invalid counts and references, docs regeneration, an exact archive allowlist update and package/CLI evidence. |

The first executable control checks aggregate counts against the independently observed 22-case total and validates the merged envelope through the same consumer path as every single source. Share M10's actual three-trial fixture without importing a Vitest test entry point. Keep native trial statuses uncounted. The case-identity contract is independent of stock schema uniqueness and has its own assertions. Preserve public finding fingerprints, recheck semantic references after rule union, and ensure root native failure/fatal decisions survive empty populations. No schema change or dependency upgrade is needed.

Implement discovery with bounded path joins over directory entries, a no-follow open (fail closed where unsupported), fstat regular/device/inode checks on the opened handle before reading against lstat discovery identity, and stable identity checks on the directory/destination and no arbitrary traversal. Check output existence/type/identity before any write and again when publishing. Reuse compatible local writer primitives where correct; the existing layer writer derives its own filename, whereas merge accepts a deliberately chosen direct-child name. Template or disk-staging helpers must never force imports from CLI into core. Cover stale prior output, failed parse, unrelated protected destination, accidental hard-link alias, symlink, unrelated Markdown and mixed directory contents. All error paths leave source and published output intact.

Before integration compare the source branch and the live #93 changes. #94 can import only its independent merge command helper in buildProgram; it does not change #93's format writer, published renderer type, or format option enum. Fold compatible changes through the orchestrator, run the frozen #92 legacy harness, and confirm unrelated src/core/merge.ts and schemas/report-v1.json show no change.

## Gate evidence

WP01 owns SC-001–003, SC-005–007 and SC-009. WP02 owns SC-004/006/008/010. WP03 closes SC-001/003–005/010–013 through real CLI, packed artifact and discrimination controls. Tests mutate counters and references, then remove sorting in disposable scratch to demonstrate failure and reversible restoration. The release gate runs pnpm typecheck, pnpm typecheck:tests, pnpm build, focused and full Vitest, coverage/LCOV and the official citation and register checkers. Record actual hosted CI/Sonar outcomes and documented fork/Dependabot exceptions separately; no hosted result has been run at design time.


## Acceptance errata from design review

Verify four separate failure mechanisms. (1) A malformed individual source must fail input validation before assembly. (2) Starting with all sources valid, inject a wrong bucket or dangling reference into an assembled candidate immediately before the final call to validateReport. The live output checker must reject it and emit no artifact. In isolated scratch bypass only that final call and show the boundary assertion fails; restore it. Use a test spy on the shared validator or a controlled assembly seam, without adding a public fault-injection flag. (3) Disable only the canonical sort and reverse source enumeration; require a byte mismatch. (4) Independently assert case identity distinctness and one preserved case/three ordered nested trials, since the v1 validator alone cannot detect every duplicate ID or promotion. Verify both known zero-case source exit 2 and exit 1 emit valid envelopes; invalid source exit 2 never publishes one. Include a stock-valid contradictory root and require the conservative verdict for both single-source and mixed input.

For filesystem races stage deterministic substitutions around the discovery/open and prepublication boundaries. Require rejection of different regular inodes and symlink substitutions, stable warnings, temporary cleanup and unchanged unrelated output. Invoke these controls through narrow private I/O seams where physical timing is flaky. Root and ancestors are trusted/stable, final root component cannot be a symlink. New output uses no-clobber publication; valid prior merge replacement is coordinated by same-destination lock and rechecked inode. Match both command and merge inputId grammar and reject hard links before accepting any prior output.
