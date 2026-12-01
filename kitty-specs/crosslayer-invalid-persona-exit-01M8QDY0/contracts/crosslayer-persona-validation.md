# Crosslayer persona failure contract

| Observable condition | Native CLI outcome |
| --- | --- |
| Selected persona produces error-severity RFC-1 strict violations during assembly | Execution diagnostic on stderr identifying the RFC-1 failures, no stdout/summary, exit 2; later cases do not run |
| Clean composition and expected result | Existing completed summary, exit 0 |
| Valid composition with a graded mismatch | Existing completed summary including static findings, exit 1 |
| Existing unrelated per-case fixture read/behavioral run failure | Existing per-case result and continuation; retain native aggregation |
| Missing expectation on its existing skip branch | Existing skip/counters and eligibility semantics |

Human and JSON modes use the same fatal classification. The existing report option may produce a separately versioned side file; it must retain the actual command exit and existing fatal projection behavior. Argument handling, scope filters, manifest loading, skip decisions and cassette execution retain their current rules. Only an RFC-1 error-severity validation result raised by the persona resolver triggers the new rule. Matching exception text or inferring the condition from missing findings would misclassify other errors.
