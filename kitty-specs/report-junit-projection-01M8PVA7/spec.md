# JUnit status projection

**Mission** report-junit-projection · **Issue** #95 · **Product base** `9dc65d5` · **State** author draft

Muster users can send conformance case status to generic JUnit CI viewers through an opt-in, write-only XML projection. The v1 JSON envelope remains the lossless artifact. Projected XML cannot reconstruct the envelope.

## User stories

- **US1 — CI status (P1).** A caller selects JUnit on any of the twelve existing report-capable command groups and receives one XML side file, with native exit and ordinary stdout/stderr intact. A caller can also project the merged v1 verdict to stdout, a direct-child named output, or a deterministic XML side file with `--report <dir>`.
- **US2 — Explainable loss (P1).** A CI reader sees one testcase per actual case, distinct failed/errored/skipped tags, warning text, shared run/group details, and layer grouping without synthetic nodes. The guide states exactly which fields and structure are lost.
- **US3 — Repeatable and private output (P1).** The same envelope produces identical XML. Optional timing and already-sanitized transcripts appear with the documented carriers. Hostile-shaped strings remain XML data.

## Requirements

| ID | Requirement |
| --- | --- |
| FR-001 | Add a pure `renderJUnit(ReportV1): string` in `src/core/report/projections/junit.ts`. |
| FR-002 | Extend existing report flags and writer plus the existing merge command; preserve behavior when JUnit is absent. |
| FR-003 | Emit a flat suite for each envelope suite and one leaf testcase per case. Bind tests/failures/errors/skipped to explicit report and suite counters. |
| FR-004 | Publish and enforce the **One Case, Text Evidence** rule for runs, labeled groups, violations, discriminated evidence and opted-in transcripts. |
| FR-005 | Map native case status to distinct JUnit outcome tags without using finding severity as verdict. |
| FR-006 | Preserve warning and note messages in diagnostic text without changing status. |
| FR-007 | Omit timing by default; consume only uniquely attributable suite-level observations already present in v1. |
| FR-008 | Keep source suite and case identity and use stable layer-qualified testcase classname. |
| FR-009 | Produce parse-valid XML 1.0 with inert text and attributes for every data field. |
| FR-010 | Project shared evidence variants without branches keyed on particular test layers. |
| FR-011 | Ship a reproducible JUnit sibling for every valid envelope fixture and verify actual package inventory. |
| FR-012 | Document format, named losses, CI usage and artifact choices in a canonical guide and discoverable CLI help/reference. |
| NFR-001 | Preserve JSON schema, TypeScript envelope types, JSON/Markdown bytes, merge discovery and existing native result semantics. |
| NFR-002 | Offline; no dependency edits and no live services. XML parsing is verification-only. |
| NFR-003 | Only already projectable envelope data may reach XML; maintain privacy controls and NI-001. |

## Acceptance

- **AC-1** Table-driven offline actual CLI for all twelve command groups plus merge, including `muster report merge <input> --report <dir> --report-format junit`; validate destination/streams/status and option validation.
- **AC-2** Base merge control `fixtures/report/merged/control/k-of-n.json` yields exactly one testcase and explicit matching root/suite counters. Direct render control with intentionally non-derived counters catches a recount implementation.
- **AC-3** Loss-boundary control pins runs as text, labels, rates and thresholds as string properties, violations in one failure body, unavailable/aggregate distinctions, plain transcript and the absence of nested suites, synthetic cases, and structured evidence.
- **AC-4** Base errored case control, failed and skipped cases, and passing case with error-level diagnostic prove exact native mapping. An empty XML suite plant fails AC-2/3/4.
- **AC-5** Passing warning and note remain visible as text without a verdict element; suite findings retain their scope.
- **AC-6** Double rendering and golden regeneration yield matching bytes. Real CLI timing opt-in, ambiguous timing and no-timing controls verify omission and supplied values.
- **AC-7** Merged stack proves one suite per source suite, layer classname and stable identities including case/suite duplicates.
- **AC-8** Independently parse actual XML from hostile-shaped fixtures and inspect the parsed tree and values; parse and prove no DOCTYPE, custom entities, processing instructions or structural injection.
- **AC-9** Real sanitized CLI transcript control checks opted-out absence and opted-in permitted text with synthetic sensitive sentinels absent. NI-001 passes.
- **AC-10** Exact set of 15 valid-envelope siblings, explicit exclusions, real dry-pack and installed-consumer verification. Preserve existing package paths and published bin.
- **AC-11** No manifest/lock dependency diff.
- **AC-12** Legacy golden byte suite, JSON/Markdown golden byte comparison and previous merge CLI cases pass. Layer report publication failure leaves command exit unchanged. Merge invocation and pre-publication destination faults diagnose exit 2 without creating XML. After publication, a cleanup fault keeps exact XML, emits a safe warning, and preserves merged verdict 0/1/2. Exercise a genuine native fatal zero-case XML result through the CLI.
- **AC-13** Strict source/test typecheck, build, full offline suite with V8 coverage, docs checks, and required hosted gates.

Frozen references are [v1 JSON Schema](schemas/report-v1.json) and [report evidence model](docs/rubric/report-evidence-model.md). JUnit XML follows ecosystem convention. SARIF, a JUnit reader, action integration, and changes to the envelope are outside this mission.
