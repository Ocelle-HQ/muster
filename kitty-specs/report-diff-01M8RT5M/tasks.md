# Work packages

| WP | Depends on | Hand-back |
| --- | --- | --- |
| WP01 | None | Shared join, source normalization, static inventory with measured controls. |
| WP02 | WP01 | Observational statistics, confounders and exact status/exit aggregation facts. |
| WP03 | WP02 | Public CLI, file/directory validation, renderers, docs and full integrated evidence. |

WP01 owns new src/core/report/diff.ts; WP02 may extend only its comparison assembly and types after WP01 approval. WP03 owns CLI and I/O; no other WP edits shared command registration or report merge I/O. WP01 owns the single Skills consumer refactor. Use separate fixture tests per WP. Route implementation to node-norris / gpt-6.2-sol and independent review to reviewer-renata / gpt-6.2-astra. Formal claim precedes edits. Orchestrator owns lane materialization, Git, hosted gate, integration/rebase and publication. Recheck target branch and #147 scheme contract before integration. Operator credentials are unnecessary.

## WP01 — Align source identities and static findings

Dependencies: none. [Work package](tasks/WP01-identity.md)

- [x] T001 Complete the work defined in the linked prompt.
- [x] T002 Complete the work defined in the linked prompt.
- [x] T003 Complete the work defined in the linked prompt.

## WP02 — Compare observed behavioral populations

Dependencies: WP01. [Work package](tasks/WP02-statistics.md)

- [x] T004 Complete the work defined in the linked prompt.
- [x] T005 Complete the work defined in the linked prompt.
- [x] T006 Complete the work defined in the linked prompt.

## WP03 — Expose and verify offline report diff

Dependencies: WP02. [Work package](tasks/WP03-cli.md)

- [ ] T007 Complete the work defined in the linked prompt.
- [ ] T008 Complete the work defined in the linked prompt.
- [ ] T009 Complete the work defined in the linked prompt.
