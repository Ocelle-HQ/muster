# Feature specification — Check test TypeScript in CI

**Mission** `ci-test-typecheck-01M8J491` · **Type** software-dev · **Status** Revised after R4 · **Created** 2026-11-28
**Mission ID** `01M8J491BHQG895CTACCEW9P06` · **PR branch** `feat/ci-test-typecheck`

## Problem and source

> No TypeScript type-checking is applied to any file under `tests/` by anything this repo runs

The issue records that Vitest reported zero type errors even when a string variable in a test was assigned a number. A separate tests-inclusive compiler project reported TS2344 when the production `CaseVerdict.stale` field was renamed and a test still used the old key. These are reported observations from the review of PR #105, finding PR-FRESH-R2-003. The issue cites no ADR and has no separate “Done when” section. The acceptance criteria below operationalize its requested outcome. [Issue #106](https://github.com/Ocelle-HQ/muster/issues/106)

## User scenarios

1. A contributor changes a production type used by a test. Running the same test type check locally as in CI identifies the affected test and returns failure before merge.
2. A reviewer opens a pull request adding a test or a standalone TypeScript test helper. Both enter the compiler program automatically. A type error blocks the CI job even when runtime assertions pass.
3. A maintainer runs the production build and uses the emitted CLI. The build retains its existing output layout and schema, and every current offline runtime check still runs on a clean change.

## Requirements

| ID | Requirement |
| --- | --- |
| FR-001 | Strictly type-check every `tests/**/*.ts` file, including nested tests and unimported helpers, against the repository's production types. Include new matching files automatically. |
| FR-002 | Run the reproducible local command as an unconditional step after dependency installation in the existing required build-test job, on every pull request (including forks) and push to main. Apply no path, event or fork filter to the step. Propagate its nonzero status to the job. |
| FR-003 | Triage all diagnostics exposed by the inclusive compiler program. Map each diagnostic (or group with the same cause) to its correction and identify the assertions or type guards it preserves. Allow narrowly scoped, accurate typing for the particular imported scripts/*.mjs modules whose missing types cause diagnostics. Match their actual exports, parameter and return shapes. Preserve the behavioral checks and the type-derived discrimination-control guard. |
| NFR-001 | Use the repository's Node 22 and frozen pnpm installation. After installation the check must run offline, emit no build artifacts and report the failing file, location and compiler diagnostic. |
| C-001 | Preserve strict production compilation, public types and package output, including declarations, the CLI at its current path and the copied RFC1 schema. Keep tests out of the published build. |
| C-002 | Preserve the CI workflow name and triggers, the Release workflow subscription to successful CI on main, and the required check names `build + test (Node 22)` and `sonarcloud scan` under active ruleset 17756364. Preserve the Sonar job’s `needs: build-test` dependency and existing push/same-repository PR predicate, offline unit and CTS fixture suite, both CLI smoke commands, and the existing Sonar coverage and quality-gate behavior including the fork condition. |
| C-003 | Limit changes to test type-check wiring, directly relevant guidance and corrections for newly visible test diagnostics. Preserve strictness, test discovery and assertions. Broad exclusions, diagnostic suppression and casts that bypass a failing guard cannot satisfy acceptance. |

## Acceptance evidence

| ID | Reproducible observation | Traces to |
| --- | --- | --- |
| SC-001 | Before remediation, plant the issue's temporary `const x: string = 12345;` in the discrimination-control test. Run both `pnpm typecheck` and `pnpm exec vitest run --typecheck tests/cassette/discrimination-control.test.ts` on the baseline. Capture their green results and the tests-inclusive compiler's red file-specific assignment diagnostic. Record commands, exit codes and baseline revision. Remove the probe and inventory remaining diagnostics before fixing them. | FR-001, FR-003, NFR-001 |
| SC-002 | After remediation, confirm compiler membership for every tracked TypeScript file under tests. Add a temporary, unimported nested helper with the same assignment fault. The exact CI command exits nonzero and identifies that helper. Remove it and show the same command exits zero. | FR-001, FR-002, NFR-001, C-003 |
| SC-003 | Temporarily rename the production `CaseVerdict.stale` key. The CI command exits nonzero and identifies the stale `Pick<CaseVerdict, …>` in `tests/cassette/discrimination-control.test.ts`. A production-only diagnostic is insufficient evidence. Restore the field and verify the clean command passes. Retain the real guard as regression coverage. | FR-001, FR-002, FR-003, C-003 |
| SC-004 | Locally, from a frozen install and clean build directory, run the type check, production build, full runtime suite, both built-CLI smoke commands and coverage command. Check the CLI, declarations, copied schema, LCOV output and absence of tests in dist. Inspect workflow wiring against FR-002 and C-002, including failure propagation. On the ordinary clean PR, record the hosted build check and the Sonar result appropriate to its event and fork predicate. Keep fault injection local (SC-002/03). | FR-002, NFR-001, C-001, C-002 |

Use reversible working-copy probes and retain their command evidence. The implementation plan may select an effective Vitest project or a dedicated no-emit compiler invocation as allowed by the issue. The acceptance boundary is the observed compiler membership, diagnostics and CI exit status.
