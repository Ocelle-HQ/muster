# Evidence: muster#97, judge reason reaches the SOP suite report

Branch: `fix/97-judge-reason-op`, from `origin/main`. The original branch measurements precede its commit. The pre-merge review results are recorded separately below.

## History

A first attempt was written before this Op was opened, on
`fix/97-openclaw-sop-judge-reason`. It is kept in a git stash and was not applied
here. The same agent wrote both, so this is not an independent implementation.

## Original branch change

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

## Gaps at the time of the original branch measurements

- The full suite is not green on this machine. Linux CI has not run.
- Node 23.11.0 was used; the project declares Node 22.
- SonarCloud and new-code coverage were not measured.
- Standalone Op: no mission spec, plan or tasks were created.
- No independent review.
- DIRECTIVE_051: no dependency added or changed; install used the frozen lockfile.

## Pre-merge review of PR #118

The original branch persisted the caught exception message in each ERROR grade.
Provider exceptions can include HTTP response body excerpts. The regression test
used a mock client that threw a synthetic marker and reproduced the disclosure
in both serialized swap grades.

The reviewed fix persists the stable reason `Judge call failed.` for thrown
calls. The test verifies that the marker is absent from the serialized result,
both grades record ERROR, the run fails and the pass count is zero. The existing
stderr warning continues to log the exception message. All 20 tests in
`tests/adapters/openclaw-sop/judge.test.ts` passed locally after the fix.
