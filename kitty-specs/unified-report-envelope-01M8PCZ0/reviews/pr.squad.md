# Pre-merge review · issue #92

| Round | Disposition |
| --- | --- |
| R1 · correctness, boundary, and design | Confirmed the integrated code matched the independently tested package, preserved the 76 legacy observations in both modes, and exposed standard JSON Schema plus the installed semantic validator. Found a composed-group threshold shown even when a baseline failure stops before that grading step. Heartbeat intentionally treats transport fallbacks as failed trials and retains no separate exception flag. |
| R2 · synthesis | Correct the unused threshold while retaining the observed trials, rate, and separate configured limit. Document Heartbeat's native fallback. Keep the prior privacy, package, and CLI parity findings. |
| R3 · independent challenge | A mixed-case configured DNS hostname appeared in a report's input identity. The CLI control failed before the fix. Hostname matching now ignores case while model and credential matching remains literal. |
| Anchored checks | At f7b4be8, independent reviewers confirmed both corrections. All 22 targeted tests passed. The public CLI produced identical legacy bytes in both modes while keeping the endpoint hostname out of the report. Regeneration matched all 14 files. |

PASS for draft publication. The final packaged CLI and validator passed, and the complete coverage run passed 2,186 tests with three skips. Hosted CI and the separate landing review follow publication.
