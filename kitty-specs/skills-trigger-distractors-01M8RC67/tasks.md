---
model: gpt-6.2-astra
---

# Tasks

Single lane `lane-a`, one implementation work package.

| WP | Steps | Owner and model |
| --- | --- | --- |
| [WP01](tasks/WP01-opt-in-tools.md) | T001–T004, red proof, validation/transport, compatibility, docs and gates | node-norris, gpt-6.2-astra |

## Shared-file protocol

| Owner | Editor | Allowed edit |
| --- | --- | --- |
| WP01 | WP01 | Only Skills manifest validation, legacy Skills run CLI block, existing focused tests and Skills run reference subsection. Keep current #169 lines and other command surfaces. |
| Orchestrator | Orchestrator | Design gates, lane lifecycle, scope/key check, Git, hosted actions and history fold. |

No new dependencies, operator setup or secrets. Hand back exact paths, full red/green logs, native and report byte comparisons, and explicit limits of the synthetic proof. Reviewer verifies with scratch-only fixtures.

## WP01 — Offer ordered opt-in competing descriptions to the legacy Skills grader

Dependencies: none. [Work package](tasks/WP01-opt-in-tools.md)

- [ ] T001 Complete the work defined in the linked prompt.
- [ ] T002 Complete the work defined in the linked prompt.
- [ ] T003 Complete the work defined in the linked prompt.
- [ ] T004 Complete the work defined in the linked prompt.
