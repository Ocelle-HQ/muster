# Report merge pre-publication review

The squad reviewed consolidated commit `7351359` against `0e1b89b` before the pull request.

| Lens | Reviewer | Evidence |
|---|---|---|
| Correctness and shared v1 authority | Independent Codex renderer implementer | Checked source and final validation, conservative exits, namespace, native evidence and deterministic sorting. Reproduced malformed UTF-8 decoding as a changed accepted report. |
| Trust boundary and overlap | Independent Codex boundary reviewer | Confirmed prior-output aliasing by filename spelling on folded filesystems and untrusted fields in diagnostics. Scoped CLI, package test and citation changes overlap other missions only at integration points. |
| Public API and package | Independent Codex skill comparison implementer | Ran real help, invalid-format, side-file retry and package inventory checks. Found that exceptions cleaning up after publication could replace a valid artifact's reported verdict. |

The synthesis kept these four behavior findings. A separate CLI probe reproduced a malformed UTF-8 source returning a verdict and writing an artifact. Validated prior output must be excluded by native file identity; this also preserves the directory's other merged reports as input. The diagnostics contract requires source basenames and safe field identification. A successful publish and ownership cleanup are distinct operations. Hosted site and changelog updates belong to the Ocelle Land pass after the pull request is marked ready.

The report-only squad handed the fixes to the implementation owner. Independent verification covers the new controls and the original golden and package boundary before publication.

The remediation makes sort order explicit, rejects malformed UTF-8 before parsing, matches the selected prior output by native identity, and preserves the published verdict if cleanup reports a separate problem. Diagnostics identify the affected field and files without including arbitrary report values. Five pre-fix regressions failed. An independent archive of `e88f569` passed 29 focused tests and reproduced the exact 12-source golden from opposite file creation orders.
