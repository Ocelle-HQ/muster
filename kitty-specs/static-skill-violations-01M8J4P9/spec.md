# Check expected static skills violations

**Mission** `static-skill-violations-01M8J4P9` · **Type** software-dev · **Branch** `feat/static-skill-violations`

## Problem and decision

A fixture author can declare an expected error and see a passing case even when a different error caused the skill to fail lint. Issue #74 reports that “only `expectations.ok` is checked” and asks for a decision on “exact-match, subset-match, or rule-ID-only comparison semantics”. The issue cites the M5 scope guard and issue #59. It supplies no separate “Done when” section or ADR. [Issue #74](https://github.com/Ocelle-HQ/muster/issues/74)

Use the original skills CTS contract for the CLI. WP04 requires that “for each expected violation in `expectations.violations`: assert a violation exists with the matching `path` and `severity`.” The CTS implements this with an independent existence check for each declaration. An author may list only the findings relevant to the fixture. An empty list therefore claims no specific findings. [WP04](../skills-adapter-01KTYKNX/tasks/WP04-fixtures-and-runner.md#L506-L514) · [Executable CTS contract](../../tests/cts/skills-suite.test.ts#L138-L160)

## Functional requirements

- **FR-001**: On a completed static case, derive actual `ok` from the combined semantic and layout findings. Any error makes it false. The case passes exactly when actual `ok` equals the declared boolean and every declared violation has a match.
- **FR-002**: Match both `path` and `severity` by exact equality on the same actual finding. Ignore messages, other fields, and declaration order. Allow extra actual findings. One actual finding can satisfy repeated declarations of the same pair.
- **FR-003**: Treat an omitted violations property or an empty array as zero required pairs. Continue to check the boolean in both cases.
- **FR-004**: Honor the current manifest schema. A present non-array violations value fails manifest validation before case execution. Within an accepted array, an entry lacking a usable pair (including null, a scalar, or a missing or wrongly typed field) cannot match and fails the completed case as an expectation mismatch.
- **FR-005**: A mismatch sets the case's `passed` to false and contributes to the failed count. Return the full actual findings, in their existing order. Reserve `errored: true` for execution failures such as an unreadable fixture, which fail regardless of expectations.

## Quality requirements and constraints

- **NFR-001**: Repeated static-only runs with identical inputs produce identical verdicts and findings through the public CLI. Static-only runs work offline without endpoint configuration or credentials.
- **NFR-002**: Preserve the existing JSON fields, human summary and case formatting, and aggregate counting rules. A completed run exits 0 if all non-skipped cases pass, or 1 if any fail. Manifest read, parse and schema failures retain exit 2.
- **C-001**: Scope grading changes to static cases in `muster skills run`. Preserve behavioral execution and skip handling, manifest-relative paths, and the existing validators and findings.
- **C-002**: Use the existing path and severity fields and keep the current manifest acceptance boundary. Rule IDs, new output fields and new configuration are outside the mission.

## Success criteria

- **SC-001**: CLI regressions exercise a completed fixture with matching boolean but wrong path, wrong severity, or one missing pair among several declarations. Include a cross-pair case where the declared path and severity occur on different actual findings and no single finding contains the declared pair. Each mismatch fails with exit 1, counts as failed, returns real findings, and has no execution-error flag. A matching pair cannot rescue a wrong boolean.
- **SC-002**: CLI regressions pass for matching subsets drawn from semantic and layout findings, including extra actual findings, reordered declarations, duplicate pairs and a differing message. Omitted and empty arrays pass for a matching boolean even with actual findings.
- **SC-003**: Run the same static-only manifest twice from outside its directory without an endpoint. Relative skill paths resolve against the manifest directory and both runs yield identical case verdicts and findings. JSON and human output reflect the case verdicts and totals, with exit 0 for an all-passing run and exit 1 for a failed run. A mixed run without an endpoint counts each skipped behavioral case in total and skipped only, excluding it from the passed and failed counts. Existing CLI regressions may supply this evidence wherever they assert the specified behavior.
- **SC-004**: For each representative entry below, the manifest is accepted, the affected case fails without an execution-error flag, and a following valid case completes and passes. A non-array violations property produces a manifest error (exit 2). A missing fixture with expected `ok: false` still yields a failed, errored case.

| Malformed entry within the array | Representative value |
|---|---|
| Null | `null` |
| Scalar | `17` |
| Missing severity | `{"path":"name"}` |
| Missing path | `{"severity":"error"}` |
| Non-string path | `{"path":17,"severity":"error"}` |
| Non-string severity | `{"path":"name","severity":true}` |
