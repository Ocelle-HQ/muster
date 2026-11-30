# M21 integrated verification — Reviewer Renata

R1 design, correctness and CI reviewed the integrated feature independently. R2 merged three findings. R3-A confirmed the reflected credential at severity 4. R3-B confirmed unsafe numeric totals at severity 3 and the input diagnostic at severity 2. A separate remediation dispatch addressed all three. Its baseline had six expected red assertions; reverting the three guards in scratch produced seven expected failures.

| Finding | Verification | Result |
|---|---|---|
| M21-PR1, sev4 | Replayed compiled command using a synthetic provider and sentinel authorization. Both JSON and human outputs suppressed direct single and embedded multiple-call credentials while retaining unknown/multiple tags and nonsensitive control names. The focused suite also checks per-request credential rotation, literal special characters and preservation of author-defined labels. | verified |
| M21-PR2, sev3 | Built command preserved the exact maximum safe integer without an endpoint. Over-limit aggregate produced usage exit 2 and empty stdout. Focused zero-dispatch tests check two- and three-query overflow and the neighboring valid schedule. The guard multiplies using BigInt and the v1 rubric documents the bound. | verified |
| M21-PR3, sev2 | Missing-file compiled command returned exit 2, empty stdout and a contextual input diagnostic. Focused tests separately checked invalid YAML, invalid version, invalid late label and zero dispatch. Translation is limited to CompareManifestError. | verified |

Fresh verification in the integrated checkout: five compiled-command probes passed. Ran the comparison CLI, outcome, legacy skills trigger and core invariant suites together; 147/147 passed. The remediation full suite recorded 2205 passed, three skipped, across 104 files. Existing single-target diagnostics remain exercised through its own caller. No new finding in the scoped sweep. R5 recommends PASS. The optional live-provider example was not executed.

R1 included independent feasibility, CI and author-workflow reviews. R2 merged the reports and R3 separately reproduced the high- and low-severity findings. All three fixes were applied outside the squad. The final integrated run passed 2,206 tests with three skipped. R6 PASS.
