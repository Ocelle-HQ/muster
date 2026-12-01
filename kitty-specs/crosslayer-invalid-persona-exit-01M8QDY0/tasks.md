---
model: gpt-6.2-sol
---
# Tasks

Single lane, one work package and independent review before integration.

| WP | Steps | Owner |
| --- | --- | --- |
| [WP01](tasks/WP01-persona-exit.md) | T001–T004, baseline, typed boundary, compatibility and docs | node-norris / gpt-6.2-sol |

## Shared-file protocol

WP01 owns only the paths in the prompt. Any edit to shared manifest-runner or CLI code is limited to the error-handling seams named in the plan. Preserve other PRs' edits and only touch the scoped changelog bullet. The orchestrator owns lane management, scope/key checks, Git, hosted actions and history folding. Hand back exact changed paths, before/after evidence, error identity/fail-fast proof, restored negative control and gate results.

## WP01 — Classify RFC-1-invalid crosslayer persona input as an execution error

Dependencies: none. [Work package](tasks/WP01-persona-exit.md)

- [ ] T001 Complete the work defined in the linked prompt.
- [ ] T002 Complete the work defined in the linked prompt.
- [ ] T003 Complete the work defined in the linked prompt.
- [ ] T004 Complete the work defined in the linked prompt.
