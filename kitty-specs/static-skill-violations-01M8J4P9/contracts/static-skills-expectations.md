# Static skills manifest expectations

For each completed static case, `muster skills run` combines semantic and layout findings. Actual `ok` is true when no finding has severity `error`. The case passes when its declared boolean equals actual `ok` and every declared violation has an actual finding with exactly the same path and severity.

| Declaration | Effect on a completed case |
|---|---|
| Omitted violations property or empty array | Requires only boolean agreement. |
| One or more path/severity pairs | Each pair must occur on a single actual finding. Additional findings, order and message text do not affect grading. Repeated declarations can share the same match. |
| Array entry without a valid pair | Fails the case as an expectation mismatch. Later cases still run. |
| Present non-array violations property | Manifest validation exits 2 before any case runs. |

A mismatch returns the complete actual findings in their existing order and counts as a failed case. An execution failure sets `errored: true` and fails even if the manifest expected a nonconforming skill. Completed runs exit 0 when all non-skipped cases pass and 1 if any fail. Static-only runs work offline. Relative skill paths resolve from the manifest directory. [Approved specification](../spec.md)
