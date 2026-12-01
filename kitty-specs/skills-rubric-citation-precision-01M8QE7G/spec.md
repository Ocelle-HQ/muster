# Skills rubric citation precision

Issue #80 · Product base `240ba151c1b44ddd84b82dc26fd03be444ba1b81`

The issue asks for citations whose target lines “contain an expected marker string.” Most of its historical drift has been corrected, including the endpoint-alias wording. Two residual defects remain. The return citation points at the beginning of a return object and misses the returned `passed` field. One of the two `QueryRunResult` references uses punctuation the existing checker does not recognize.

| ID | Requirement |
| --- | --- |
| FR-001 | In the Skills trigger taxonomy, cite the actual unmodified `passed` field of the final `TriggerVerdict` returned by `runTriggerConformance`. Use a checker-recognized marker for that field and a repo-relative file path. |
| FR-002 | Put the unchecked `QueryRunResult` reference into the checker’s recognized grammar. Both existing mentions must cite its defining interface, with repo-relative path and a range covering its declared fields. |
| FR-003 | In the existing rubric citation test suite, verify the real taxonomy exposes both exact type citations and the control-result return citation. Verify the source slices contain the corresponding declaration and return field in the intended contexts. Retain the general checker’s existing positive and negative gates. |
| FR-004 | Independently inspect every issue-listed citation against current source. Record its exact marker and relevant range, including the live gate’s relationship to both endpoint variable names. Preserve already-correct wording and targets. |
| C-001 | Change only the affected taxonomy text and the existing relevant gate tests. Preserve grading semantics, live conditions, test fixtures, index and register policy, checker grammar and invocation, CLI and public output, dependencies, and CI. |
| NFR-001 | Proof runs offline on the existing Node/pnpm/Vitest toolchain. Scratch mutations leave no committed residue. |

## Success criteria

- **SC-001** The unmodified generic checker passes on the base, while the targeted real-taxonomy test fails on the two residual defects. The focused gate passes after the authorized correction.
- **SC-002** On restored scratch copies, independently revert each corrected citation form. The targeted gate fails for the corresponding wrong marker or missing parsed occurrence. Restore and pass both the focused file and the two canonical check commands.
- **SC-003** The review records source verification for the complete issue anchor table. Both aliases remain accurately represented, and the changed reference spans identify the claim using the intended target rather than a nearby matching token. The delivered diff contains only the two allowed files.
