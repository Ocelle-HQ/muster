# #144 · Bind report v1 to observed inputs and rules

Approved contract, dev 130fdec28831d084ba64032f2811b58ec4abf43a. Owner selected line-independent path-bound finding identity, per-suite source/run evidence, and explicit model opt-in. Retain schemaVersion 1, use named reserved layers and actual package tool identity. contracts/candidate.md freezes field names, location identity, role privacy and merge behavior. Development integration is independent of #143; registry delivery remains separate. [Owner decision](https://github.com/Ocelle-HQ/muster/issues/144#issuecomment-7309252562)

| ID | Requirement |
|---|---|
| FR-001 | One additive revision of schemas/report-v1.json, TypeScript contracts and report evidence rubric; every new property optional. Preserve previous v1 reports and schemaVersion. Introduce a stable schema $id and pin exact schema-file bytes. |
| FR-002 | Report actual manifest, checked-file and fixture bytes for all twelve report-producing command groups. Distinguish no read, failed read, external/private identity and actual consumption; no additional filesystem discovery to fill a report. |
| FR-003 | Represent observed static, live or replay execution and exact cassette identity. Join heterogeneous executions by zero-based suite-local caseIndex, ordered and unique by index and method. Preserve case order and indices through repeated merge, including duplicate case IDs and skipped cases. |
| FR-004 | Add credible per-rule specification/rubric/vendored schema revisions and tool identity per the frozen contract. Expose only actually available/verified provenance. |
| FR-005 | Retain default model redaction. Implement explicit report-only opt-in for requested model and actual sampling. No credentials, full endpoints or unintended model exposure. |
| FR-006 | Preserve real diagnostic positions; implement path-bound ordinal finding identity, document its stability/limitations, reconcile fingerprint changes with #96/#147/#151. |
| FR-007 | Reserve only agreed optional fields for #145 case reasons and #147 finding baseline/suppression and waived counts, and approved layer names for #149/#153. No downstream feature execution. |
| C-001 | Preserve existing human and --json outputs, report filename/ownership and defaults. #144 does not implement a renderer, merge redesign, SARIF, baseline, waiver, diff, signing or attestation. Coordinate any indispensable consumer changes explicitly. |
| NFR-001 | Offline deterministic verification, no extra model calls, no body/transcript leakage, no reread race or global file interception. Keep no-report paths free of binding collection. |

SC-001 Validate current and immutable prior-main reports with portable schema and semantic validator; keep known bad inputs failing. SC-002 Exact digest vectors including one semantic-neutral changed byte; complete repeated deterministic reports. SC-003 Heartbeat retained real line and approved identity on line insertion; duplicates separated and reordering limits documented. SC-004 Cross opt-ins with available native model/sampling and secret collision controls. SC-005 Static and replay (at least behave) correctly identified; mixed, skipped and fatal runs carry no invented observations. SC-006 Legacy whole-stream triples, published-version fixtures, ownership/merge/pack compatibility, and consumer handoff with observed evidence.
