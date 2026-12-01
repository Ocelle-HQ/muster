---
model: gpt-6.2-sol
---

# Work packages

| WP | Dependency | Scope | Gates |
| --- | --- | --- | --- |
| [WP01](tasks/WP01-operator-phrases.md) | None; lane-a; node-norris, gpt-6.2-sol; T001–T004 | Whole-token operator lookup, corpus comparison, focused tests and documentation | FR-001–003, NFR-001, C-001, SC-001–004 |

Formal claim precedes edits. One implementer owns the matcher and regression surfaces; an independent reviewer repeats the controls and examines every corpus delta. The orchestrator owns Git/GitHub, scope/key checks, integration and hosted results.

## Shared-file protocol

WP01 owns only the paths listed in its prompt. The helper is optional, the register is limited to necessary numeric anchor changes and the changelog uses the scoped #125 insertion. Hand back exact changed paths, controlled red and green outputs, the partitioned before/after corpus comparison and rationale for every delta. The orchestrator owns lane status, scope/key checks, history folding and hosted actions.

## WP01 — Match contiguous operator phrases and verify corpus changes

Dependencies: none. [Work package](tasks/WP01-operator-phrases.md)

- [ ] T001 Complete the work defined in the linked prompt.
- [ ] T002 Complete the work defined in the linked prompt.
- [ ] T003 Complete the work defined in the linked prompt.
- [ ] T004 Complete the work defined in the linked prompt.
