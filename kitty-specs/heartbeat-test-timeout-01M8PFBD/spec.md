# Feature specification — Isolate live heartbeat fixture tests

**Mission** `heartbeat-test-timeout-01M8PFBD` · **Type** software-dev · **Branch** `test/heartbeat-test-timeout` · **Base** main after #132 · **Status** Draft for review

> Every other test in the `T019 manifest runner` and `T022 static fixture suite` describes that also happens to call `runManifest(MANIFEST_PATH, PROJECT_ROOT)` […] drives real live chat-completion calls for the 3 behavioral cases […] on every call.

Issue #75 reports ten 5,000 ms timeouts with a configured endpoint on the earlier post-#72 baseline. The report identifies the skills fix at `12901afba` as precedent. Current heartbeat execution recognizes the canonical MUSTER_ENDPOINT and deprecated MUSTER_BASE_URL through the shared endpoint resolver. The existing dedicated test gates on the canonical variable alone. An offline fixture should cost the same and assert the same facts regardless of the developer’s endpoint configuration. [Issue #75](https://github.com/Ocelle-HQ/muster/issues/75)

## Requirements

| ID | Required behavior |
| --- | --- |
| FR-001 | Offline manifest fixtures, including T019 sorting, counts, determinism and skip assertions and T022 static/interval-config scenarios, exercise the real manifest runner with both endpoint names locally disabled. No behavioral client is created or used by those fixtures. |
| FR-002 | Preserve one dedicated opt-in case that exercises the real endpoint-dependent runner branch when an effective endpoint is configured, with eligibility matching the current shared resolver’s canonical/alias precedence and empty-value semantics. Without an effective endpoint this case skips. Keep checks on all three fixture IDs: present, unskipped, boolean verdict, no skip reason. |
| FR-003 | Set a generous explicit per-test timeout of 600,000 ms on that dedicated live case, following the existing skills-suite precedent. Keep the ordinary Vitest timeout for offline tests and existing stub-client tests. |
| FR-004 | Preserve the separately stubbed behavioral cases and their real manifest-runner/grading assertions. Endpoint and mock overrides are scoped to their intended test and restore prior state on success and thrown failure, including the distinction between unset and explicitly empty values. |
| NFR-001 | Automated verification uses synthetic configuration and an in-process mocked client or transport, blocks unexpected external calls, and requires no credential, .env file, model service or real-provider timing. |
| C-001 | Limit product-repository edits to tests/heartbeat/fixture-suite.test.ts. Retain the production adapter, CLI, shared resolver, fixtures, CI, suite-wide Vitest configuration, dependencies and emitted package contracts. |
| C-002 | Keep original assertions, fixture IDs, negative controls and grading semantics. Offline checks must run under all endpoint configurations; skipping or relaxing those checks cannot remedy the defect. |

## Acceptance and diagnostic evidence

| ID | Criterion |
| --- | --- |
| SC-001 | Before remediation, inject a sentinel endpoint in an isolated test process and instrument the client boundary with an inert network-free stub. Demonstrate an offline full-manifest test reaches that boundary under ambient canonical configuration; repeat for alias-only. Record observed calls or failed zero-call assertion, baseline revision, command and exit status. The historical provider timings are context, not required for reproduction. |
| SC-002 | In six configurations (both absent, canonical only, alias only, distinct nonempty values for both, empty canonical plus nonempty alias, and both present but empty), all offline full-manifest tests run on the normal budget, record zero behavioral client constructions and zero chat calls and retain the expected outcomes. The three offline behavioral entries are skipped; ordering, double-run equality and static results remain asserted. Verify local overrides restore the caller’s configuration, after both a normal return and a thrown failure. Assert own-property presence and exact value separately for both variables, distinguishing absence from present-empty. |
| SC-003 | On the same configuration matrix, the dedicated case skips without an effective endpoint and executes when one is effective. Check the actual mock destination: canonical wins when both are nonempty, alias wins for empty canonical plus nonempty alias, and both empty skips. Capture counts of completed successful mock responses and the original assertions for hb-behavioral-001/002/003. Exercise the same delayed synthetic case twice with the same transport, payload, trial count and delay, changing only its per-test budget. The default 5,000 ms run must time out and the 600,000 ms run must complete with successful mock responses. Keep the mock in process and open no sockets. Keep this slow demonstration out of routine CI. |
| SC-004 | Under Node 22 with a frozen install, run the focused heartbeat fixture file and existing heartbeat tests, both TypeScript checks and normal build/full suite. Record counts and expected deliberate skips. Verify existing mocked error/control branches still execute, test-local spies and endpoint values are restored, and the product diff is test-only. Hosted CI results are recorded on the ordinary clean PR. |

The implementation may use scoped environment hooks or a test-local runner wrapper. Keep collection-time eligibility separate from per-test isolation so the dedicated case sees the caller’s intended environment. No new grader, conformance rule or external provider integration is introduced.
