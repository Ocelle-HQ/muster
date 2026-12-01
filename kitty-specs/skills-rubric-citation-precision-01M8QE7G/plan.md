# Implementation plan

## Technical Context

**Language/Version**: TypeScript 6.0.3 strict on Node 22.23.5.
**Primary Dependencies**: Existing frozen pnpm 10.27.0 lockfile and Vitest 4.1.9. No new runtime dependency.

## Technical context

TypeScript ESM, Node 22.23.5 for local proof, pnpm 10.27.0, TypeScript 6.0.3 and Vitest 4.1.9 resolved from the frozen package lock. The corpus gate is a local Node script and existing Vitest file; current CI already runs the strict test compiler, production build and runtime suite. No dependency or action changes.

## Implementation concern map

| ID | Work package | Change |
| --- | --- | --- |
| IC-01 | WP01 | Capture the generic checker’s green baseline and the audit table. Add the precise real-taxonomy test first and record its red result on the unchanged document. |
| IC-02 | WP01 | Correct the return citation, normalize the two type references to the full repo path, and retain every other verified line and grading statement. |
| IC-03 | WP01 | Compare observed source snippets and run the existing scripts/tests. Temporarily restore the old return and the comma-separated type citation in separate copies or separate restored runs. Record controlled reds and restored green. |

## Verification

Run the exact scoped test file, production and test typechecks, and the canonical rubric and register scripts. The new test reads the real taxonomy via repoRoot and parses citations with `extractCitations`. It asserts presence/count per required marker and path, then reads each actual source span. For the returned field, verify the final trigger verdict context (case ID, both axes and control indicator), distinguishing a same-named property in another object. For the interface, verify the declaration and its four fields; no hardcoded markdown row number or complete-document snapshot. Keep the current broad document checks. Use disposable mutations and record which targeted assertion each triggers. Orchestrator owns the hosted check on the clean PR head.
