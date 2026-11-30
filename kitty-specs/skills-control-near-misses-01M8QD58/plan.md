# Implementation plan

## Technical Context

**Language/Version**: TypeScript 6.0.3 strict on Node 22.23.5.
**Primary Dependencies**: Existing frozen pnpm 10.27.0 lockfile and Vitest 4.1.9. No new runtime dependency.

YAML fixture inputs feed the Skills CTS. TypeScript ESM, Node 22, pnpm and Vitest versions are pinned by the repository. Use the existing offline store and normal test entry points. Reuse the repository’s YAML loader and mock client.

## Implementation concerns

| ID | Work package | Change |
| --- | --- | --- |
| IC-01 | WP01 | Add the regression to the existing fixture-backed CTS test before editing the fixture. Guard the distinctive token found in the tool description, using a case-insensitive substring match. Keep the existing grader expectation. Make the assertion line-neutral by reusing expendable uncited comments or blanks so the rubric’s exact CTS citations retain their targets. Run the canonical citation checker immediately after T001. |
| IC-02 | WP01 | Replace only the eight canonical near-miss strings. Read the taxonomy and related example; keep one realistic adjacent request per unchanged topic and preserve order and frozen metadata. |
| IC-03 | WP01 | Remove the closed tracking clause in the example comment. Compare parsed before/after example YAML and canonical non-near-miss fields. Record the eight pairs for direct human review. |
| IC-04 | WP01 | Change only the deliberately misbehaving mock and its comment in the existing Skills CLI test. Select the canonical should-trigger entries explicitly and keep the rigged-tool-name check and original assertions. |

## Verification

Record the initial data-assertion failure and the restored green pass. Repeat the marker negative with one temporary entry on a disposable copy or restore immediately within the lane before handback. Run the existing `tests/cts/skills-suite.test.ts`, `tests/unit/skills-trigger.test.ts`, and `tests/skills/cli.test.ts` offline, including the canonical HIGH-1 CLI regression for a genuine bad-model control pass and warning. Run strict source/test typechecks and canonical rubric citations, then verify diff and file scope. If line-neutral placement is impractical, stop before editing the rubric and obtain a scoped allowance for the exact numeric citation offsets only. Required hosted gates remain with the orchestrator.
