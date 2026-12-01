# Implementation plan — Isolate live heartbeat fixture tests

**Branch** `test/heartbeat-test-timeout` · **Mission** `heartbeat-test-timeout-01M8PFBD` · **PR base** main after #132

## Technical Context

**Language/Version**: TypeScript 6.0.3, Node 22, Vitest 4.1.9, pnpm 10.27.0.
**Primary Dependencies**: Existing shared resolver, Vitest spies and in-process synthetic chat transport. No new dependencies. Temporary proof logs live outside the repository.
**Platform and acceptance**: Local Node test processes with no network or credentials; existing required hosted CI on the clean PR. The only product file is tests/heartbeat/fixture-suite.test.ts. Production behavior, all endpoint contracts and default suite budgets stay intact.

## Baseline probe

At cfc7c8852c94dab608cb624a8b511043a2b887c9 the scratch fetch interceptor accepted only the synthetic host heartbeat-baseline.invalid and returned an in-process chat-completion response. No network was used. Vitest ran 58 passed/1 skipped with endpoints unset and emitted zero fetch traces. With a fast canonical synthetic endpoint, 59 passed but 126 fetch attempts were traced. The alias-only skip assertion failed and traced nine attempts. The dedicated delayed case timed out at 5,000 ms after three attempts; with the comparison budget it passed in about 5.51 s and traced nine attempts. These trace counts describe calls entering the transport. Add completion and factory counters for final acceptance. Keep the original 10 timeouts in the issue distinct from this local proof. Local logs: heartbeat75-probe.aph37O/{offline,fast,alias,slow,slow-budget}.{log,trace} plus revision and mock.cjs.

## Implementation concern map

| Concern | Owner and sequencing | Acceptance |
| --- | --- | --- |
| IC-01 · Reproduce contamination | WP01, isolated scratch before edits. Split genuine offline fixtures from the dedicated and intentionally stubbed behavioral describes. Instrument the existing makeClient boundary and chat method; preclude any socket fallback. | SC-001, NFR-001. Capture per-scenario statuses and counts, including a failing unisolated offline control. |
| IC-02 · Isolate fixture state | WP01, tests/heartbeat/fixture-suite.test.ts. Route offline full-manifest calls through a local scoped helper. Save presence/value for both endpoint names, remove both during awaited execution, restore in finally including thrown errors. Declare worker-global environment-mutating describes explicitly sequential (or demonstrate enforced equivalent nonconcurrency), including the intentionally stubbed describe. Keep the stubbed describe independent and preserve every grader assertion. | FR-001, FR-004, C-001/002, SC-002. Both zero construction and zero chat calls. |
| IC-03 · Scope the live case | WP01, same file. Evaluate opt-in at collection with resolveEndpointBaseUrl().baseUrl, before per-test isolation. Only the dedicated live test runs with caller settings and receives the skills-precedent 600,000 ms per-test budget. Retain three ID assertions and current default timeout everywhere else. | FR-002/003, SC-003. Delay proof isolates only the budget variable. |
| IC-04 · Verify restored candidate | WP01, reproducible verification in scratch and existing CI. Exercise each of the six configurations in a fresh process; compare actual mock target, completed successful responses and skip/execute outcomes. | SC-002–004. Record focused, full and both compile gates separately. |

## Verification and hand-back

Run paired controls with neither variable, canonical only, alias only, two distinguishable nonempty targets, empty canonical with nonempty alias, and both present-empty. For each offline run assert zero factory invocations and zero chat calls. For the live case assert skipped without an effective target; otherwise assert the expected target was used and all expected mock replies completed. Separately force the isolation helper to throw and assert key existence plus original string values on both return and throw for unset, empty and populated values. Restore spies and overrides; leave worker/global hooks and the separately stubbed suite isolated.

For the slow local proof run the dedicated case in identical socket-free conditions on two scratch copies differing only in its per-test budget. Use a real 600 ms delay on every mocked request in both arms, no fake timers, the same response, fixture trial count and synthetic endpoint. Use a default-deny fetch replacement: only the expected synthetic destination may receive an in-process reply; reject every other destination without delegating to the original transport. The exploratory red and green delay settings differed, so those logs alone do not prove timeout causality. The 5,000 ms case must fail specifically on timeout; the 600,000 ms case must complete the three behavioral results, verify response completions and preserve the original assertions. Retain this delay only in scratch. Run the ordinary fixture and heartbeat suites with Node 22 and frozen dependencies, production and test typechecks, build, full tests and applicable CI gates. Record counts, skips and worktree scope. One atomic test-only WP suffices. Independent review repeats the controls before the normal PR.
