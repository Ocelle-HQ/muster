# JUnit reports

Use `--report <dir> --report-format junit` on a report-capable command to write a JUnit status projection for a CI test viewer. Layer commands can request several artifacts with `--report-format json,md,junit`. Use the JSON v1 envelope for lossless storage or analysis and the [Markdown report](report-markdown.md) for human-readable evidence. JUnit is write-only and cannot reconstruct either artifact.

## One Case, Text Evidence

The [v1 evidence model](../rubric/report-evidence-model.md#outcomes-counts-and-observations) supplies the counts. Each suite maps to one `testsuite` and each case maps to one `testcase`. The root and each suite copy their own `total`, `failed`, `errored` and `skipped` values to `tests`, `failures`, `errors` and `skipped`. CI readers infer the passing count. Each testcase keeps its source ID and uses `muster.<layer>` as its classname, including in a merged report.

| Evidence | JUnit projection |
| --- | --- |
| Case outcome | A failed, errored or skipped case gets one `failure`, `error` or `skipped` element respectively. A passed case has no outcome element. Warnings and notes appear in `system-out` without changing the outcome. |
| Trials and k-of-n results | One case stays one testcase. Trial statuses, error text and findings are written in order as lines in case `system-out`. |
| Run groups | Labels, kind and supplied pass rates and thresholds appear in case `system-out`. Pass rates and thresholds also appear as suite property strings named `muster.case.<position>.group.<label>.passRate` and `muster.case.<position>.group.<label>.threshold`. Position is one-based within the suite. An unavailable group has an explicit kind and no invented rate. |
| Violations | Error-level case and trial findings go into one `failure` body for a failed case, including the two clauses of a contradiction when supplied. An errored case carries its error evidence in `error`. Findings on passing or skipped cases stay in the associated diagnostic text. Suite findings stay in suite `system-out`. |
| Typed evidence | The projection loses the evidence union and structure, including general measurements, rule metadata and report locations. The text and properties above are the surviving subset. |
| Transcripts | With `--report-include-transcripts`, already sanitized turns appear as role/content lines in `system-out` in source order. The text can still contain sensitive evidence. Check access to the artifacts and CI viewer before enabling transcripts. |

JUnit has no run-level exit verdict. A fatal result can have zero cases and a nonzero command exit; the projection preserves the actual case population. CI should use the command exit for its job result.

Suite `timestamp` or `time` in seconds appears only when `--report-include-timing` provides a single suite-addressable observation. Trial durations and ambiguous observations do not become suite totals. Merged reports with source-scoped timing subjects may omit timing because the recorded values cannot be attributed to a particular suite. Without timing data the XML is deterministic and contains no fabricated timestamps or durations.
