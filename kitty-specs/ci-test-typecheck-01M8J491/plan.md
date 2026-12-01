# Implementation plan — Check test TypeScript in CI

**Branch** `feat/ci-test-typecheck` · **PR target** `main` · **Mission** `01M8J491BHQG895CTACCEW9P06` · **Date** 2026-11-28 · [Approved specification](spec.md)

## Summary

Add one dedicated strict test compiler project and run it in the existing required build job. Repair the 45 baseline diagnostics as part of the same green change. Preserve the production compiler project, emitted package and Vitest runtime suite. One implementation WP can own the fixes and gate together. [Probe and diagnostic inventory](research.md)

## Technical Context

**Language/Version**: TypeScript 6.0.3, ES2022, ESM/NodeNext, Node 22 (probe 22.23.5).
**Primary Dependencies**: pnpm 10.27.0, Vitest and coverage-v8 4.1.9, Ajv 8.20.0. Use existing lockfile resolutions.
**Storage**: Filesystem only. Temporary probes and build comparison outputs belong in isolated scratch directories.
**Testing**: Strict no-emit compiler, compiler-membership comparison, two local regression controls, runtime Vitest and CTS fixtures, CLI smoke and LCOV/Sonar.
**Target Platform**: Local Node 22 and GitHub Actions ubuntu-latest on PRs and pushes to main.
**Project Type**: Single pnpm package with separate production build and test configuration.
**Performance Goals**: One test compiler invocation per build-test job, with a separate runtime-only Vitest run. Existing static CLI budgets apply.
**Constraints**: Offline after frozen install, no new package or action, no change to production type contracts, CI identities or package layout.
**Scale/Scope**: Baseline has 100 TypeScript files under tests, including the standalone A2A fixture server. Twelve files currently surface diagnostics. Future files enter by glob.

## Charter check and project structure

Pre- and post-design gates pass against the repository charter. Strict tsc and full Vitest/CTS suites remain mandatory, the Sonar new-code gate and fork predicate remain in place, and the owner reviews the PR before merge. Implementation follows locked design. This change introduces no service, persistent entity, API or database migration. The command contract is a zero exit on a clean program and a nonzero status with located diagnostics on errors.

## Implementation concern map

| Concern | Owner surfaces and scope | Dependencies, split guidance and requirements |
| --- | --- | --- |
| IC-01 · Establish the red control and production baseline | Isolated baseline checkout and evidence only. Reproduce SC-001, inventory diagnostics and build the baseline package before changing wiring. | First technical activity. Capture the exact revision and runtime versions. SC-001, C-001. |
| IC-02 · Define the local command | Own new `tsconfig.tests.json`, `package.json`, `vitest.config.ts` and build/test guidance in `AGENTS.md`. Extend root compiler options, override rootDir to the repo root, set noEmit, include src/**/*.ts and tests/**/*.ts and replace the inherited exclusion with dist and node_modules. Add `typecheck:tests` running `tsc --noEmit -p tsconfig.tests.json`. Retain the current production-only `typecheck` command. Remove Vitest’s misleading built-in test.typecheck block, preserving include and coverage configuration. | After IC-01. Does not edit root tsconfig, build or packaging. Distinguish the two local commands in guidance. FR-001, FR-002, NFR-001, C-001. |
| IC-03 · Fix strict diagnostics | Own the twelve test files inventoried in research, the two module-specific script declarations and the obsolete type-check wiring comment in `tests/cassette/discrimination-control.test.ts` (comment only, preserve the original ReplayVerdict Pick). If shared, own one small cassette test-side capability assertion helper. Preserve assertion semantics according to the inventory. | Use IC-02’s compiler while repairing. Group by cause for review, keep one file owner per group. Check related cases in a file before accepting it. FR-003, C-003. |
| IC-04 · Wire the required gate | Own only `.github/workflows/ci.yml`. Add a plain shell step after frozen install in build-test running `pnpm typecheck:tests`. No event/path condition, status masking, step-level continue-on-error or fork exception. | IC-02 and IC-03 must both pass before shipping. Keep CI name, triggers, existing jobs, step commands, dependency graph, gates and release workflow contract. FR-002, C-002. |
| IC-05 · Prove the combined change | Verification evidence belongs in the implementation review/PR, with local scratch probes. Record diagnostic-to-fix links and assertion coverage for every group. | After IC-02 through IC-04. Verify SC-002 through SC-004 and R5 carry below. Negative controls stay local. |

Group all concerns into one WP with a single owner and a single green implementation commit at hand-back. IC-02 owns the package script and IC-04 consumes that exact name. Both cassette test files use a common checked capability signature when invoking tool chat. Treat worktree-local edits and fault injections as intermediate state. Only the restored, fully passing tree is eligible for the CI-bound branch.

## Overlapping changes

Coordinate with #109 on skills-trigger type imports, #125 on the register-schema module and tests, and #118/#119/#127 on the SOP runner and its tests. Keep the issues independent. If an overlap lands on main first, rebase the implementation lane onto current main, refresh the baseline and diagnostic inventory, reuse compatible fixes, and retain every upstream assertion and contract. Rerun membership, both negative controls, affected suites and full clean acceptance on the rebased candidate.

## Verification and carried findings

1. Reproduce the red-first controls recorded in research. From an isolated clean baseline, run a frozen install and build. Save a sorted relative path manifest of all dist files and SHA-256 hashes keyed by relative path for every emitted declaration and the copied RFC1 schema.
2. On the candidate, compare normalized `pnpm exec tsc -p tsconfig.tests.json --listFilesOnly` paths with every tracked tests/**/*.ts path (including top-level and nested files). Require an empty missing set. Temporarily add an unimported nested helper containing the SC-002 assignment error. Run `pnpm typecheck:tests`, verify the helper path, TS2322 and nonzero exit, remove it and repeat for zero. Independently rename only the production CaseVerdict.stale member, require a nonzero result and the TS2344 stale Pick diagnostic in discrimination-control.test.ts, then restore and rerun green. Evidence includes commands, status, diagnostic lines and clean restoration.
3. From the same frozen toolchain, use a clean candidate build directory. Verify no emitted files from the no-emit check, run production `pnpm typecheck`, `pnpm build`, `pnpm test` and `pnpm test:coverage`. Verify nonempty coverage/lcov.info. Exercise both built smoke commands verbatim from ci.yml. **Spec R5 S1 carry** requires identical baseline/candidate dist path manifests, byte-identical declaration files and byte-identical copied schema. Confirm dist/cli/index.js exists, schema bytes equal the source schema and no tests appear in dist. Compare package.json structurally with the baseline: the only permitted delta is scripts.typecheck:tests. Verify identical files and bin fields, unchanged non-dist publish roots and no tests published. When safe, compare sorted path manifests from baseline/candidate dry-packs with lifecycle scripts disabled, after the independent clean builds. Report mismatches before hand-back.
4. Inspect workflow wiring against ruleset 17756364. Preserve `CI`, `build + test (Node 22)`, `sonarcloud scan`, `needs: build-test`, the push/same-repo PR fork predicate and the Release workflow subscription to successful CI on main. On the ordinary clean PR capture its head SHA, run URL, type-check step status and both check conclusions (including the event-appropriate Sonar result). Hosted results are obtained during PR verification. Local negative evidence proves failure propagation alongside the reviewed unconditional shell step.
