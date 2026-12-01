# Skills and A2A control outcomes

| Selected condition | Effective Skills case verdict | Retained evidence |
| --- | --- | --- |
| Declared control reaches a zero-error, observed raw failure by under-triggering as accepted by #76 | Passed | `isControl`, raw `graderRawPassed:false`, `controlDiscriminated:true`, original axes |
| Declared control reaches a raw pass or fails for the wrong reason | Failed | Raw bool, `controlDiscriminated:false`, original axes |
| Declared control encounters stale replay or any attempted-run error | Failed | Raw bool and `controlDiscriminated:false` when grading returned a raw verdict, original error counts and stale evidence |
| Fixture/setup error before grading | Existing failed/errored behavior | Existing error evidence |
| No endpoint/replay | Existing skip, contributes only to skipped totals | Existing skipped case bytes |
| Manifest case not declared as a control | Existing behavior | Existing case bytes |

JSON and human counters and exit reflect effective cases, while the raw grader remains unchanged. Native `passed` is the case outcome; `graderRawPassed` carries the original grader boolean for evaluated controls. The optional v1 file carries boolean `graderRawPassed` and `controlDiscriminated` in each evaluated control case’s `evidence.measurements`, with original rates and query counts in the existing aggregate group. Case status and case/suite/envelope counts reflect effective results. `controlDiscriminated = checkControlDiscriminated(raw).discriminated && !hasStale`. Here insufficient observations means zero observed runs on either axis, as in the predicate. Omit both additive fields and measurements from ungraded, skipped and undeclared cases. An unset source may still yield an overall exit 0 when all remaining cases pass, but skipped cases do not count as successful control evidence.

A2A retains its existing skip and error behavior and the same effective-vs-raw semantics for controls whose graders reach a verdict.
