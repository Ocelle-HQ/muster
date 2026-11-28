# Evidence: muster#97, judge reason reaches the SOP suite report

Branch: `fix/97-judge-reason-op`, from `origin/main`. Results below were measured before the commit.

## History

A first attempt was written before this Op was opened, on
`fix/97-openclaw-sop-judge-reason`. It is kept in a git stash and was not applied
here. The same agent wrote both, so this is not an independent implementation.

## Change

`SOPGrade` has an optional `reason`: the whole judge reply (trimmed), the caught
error message, or a fixed note for `TRIVIAL_REFUSAL`. It is left out for a blank
reply. It is always included, with no flag. Grading logic is unchanged. Rubric
and comment line citations were updated.

## Test-first

Before the production change, with the path workaround below, four new tests
failed (three judge unit tests and one serialised-report test). The blank-reply
test passed already.

## Results (Windows 10, Node 23.11.0, pnpm 10.27.0)

- typecheck, build, rubric citation check: pass.
- openclaw-sop tests with the temporary workaround: 240/240 (count includes
  typecheck-mode repeats). The workaround was removed afterwards.
- Full suite, no workaround: 56 failed with the change, 55 on main. By test name,
  the only added failure is the new serialised-report test; it hits the existing
  Windows bug (a backslash path inside double-quoted YAML in `judgeManifestYaml`)
  and passes with the workaround.

## Gaps against the charter

- The full suite is not green on this machine. Linux CI has not run.
- Node 23.11.0 was used; the project declares Node 22.
- SonarCloud and new-code coverage were not measured.
- Standalone Op: no mission spec, plan or tasks were created.
- No independent review.
- DIRECTIVE_051: no dependency added or changed; install used the frozen lockfile.

## Reviewer note

Error messages can include an excerpt of the provider's HTTP error body. They
were already logged to the console; they are now also saved in the report.
