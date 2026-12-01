---
model: gpt-6.2-sol
---

# Tasks

Single lane `lane-a`, one implementation work package. Independent review precedes integration.

| WP | Steps | Owner and model |
| --- | --- | --- |
| [WP01](tasks/WP01-near-miss-fixture.md) | T001–T003, red test, fixture correction and proof | node-norris, gpt-6.2-sol |

## Shared-file protocol

| Owner | Editor | Allowed edit |
| --- | --- | --- |
| WP01 | WP01 | Canonical fixture, existing fixture-backed CTS test, existing CLI mock and its comment, and comment-only example edit. |
| Orchestrator | Orchestrator | Design gates, lane lifecycle, scope/key check, Git, hosted actions and history fold. |

No new dependencies, shared runtime edits or operator setup. Hand back exact changed paths, red/green proof, eight topic pairs, and limits of the offline proof. Keep temporary mutation files outside the deliverable.

## WP01 — Replace self-matching Skills near misses and guard the fixture

Dependencies: none. [Work package](tasks/WP01-near-miss-fixture.md)

- [ ] T001 Complete the work defined in the linked prompt.
- [ ] T002 Complete the work defined in the linked prompt.
- [ ] T003 Complete the work defined in the linked prompt.
