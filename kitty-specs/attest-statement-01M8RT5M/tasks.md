# Work packages

| WP | Source scope | Dependency | Subtasks |
| --- | --- | --- | --- |
| WP01 | Predicate schema, pure typed builder and subject grammar, offline golden/validation | None | T001–T004 |
| WP02 | CLI/file output, site endpoint/page, external handoff recipes and package/site proof | WP01 accepted | T005–T009 |

Both route to node-norris, gpt-6.2-sol. WP01 freezes input/output API for WP02 (validated ReportV1, report digest, subject list and canonical statement bytes). The root JSON schema has one owner, WP01; WP02 imports it for the site endpoint. WP02 alone edits src/cli/index.ts and site CLI reference. No file requires parallel edits. Separate other Wave 2 registrations by a narrow adjacent registration and preserve sibling commands when integrating. The two WPs cover one feature PR.

Orchestration adopts the exact scope after independent review and analyze, claims WP01, verifies frozen source and keys, then materializes WP02 against accepted WP01. Check owned files and create_intent before acceptance; fold history and resolve imports, never merge generated site/dist assets. Keep reviewed golden and source schema; regenerate build outputs from source. Profile/factory writes no Git/GitHub state; orchestrator owns claims, review, commits, pushes and PR. Hand back each WP with exact edits, red baseline, mutation and green logs. No deployed page, signer, bundle or registry attachment is implied by source gates.

## WP01 — Define the report attestation predicate and statement

Dependencies: none. [Work package](tasks/WP01-predicate.md)

- [x] T001 Complete the work defined in the linked prompt.
- [x] T002 Complete the work defined in the linked prompt.
- [x] T003 Complete the work defined in the linked prompt.
- [x] T004 Complete the work defined in the linked prompt.

## WP02 — Emit unsigned local statements and publish the predicate documentation

Dependencies: WP01. [Work package](tasks/WP02-cli-and-recipes.md)

- [ ] T005 Complete the work defined in the linked prompt.
- [ ] T006 Complete the work defined in the linked prompt.
- [ ] T007 Complete the work defined in the linked prompt.
- [ ] T008 Complete the work defined in the linked prompt.
- [ ] T009 Complete the work defined in the linked prompt.
