---
model: gpt-6.2-sol
---

# Tasks
Two parallel implementation WPs with no shared product files, one atomic integration and one protected CI cycle.

| WP | Steps | Owner |
| --- | --- | --- |
| [WP01](tasks/WP01-scope-migration.md) | T001–T004, source identity, qualified consumer references, pack/install controls | node-norris |
| [WP02](tasks/WP02-release-guard.md) | T005–T008, workflow and deterministic guard, AGENTS shipped roots | node-norris |

## Shared-file protocol and hand-back
WP01 exclusively edits root package identity and listed docs; WP02 exclusively edits release workflow, guard/tests and AGENTS.md. No dependency edge between implementations. Each lane returns exact files and offline proof for independent review. The orchestrator owns final source pack verification on integrated head, one draft/PR, approvals, Git, secrets, registry ceremony and issue evidence. Reference both issues without closing. The owner selected the target and delegated release work; bootstrap auth, verified release and subsequent normal OIDC publication remain explicit external gates.

## WP01 — Migrate root package identity and consumer instructions

Dependencies: none. [Work package](tasks/WP01-scope-migration.md)

- [ ] T001 Complete the work defined in the linked prompt.
- [ ] T002 Complete the work defined in the linked prompt.
- [ ] T003 Complete the work defined in the linked prompt.
- [ ] T004 Complete the work defined in the linked prompt.

## WP02 — Guard and verify new-scope releases

Dependencies: none. [Work package](tasks/WP02-release-guard.md)

- [ ] T005 Complete the work defined in the linked prompt.
- [ ] T006 Complete the work defined in the linked prompt.
- [ ] T007 Complete the work defined in the linked prompt.
- [ ] T008 Complete the work defined in the linked prompt.
