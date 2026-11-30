---
model: gpt-6.2-sol
---
# Tasks — Isolate live heartbeat fixture tests

## WP01 — Isolate offline execution and scope the live timeout

Dependencies: none. One lane and one test-only commit. Implementer node-norris / gpt-6.2-sol; independent reviewer reviewer-renata / gpt-6.2-astra. [WP prompt](tasks/WP01-heartbeat-fixtures.md)

- [ ] T001 Reproduce endpoint contamination and the default timeout without a provider.
- [ ] T002 Isolate offline manifest calls and restore endpoint state.
- [ ] T003 Match live eligibility to the resolver and scope the timeout.
- [ ] T004 Exercise all six endpoint configurations and the paired delay control.
- [ ] T005 Run the normal gates and hand back the evidence.

## Shared-file protocol

| Owner | Editor | Scope |
| --- | --- | --- |
| WP01 | WP01 implementer | tests/heartbeat/fixture-suite.test.ts only. Put focused helper restoration or isolation assertions in the same file where needed. Use external scratch for injected probes and delayed controls. |
| Mission | Orchestrator | Record design analysis after required gates and handle generated mission state, scope checks and integration. |

## Hand-back points

Return the restored candidate, exact counts, controlled failures and scratch log inventory for independent review. Report unexpected out-of-map needs before editing. The reviewer reruns the controls. The orchestrator handles commits, status transitions and authorized external actions. Hosted CI evidence is recorded on the ordinary clean PR.

## Implement-phase orchestration rules

Materialize the finalized single lane and integrate coordination before implementation. Check scope and key confinement at commit and merge. Regenerate generated state from the mission tooling. Fold to the planning commit followed by one green test-only commit on test/heartbeat-test-timeout. Run heavy commands sequentially, applying the wrapper once per top-level command.

## Rulings

Use the existing production resolver and the skills suite’s 600,000 ms precedent for the one dedicated live case. Run worker-global env-mutating describes sequentially. Both arms of the scratch-only timeout proof use real 600 ms per request, no fake timers and a default-deny in-process fetch. No operator secrets or endpoint configuration are required for verification.
