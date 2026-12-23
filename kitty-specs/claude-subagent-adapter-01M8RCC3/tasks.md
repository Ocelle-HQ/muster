---
model: gpt-6.2-sol
---

# Tasks

Single lane `lane-a`: WP01 → external #144 contract and refreshed analysis → WP02. WP01 can be independently approved and handed back while WP02 remains held. No partial product merge is assumed.

| WP | Steps | Owner |
| --- | --- | --- |
| [WP01](tasks/WP01-offline-adapter.md) | T001–T005, vendor rubric, static module and offline proof | node-norris, gpt-6.2-sol |
| [WP02](tasks/WP02-cli-report-held.md) | T006–T009, held integration | node-norris, gpt-6.2-sol, subject to refresh |

| Owner | Editor | Allowed edit |
| --- | --- | --- |
| WP01 | WP01 | Adapter, focused fixture helpers and tests, canonical rubric, index and documented exceptions/mirrors. |
| WP02 | WP02 only after refresh | Exact owned paths in the refreshed plan, existing CLI block, static report usage, generated artifact, and CI integration. |
| #144 | #144 | Layer enum, schema, binding contract. |
| Orchestrator | Orchestrator | Claims, Git, hosted actions, draft state, scope/key check and final one-commit-per-WP fold. |

Each hand-back delivers exact reds and greens, independent gate reproduction and staged scope/key check before history folding. Regenerate artifacts from the approved producer. No secrets or operator infrastructure actions are expected. #144 landing is a genuine external dependency for WP02.

## WP01 — Document and implement offline Claude subagent directory checks

Dependencies: none. [Work package](tasks/WP01-offline-adapter.md)

- [ ] T001 Complete the work defined in the linked prompt.
- [ ] T002 Complete the work defined in the linked prompt.
- [ ] T003 Complete the work defined in the linked prompt.
- [ ] T004 Complete the work defined in the linked prompt.
- [ ] T005 Complete the work defined in the linked prompt.

## WP02 — Integrate directory CLI and published report after the binding revision

Dependencies: WP01. [Work package](tasks/WP02-cli-report-held.md)

- [ ] T006 Complete the work defined in the linked prompt.
- [ ] T007 Complete the work defined in the linked prompt.
- [ ] T008 Complete the work defined in the linked prompt.
- [ ] T009 Complete the work defined in the linked prompt.
