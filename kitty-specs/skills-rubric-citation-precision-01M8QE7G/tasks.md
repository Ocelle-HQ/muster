---
model: gpt-6.2-sol
---

# Tasks

Single lane `lane-a`, one implementation work package. Independent review precedes integration.

| WP | Steps | Owner and model |
| --- | --- | --- |
| [WP01](tasks/WP01-skills-rubric-anchors.md) | T001–T003, audit and targeted red, taxonomy correction, evidence | node-norris, gpt-6.2-sol |

## Shared-file protocol

| Owner | Editor | Allowed edit |
| --- | --- | --- |
| WP01 | WP01 | Only the affected citation prose in docs/rubric/skills-trigger-taxonomy.md and focused assertions in tests/scripts/check-rubric-citations.test.ts. |
| Orchestrator | Orchestrator | Design gates, lane lifecycle, scope/key check, Git, hosted actions and history fold. |

No new dependencies, shared runtime edits or operator setup. Hand back exact changed paths, full anchor audit, isolated negatives, restored local gates, and no-residue evidence. The orchestrator owns the integration of the single reviewed WP, generated-state regeneration, staging and key confinement, Git history fold and hosted verification.

## WP01 — Correct Skills rubric citations and enforce their exact targets

Dependencies: none. [Work package](tasks/WP01-skills-rubric-anchors.md)

- [ ] T001 Complete the work defined in the linked prompt.
- [ ] T002 Complete the work defined in the linked prompt.
- [ ] T003 Complete the work defined in the linked prompt.
