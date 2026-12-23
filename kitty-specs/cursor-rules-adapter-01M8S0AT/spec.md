# Cursor project rule diagnostics

Issue #153 asks Muster to “Tell an author that a file under `.cursor/rules/` will not do what they wrote it to do.” The delivery unit is M34 in #142. The request names #149 and #144 as dependencies. Both shipped before base `243471f0eab1812442a65a06ab6c0fa85c7b2a73`. [Issue #153](https://github.com/Ocelle-HQ/muster/issues/153)

| ID | Verifiable requirement |
| --- | --- |
| FR-001 | Record a dated vendor-documentation rubric, separate Agents Window and Terminal UI behavior, quote every check's authority or neighboring evidence for locally defined validation, and register the continuing documentation-drift gap. Every finding has a link to its individual rubric heading. |
| FR-002 | Walk an explicitly selected rules directory and descendants using #149's deterministic regular-file selection conventions. Check lowercase `.mdc` files and identify lowercase `.md` as ignored by the documented Agents Window. Preserve one inventory row per candidate including clean files; a non-rule, invalid rule and ignored file are distinct. |
| FR-003 | Classify usable metadata as always, auto-attached, agent-requested or manual. Classify no trigger metadata as manual-only with a warning. A malformed file or unusable trigger value has an explicit indeterminate disposition when its type cannot be determined. |
| FR-004 | Parse the documented scalar comma-separated glob list. Report a malformed list as an error quoting the offending value safely on native output. Preserve documented positives, nonmatching valid patterns and harmless complex pattern text. Describe local validation limits and remedy. |
| FR-005 | Provide `muster cursor-rules check <directory>`, human and native `--json` inventory and findings, exits 0/1/2, plus ordinary optional report-v1 JSON/Markdown/JUnit via #149's directory path. Reports identify every candidate's type or disposition under `cursor-rules`. |
| FR-006 | Ship an example directory, real producer fixture and derivatives. Preserve current CLI/report behavior and previously shipped producer fixtures; update only the aggregate stack and exact consumer inventory assertions. |
| C-001 | Passive local checking only. No rule-body analysis, instruction following, editor, model, hooks, external resources, live test, runtime dependency or core import of the adapter. No legacy root-file scan, Copilot or CLAUDE.md integration. |
| NFR-001 | Offline deterministic byte-level output, stable fingerprint/location, project/external directory binding, protected evidence and canonical citations. Plain native diagnostics quote the invalid glob as requested. All optional report formats use an independently constructed field/rule diagnostic without the offending value and continue through ordinary privacy projection. |

**SC-001.** Every rubric check has a positive and negative control in an offline table. A plain Markdown file with valid-looking front matter still receives the ignored-file finding. Test all four vendor rows, metadata absent, manual warning, mixed triggers, invalid UTF-8/header/YAML and glob diagnostics.

**SC-002.** Inspect every file row from native and report output, including clean fixtures, ignored files and errors; verify exact statuses, derived types, per-rule citations and safe quoted offending glob. Shuffle creation order/physical root and compare relative native bytes. Test clean empty selection and fatal input error distinctly.

**SC-003.** Exercise CLI with no provider transport or credentials, warnings-only 0, finding-error 1, inaccessible/invalid input 2. Verify bound consumed bytes and static methods, no raw rule contents in evidence, shared report validator, old output parity, stack totals, package fixture inventory and deterministic generation.

## Proposed decisions for adoption

BD-1 follows the issue recommendation: manual-only is legal and merits a warning, including explicit false with neither selector. Wrong extension is an error for an intended project rule; its disposition is ignored. BD-2 leaves the project-root `.cursorrules` outside the requested directory scanner: current vendor wording is “legacy and will be deprecated.” BD-3 scopes claims about loading to the documented Agents Window; test predictions against the quoted table, without claiming verified runtime behavior. The issue's no-metadata default and local list syntax checks are identified as Muster interpretations.
