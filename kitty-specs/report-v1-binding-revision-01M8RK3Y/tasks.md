---
model: gpt-6.2-sol
---

# Work packages

| WP | Needs | Scope |
| --- | --- | --- |
| [WP01](tasks/WP01-contract.md) | None | Freeze additive report v1 contract |
| [WP02](tasks/WP02-capture.md) | WP01 | Capture actual bytes and shipped authority |
| [WP03](tasks/WP03-static-adapters.md) | WP02 | Bind checked inputs across check and static/mixed suites |
| [WP04](tasks/WP04-behavioral-adapters.md) | WP02 | Bind actual behavioral and mixed-suite inputs |
| [WP05](tasks/WP05-fingerprint.md) | WP01 | Implement path-bound occurrence fingerprints |
| [WP06](tasks/WP06-wiring.md) | WP03, WP04, WP05 | Wire per-suite evidence and model opt-in |
| [WP07](tasks/WP07-integration.md) | WP06 | Preserve merge semantics and prove release corpus |

## Shared-file protocol and hand-back

WP01 owns schema/types/validator/rubric; WP02 owns build/capture; WP03 and WP04 edit disjoint adapter trees; WP05 then WP06 serially edit static.ts. WP06 alone wires CLI and privacy. WP07 serially updates merge and goldens. Register any necessary missing loader with orchestration before crossing another WP’s boundary. Each lane returns exact red/green evidence, sources and limitations for independent review. Required CI runs at integrated dev head. No production publish, issue posts or release gate required for dev landing.

## Rulings

Approved line-independent path-bound fingerprints, per-suite source/run evidence and explicit requested-model opt-in. Per-suite ruleRevisions preserves truthful mixed old/new rule catalogs. Exact fields and missing/duplicate semantics are frozen in contracts/candidate.md.

## WP01 — Freeze additive report v1 contract

Dependencies: none. [Work package](tasks/WP01-contract.md)

- [x] T001 Complete the work defined in the linked prompt.
- [x] T002 Complete the work defined in the linked prompt.
- [x] T003 Complete the work defined in the linked prompt.

## WP02 — Capture actual bytes and shipped authority

Dependencies: WP01. [Work package](tasks/WP02-capture.md)

- [x] T004 Complete the work defined in the linked prompt.
- [x] T005 Complete the work defined in the linked prompt.
- [x] T006 Complete the work defined in the linked prompt.

## WP03 — Bind checked inputs across check and static/mixed suites

Dependencies: WP02. [Work package](tasks/WP03-static-adapters.md)

- [x] T007 Complete the work defined in the linked prompt.
- [x] T008 Complete the work defined in the linked prompt.
- [x] T009 Complete the work defined in the linked prompt.

## WP04 — Bind actual behavioral and mixed-suite inputs

Dependencies: WP02. [Work package](tasks/WP04-behavioral-adapters.md)

- [x] T010 Complete the work defined in the linked prompt.
- [x] T011 Complete the work defined in the linked prompt.
- [x] T012 Complete the work defined in the linked prompt.

## WP05 — Implement path-bound occurrence fingerprints

Dependencies: WP01. [Work package](tasks/WP05-fingerprint.md)

- [x] T013 Complete the work defined in the linked prompt.
- [x] T014 Complete the work defined in the linked prompt.
- [x] T015 Complete the work defined in the linked prompt.

## WP06 — Wire per-suite evidence and model opt-in

Dependencies: WP03, WP04, WP05. [Work package](tasks/WP06-wiring.md)

- [x] T016 Complete the work defined in the linked prompt.
- [x] T017 Complete the work defined in the linked prompt.
- [x] T018 Complete the work defined in the linked prompt.

## WP07 — Preserve merge semantics and prove release corpus

Dependencies: WP06. [Work package](tasks/WP07-integration.md)

- [ ] T019 Complete the work defined in the linked prompt.
- [ ] T020 Complete the work defined in the linked prompt.
- [ ] T021 Complete the work defined in the linked prompt.
