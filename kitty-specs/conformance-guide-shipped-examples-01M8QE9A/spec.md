# Reconcile the M9 operator guide with shipped examples

Issue #60 FR-001–004 and AC-1/2 originally shipped through #87. The closure audit identifies two missing local commands and a stale M4 appendix row. “Every command in the guide executed verbatim during review” remains the acceptance criterion. No new rubric, CLI or site route is required.

| ID | Requirement |
| --- | --- |
| FR-001 | In both operator guides, document the two existing checkout examples, inputs, execution mode, and observed outcomes. Include clean static skprofile and behavioral-only three-arm memory-utilization; distinguish measured synthetic status from provider-dependent grading. |
| FR-002 | Reconcile headings, counts, endpoint matrix, outage/static-only qualifications, exit table and appendix exclusions on both pages. Bound any count to the guide's enumerated conformance commands; avoid an exhaustive claim about utility subcommands. Preserve accurate existing examples and distinctions. |
| FR-003 | Identify the five shipped M4 sibling manifests with immutable links to actual files, separate behavioral profiles from directives, and distinguish existence from measured live conformance. Keep M6 and M8 pending with linked issues; distinguish status of a workstream from any individual file. |
| FR-004 | Preserve the already-shipped index, register and site navigation; verify both source and published guide render the correction and linked routes still build. |
| C-001 | Two Markdown files only, documentation-only. No checks, severity, rubric content, production, workflow, provider or sibling-repository changes. |
| NFR-001 | Rehearse all runnable guide commands verbatim in isolated shell/checkout, no real provider or credentials. Capture explicit exits and representative evidence, keep historical and new evidence distinct. |
| SC-001 | Execute local skprofile against examples/skprofile/manifest.yaml without endpoint: exit 0, ok=true, zero findings. Execute memory-utilization against examples/memory-utilization/manifest.json using disclosed deterministic transport and all native arms; distinguish case outcome, measured counts and exit from a live-model claim. |
| SC-002 | Verify five pinned upstream profile blobs plus M4/M6/M8 issue states. Each local example, mode, count and scope claim agrees between canonical and site. No prediction of external completion. |
| SC-003 | Independent verbatim command ledger across both pages, canonical citation/register checks, green site build, rendered guide and navigation checks. Unexecuted runnable commands block AC-1; report any unresolved external gates separately. |

No new grader or discrimination criterion. Negative documentation controls are an offline failing behavioral case and a stale text/omitted-link check on a temporary copy.
