# Implementation Plan: Check expected static skills violations

**Branch**: `feat/static-skill-violations` | **Date**: 2026-11-28 | **Spec**: [spec.md](spec.md)

## Summary

Grade optional manifest expectations after a static skill check completes. Deliver the change as one green WP on `feat/static-skill-violations`, for a PR into `main`. The approved specification resolves the comparison contract. No operator decision, endpoint or data migration is required.

## Technical Context

**Language/Version**: TypeScript 6.0.3 with strict checking, Node 22.23.5
**Primary Dependencies**: Existing CLI, skills adapter and manifest validator, installed with pnpm 10.27.0 and the frozen lockfile
**Testing**: Vitest 4.1.9 through the existing in-process public CLI harness
**Storage**: Local YAML manifest and skill directories
**Scope**: Static case verdict and adjacent tests and explanatory text. A nested existence check costs at most the declared count times the actual finding count for each case. No new packages, workflows, images, actions or pins.

## Charter Check

The CLI already owns grading and adapter dispatch. The change introduces no core-to-adapter import, secret, new public schema or external service. The first technical step reproduced the false pass on the product baseline. The same red-first check travels with the implementation. [Probe and tool versions](research.md)

## Implementation concern map

| Concern | WP01 owner and files | Implementation and dependency |
|---|---|---|
| IC-01 | CLI regression author, `tests/skills/cli.test.ts` | First, use the existing `run` and environment-scoping helpers. Create and clean up temporary manifests with relative skill paths. Establish the cross-pair red case from research before editing the grader. |
| IC-02 | CLI implementer, `src/cli/index.ts` and comment in `src/adapters/skills/schema.ts` | After IC-01, make the CLI descriptor's violations array optional. On the completed-run path, require boolean agreement and an actual matching pair for every declared entry. Inspect non-null object entries safely and compare both fields on one actual item. Keep original findings, return shape and catch path intact. Correct the stale schema comment without changing validation. |
| IC-03 | Same WP, `tests/skills/cli.test.ts` | Exercise the acceptance matrix below after IC-02. Keep the original CTS independent. Include both red test and fix in the green WP. |
| IC-04 | Same WP, RG-010 in `docs/rubric/recorded-gaps.md` and its site copy `site/src/content/docs/rubric/recorded-gaps.md` | Once IC-03 passes, append the same dated “Resolved” note to the historical RG-010 entry in each copy. Explain the current pair-subset behavior and cite the public CLI regression. Preserve historical evidence, enumerated register IDs and original status vocabulary. |

One lane owns all four concerns. The first and third concerns intentionally share a test file. No independent code split is needed. Implement the predicate local to the CLI using the existing violation representation and JavaScript array operations. Leave manifest schema validation, finding generation, aggregate counting, behavioral dispatch, and human/JSON formatting on their existing paths.

## Acceptance and verification

The post-spec squad carried E-1 through E-4 into implementation. E-1 drives the same-finding negative, E-2 and E-3 drive offline repeatability, invocation directory and mixed totals, and E-4 drives safe handling of accepted malformed entries.

| Criterion | Public CLI evidence |
|---|---|
| SC-001 | Begin with the scratch cross-pair reproduction, then assert exit 1, failed totals, actual findings and absence of an execution-error flag. For that fixture, independently compute the existing validation result by parsing the same directory and concatenating semantic and layout results in their current order. Assert deep equality with the full CLI findings array, including messages, sections and duplicates. Also exercise wrong path, wrong severity, one missing pair among several, and matching pairs with the wrong boolean. |
| SC-002 | Use known actual semantic and layout pairs in reverse order, extra findings, a duplicate declaration, and ignored message/extra fields. Expect pass. Run omitted and empty expectations arrays on the same broken fixture with correct and incorrect booleans. |
| SC-003 | From the test process outside the temporary manifest's directory, invoke an absolute manifest path containing relative skill paths, with both MUSTER_ENDPOINT and MUSTER_BASE_URL unset, twice. Compare actual verdicts and ordered findings. Check JSON totals and human PASS/FAIL and exit 0/1. For a mixed manifest with no endpoint, assert behavioral skips contribute only to total and skipped. Reuse existing human SKIP coverage and extend JSON assertions that currently check only parseability and top-level success. |
| SC-004 | Table-test the six malformed entries from the spec on the same readable skill used in the cross-pair probe. Give each malformed case the correct boolean (false). Append a sibling using that same skill, the same boolean and the real (layout)/error pair. The sibling passes and the mismatch has no errored flag. A non-array property returns manifest error 2 before execution. A missing skill directory with expected false yields an errored, failed case with exit 1. |

Use `pnpm exec vitest run tests/skills/cli.test.ts tests/cts/skills-suite.test.ts tests/scripts/check-register-schema.test.ts` for focused verification. Run both register checker commands recorded in the research. Require a clean canonical result and compare the mirror diagnostics to the baseline. Verify identical dated RG-010 notes in both copies. Run `pnpm test:coverage` and confirm `coverage/lcov.info` is nonempty. Run `pnpm typecheck`, `pnpm build` and `pnpm test` before integration, recording any independently reproduced baseline failures separately. Confirm the tracked diff contains only the owned product files and intended mission artifacts. No generated files or dependency-lock edits are required.
