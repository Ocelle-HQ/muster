# SOP CLI missing-endpoint guidance

Issue #98. Baseline product checkout 715ec67. Scope decision approved: correct the CLI boundary while keeping the existing fail-closed SOP grading and exit contract.

## User scenarios

- An evaluator runs a probe-bearing SOP manifest without an endpoint or cassette. The CLI completes static lint, returns the existing failed-run evidence and exit 1, and explains that behavioral probes require configuration.
- An evaluator runs a manifest without probes in a cleared environment. The existing lint outcome determines the exit. A passing static-only run stays quiet and offline.
- An evaluator supplies an endpoint whose requests fail. Those attempts remain failed and retain the existing transport error evidence. The CLI omits missing-configuration guidance.
- An evaluator successfully replays a cassette without environment configuration. Replay retains existing results, provenance and output, without missing-configuration guidance.

## Functional Requirements

- **FR-001**: Correct SOP command help, source comments and public CLI reference. Say that omitting endpoint configuration does not turn a probe-bearing manifest into a static-only run. Explain endpoint, deprecated alias and cassette replay as appropriate.
- **FR-002**: In the existing CLI-only unconfigured transport, replace the misleading per-run “skipped” text with a safe explanation of the missing endpoint. Emit the same actionable explanation once to stderr if that transport is actually called. Use a constant message, with no configured endpoint, credentials, paths or provider text.
- **FR-003**: Preserve all existing verdict fields, lint behavior, counts, error containment, output stream roles and exit codes. The sole native/opt-in report evidence delta on the missing source is the corrected existing error text. Maintain canonical endpoint/alias precedence, alias warning, configured transport failures and explicit cassette record/replay behavior.
- C-001. Do not edit the adapter, graders, cassette support, shared endpoint resolver or report schema. Do not migrate old mock suites to cassette fixtures in this mission (#103). No new flags or dependencies.

## Success criteria

- SC-001. Current main red demonstrates misleading help and an errored behavioral run with exit 1 whose recorded text says “skipped”. Candidate help and reference agree with the exercised behavior.
- SC-002. In one process through the existing CLI harness, invoke the probe-bearing manifest with plain options and with standalone `--runs N` where N is greater than one. Each invocation returns exit 1, exactly one stderr message and parseable native JSON. The override contains N failed attempts. A subsequent static-only or successful replay invocation has no inherited warning. Verify human failure and retained lint results. Static-only, lint-only failure and invalid-input boundaries never emit the message without an attempted missing-source call.
- SC-003. A configured throwing test client reports its own failure, with no missing-source diagnostic. No-env cassette replay, configured success and alias resolution preserve their behavior.
- SC-004. An actual opt-in v1 JSON artifact retains the failed case count and existing verdict evidence, with only the old run error text replaced. Focused CLI and cassette controls, both strict type checks, canonical rubric/register gate, build and public docs validation pass. Hosted CI gates the exact integrated head.
