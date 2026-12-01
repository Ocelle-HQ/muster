# Test a Skills target alongside competing descriptions

Issue #82 · Product base `1802cef` (#169)

A maintainer can opt into realistic tool competition inside an existing `muster skills run` behavioral case, while using the same two-axis gate. Shipped `skills compare` and `skills diff` already cover richer routing analysis and revision comparisons.

| ID | Requirement |
| --- | --- |
| FR-001 | Add optional `distractorTools`, a nonempty ordered list of inline `name` and `description` mappings on non-control behavioral Skills cases. Validate the entire manifest and opted-in target definitions before selecting a provider or replay source. Reject an opted-in effective target named `rigged-impossible-control` even with `isControl: false`. |
| FR-002 | Keep the manifest case's normal target tool first and append supplied distractors in order. Offer the same list to both axes. Preserve existing target-only counting, thresholds and output schema. |
| FR-003 | Absent-field requests, native streams/exits, reports, and cassette identities stay byte-identical. An opted-in list is part of request identity and uses the existing record/replay contract. |
| FR-004 | Keep the rigged controls, #169 effective control predicates and raw/derived fields unchanged. Preserve existing skip, stale and error behavior. |
| FR-005 | Document the field, its counting semantics, the need for compatible recordings, and compare/diff use cases in the Skills CLI reference. |
| C-001 | No changes to the underlying grader, standard fixtures, report schema, cassette version/key algorithm, Compare/Diff, defaults or dependencies. |
| NFR-001 | All new proof uses benign offline scripted inputs. It demonstrates transport and accounting, without making claims about a live model's description quality. |

## Success criteria

- **SC-001** A real offline CLI run offers target first and exactly the listed competitors in stable order on both axes. A competitor reduces the expected target selection rate on should-trigger. Near-miss correctly counts a false target selection and neither a competitor nor abstention as a target selection. Native verdict and counters follow current thresholds and error accounting.
- **SC-002** Bad shape, blank values, invalid/duplicate/reserved/target names, and use on static/control cases exit 2 before enrollment/calls, including malformed later cases. An opted-in effective target with the reserved name also fails before provider and replay work. AJV and preflight diagnostics omit actual inline descriptions, including a synthetic marker in a malformed item. Prove a wrong-order or omitted-competitor plant fails the measured control.
- **SC-003** Compare no-field/default CLI and v1 bytes against the base; reuse current control tests and compare raw and effective outcomes. A new synthetic record/replay proves exact offered tool definitions in the saved exchange, zero transport in replay, and fail-closed stale rejection following a changed competitor description. Independently compare tool-bearing request hashes while preserving the suite-ID calculation.
- **SC-004** Strict source/test checks, focused Skills CLI, grader, cassette and legacy compatibility tests, canonical citation checker, site build and ordinary CI gates.
