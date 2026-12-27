# Static report findings in SARIF 2.1.0

Issue #96 requests “static layers only” and “a findings-and-location projection”. Base is dev 243471f0eab1812442a65a06ab6c0fa85c7b2a73. The authoritative inputs are the validated public v1 report, the report evidence rubric and the OASIS format. SARIF is an optional local output. [Issue #96](https://github.com/Ocelle-HQ/muster/issues/96)

| ID | Contract |
|---|---|
| FR-001 | Implement a pure deterministic report-to-SARIF serializer in src/core/report/projections/sarif.ts. |
| FR-002 | Support sarif on existing report-enabled static commands and report merge, following JUnit side-file and merge stdout/output conventions. Direct formats may be combined. |
| FR-003 | Emit an explicit invocation toolExecutionNotifications warning for behavioral, ambiguous or excluded content, including pure behavioral and mixed merges. The warning communicates an exclusion even when results is empty. SARIF processing never supplies a reason to run an adapter. |
| FR-004 | Build driver.rules from the run-level rules catalog in stable order, preserving IDs and meaningful metadata. Every result resolves through that catalog including after merge. |
| FR-005 | Use a known project-relative physical URI; emit only a supplied positive startLine for that same artifact. Never default to 1, invent an endpoint or copy columns/endLine. |
| FR-006 | Preserve logicalPath as a logical location; keep it independent of the URI, including when both exist. |
| FR-007 | Publish the current per-layer viability matrix in docs; distinguish report input context from actual source and line evidence. |
| FR-008 | Explicitly exclude crosslayer contradictions with an invocation notification. The pair of layer labels supplies neither artifact URI. |
| FR-009 | Copy normalized error/warning/note and separately retain supplied nativeSeverity. |
| FR-010 | Copy the envelope fingerprint verbatim into partialFingerprints under a stable named key. Preserve supplied baselineState; map a suppression as external with its justification, owner and expiry, omitting inferred workflow status. |
| FR-011 | Explain empty green results, executionSuccessful and the need for the step summary, lossless JSON and human-complete Markdown. |
| FR-012 | Preserve originating case ID in result.properties.caseId when one exists. Explain case hierarchy, pass/skip, structured evidence and behavioral runs are lost. |
| FR-013 | Traverse shared suite findings and eligible case evidence; no adapter imports or duplicated native finding reconstruction. |
| FR-014 | Check in reproducible .sarif goldens alongside static envelopes and validate all against official SARIF 2.1.0 using an offline draft-04 validator. Ship them via existing package files. |
| C-001 | Preserve raw JSON stdout/stderr/status, existing JSON/Markdown/JUnit goldens and v1 schema/types. |
| C-002 | Preserve native conformance exit codes and explicit finding-policy gate semantics, including existing output-error precedence. No upload or CI action changes. |
| C-003 | Canonical deterministic UTF-8 bytes with one terminal newline, independent of clock, cwd, filesystem and iteration side effects. Omit timestamps even with optional timing. |
| C-004 | No runtime dependency or network access for projection; dev-only offline schema validation. |
| C-005 | Emit only privacy-projected public fields. No raw inputs, credentials, transcripts, model fields or provider calls; retained finding and waiver free text must already have passed the producer privacy boundary. |
| NFR-001 | Safe repeatable writes through existing identity, alias rejection and lock discipline; no arbitrary JSON clobber. |
| SC-001 | AC-1–3,6–7: run static, behavioral-only, mixed, crosslayer and historical/merged samples; verify exclusions are visible, rule references resolve, and all fixtures classify as documented. |
| SC-002 | AC-4–5,8–10: discriminate actual source+line, file-only, logical-only, neither, crosslayer and passing controls; exact level/native severity, stable fingerprint across line movement and distinct path identity. Preserve simultaneous new/unchanged and waiver annotations without removing alerts. |
| SC-003 | AC-11–14: two generations into clean directories byte-equal checked-in files, offline official schema validation, synthetic privacy sentinels, package listing, native triples and historical JSON/Markdown/JUnit parity. |
| SC-004 | AC-15: run build, strict production/test TypeScript, full test, docs and NI gates. Record hosted CI/Sonar separately when observed. |
