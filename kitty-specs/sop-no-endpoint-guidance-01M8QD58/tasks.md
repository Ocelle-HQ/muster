# Work packages

| WP | Dependencies | Scope | Gate |
| --- | --- | --- | --- |
| WP01 | None | SOP CLI diagnostic, matching help/reference, focused tests | FR-001–003, SC-001–004 |

## Shared-file protocol

WP01 owns the SOP-only boundary and command help in src/cli/index.ts, the SOP public CLI section and tests/sop/cli.test.ts. Numeric-only canonical references may follow displaced source line numbers with explicit narrow allowance.

## Orchestration and hand-back

Use one claimed lane. Implementer profile node-norris, GPT-6.2-sol. Hand back red/green commands, exactly edited paths, baseline behavior and gate results to the orchestrator for commit and independent WP review. The orchestrator owns lane status, key checks, history and hosted actions. No secrets, settings or operator-side provisioning are required.

## WP01 — Clarify missing SOP endpoint failures

Dependencies: none. [Work package](tasks/WP01-sop-cli.md)

- [ ] T001 Complete the work defined in the linked prompt.
- [ ] T002 Complete the work defined in the linked prompt.
- [ ] T003 Complete the work defined in the linked prompt.
