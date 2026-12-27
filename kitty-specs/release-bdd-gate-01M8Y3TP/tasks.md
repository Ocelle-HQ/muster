# Work packages

| WP | Steps | Dependencies | Implementation / review |
|---|---|---|---|
| WP01 Executable packaged checks | T001–T004 | none | node-norris / GPT-6.2 Astra; independent release reviewer |
| WP02 Evidence and admission | T005–T009 | WP01 | node-norris / GPT-6.2 Astra; independent release and boundary reviewers |

**Shared-file protocol.** WP01 alone owns candidate runner, feature, step code, package and lock. WP02 consumes the closed runner result interface and alone owns the evidence and release admission files. Agree ID/status/native row schema before hand-back; route changes through owner. WP01 preserves existing active fail-closed guard until WP02 replaces it atomically; use no controlled calls during either WP.

**Hand-back points.** Provide exact candidate and hashes, red/green commands, completed vs outstanding checks and sanitized evidence per WP. Orchestrator controls claims, commits, reviews, integration and draft PR. Hosted artifacts are a separate observable criterion. Operator retains Release enablement and credential authority.

**Implement-phase orchestration rules.** Merge in dependency order, regenerate lockfile from exact package pin, rerun real offline candidate and receipt checks on integrated tree. Do not fold a commit that makes publication available without the complete guard. Distinguish hosted rehearsal artifacts from controlled release evidence. No operator credentials needed for implementation.

## WP01 — Execute packaged release assertions as Gherkin scenarios

Dependencies: none. [Work package](tasks/WP01-executable-cases.md)

- [x] T001 Complete the work defined in the linked prompt.
- [x] T002 Complete the work defined in the linked prompt.
- [x] T003 Complete the work defined in the linked prompt.
- [x] T004 Complete the work defined in the linked prompt.

## WP02 — Verify bounded BDD evidence and rehearse the release boundary

Dependencies: WP01. [Work package](tasks/WP02-receipt-and-workflows.md)

- [ ] T005 Complete the work defined in the linked prompt.
- [ ] T006 Complete the work defined in the linked prompt.
- [ ] T007 Complete the work defined in the linked prompt.
- [ ] T008 Complete the work defined in the linked prompt.
- [ ] T009 Complete the work defined in the linked prompt.
