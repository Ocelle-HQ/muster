# Classify an invalid RFC-1 persona as a crosslayer execution error

Issue #70 reports: “a persona fixture missing a required RFC-1 key, e.g. `voice`” is swallowed as an ordinary failed crosslayer case. The issue offers a narrow propagation change or documentation of the current behavior. No ADR or separate “Done when” section is cited.

A caller must distinguish a completed composition grade from an input that cannot produce a valid composition. Select the narrow propagation option: when an executed persona layer has RFC-1 strict-validation error violations, use the existing execution-error outcome. This changes exit 1 to 2 for that condition and ends that manifest run at the offending case. Consumers that currently inspect per-case diagnostics or expect later siblings to continue must instead inspect stderr and correct the persona.

| ID | Requirement |
| --- | --- |
| FR-001 | Identify the existing strict RFC-1 error-violation branch in persona resolution by a typed domain error, preserving its section, field and reason. Propagate its identity through the case runner. Use the existing crosslayer CLI execution-error boundary. |
| FR-002 | At the first such invalid persona actually encountered, stop dispatching further cases. The CLI returns 2, emits the normal execution diagnostic on stderr and emits no native human or JSON case summary. Normal command filtering, skip eligibility and successful results are unchanged. |
| FR-003 | Preserve ordinary failed grades as exit 1. Keep the existing per-case treatment/continuation for other case errors, missing-fixture results, missing expectations, and behavioral endpoint-run errors. Evidence and optional side reports follow the established fatal command path; legacy shapes on unaffected paths are unchanged. |
| C-001 | Changes concern only the strict persona validation boundary. Keep manifest path containment and Windows behavior (#123), fixture paths, RFC-1 validation rules, public CaseResult/ManifestRunSummary shapes, cassette protocols and endpoint setup unchanged. |
| NFR-001 | Demonstrate classification offline with a benign schema-invalid persona; no network, credentials, live provider, or timing assumptions. |

## Success criteria

- SC-001. A formerly valid committed benign RFC-1 persona with only the required voice section removed triggers the specific typed exception and keeps its voice/Appendix E diagnostic. Human and JSON static-only CLI runs each exit 2 with empty stdout and actionable stderr.
- SC-002. In a selected invalid-then-valid suite, no completed summary is returned and the valid sibling is never dispatched after the fatal error (observe dispatch/assembly, not merely absent stdout). When selected after a clean case the exception still aborts without a partial native summary. Preserve existing per-case continuation for unrelated fixture failures and behavioral grading errors.
- SC-003. The untouched version of the same benign input continues to pass; a completed ordinary static expectation mismatch continues to exit 1 with a findings array. Exercise missing expected/skip independently: absent findings is not a classifying condition. Preserve endpoint-free skip/filter paths. When --report is present, preserve the normal fatal side report, exit 2, empty case list, zero counts and “Execution stopped before grading” summary, with the same CLI streams.
- SC-004. Verify source and built CLI, strict product/test checks, focused crosslayer tests and the normal release/CI checks. Restore all scratch probes and record the scoped changes.
