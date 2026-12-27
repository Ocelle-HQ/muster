---
model: gpt-6.2-sol
---

# Declarative rule pack work packages

| WP | Needs | Scope | Routing |
|---|---|---|---|
| [WP01](tasks/WP01-format.md) | — | Public schema, strict YAML and local graph | node-norris, GPT-6.2 Sol |
| [WP02](tasks/WP02-matching.md) | WP01 | Five passive matchers and fixtures | node-norris, GPT-6.2 Sol |
| [WP03](tasks/WP03-integration.md) | WP01, WP02 | CLI, report binding, waiver-only protection | node-norris, GPT-6.2 Astra |
| [WP04](tasks/WP04-guide.md) | WP03 | Example, documentation, package use and downstream evidence | node-norris, GPT-6.2 Sol |

## Shared-file protocol

| File | First editor | Later editor and limit |
|---|---|---|
| src/core/report/finding-policy.ts | WP01 | Reuse/extract pure glob matcher only. WP03 may add narrow waiver-only evaluator input after first review. |
| src/cli/index.ts | WP03 | Orchestrator rebases later wave edits and reruns touched controls. |
| schemas/report-v1.json | WP03 | Update related structural pin only after final additive bytes and verify report fixtures. |
| docs/rubric/recorded-gaps.md | WP04 | Numeric citation offsets only if the existing gate requires them. |

Each WP stops with red/green artifacts, exact touched paths and no repository mutations beyond scoped edits. Independent review precedes next claim. Orchestrator owns feature branch, lane integration, key check, commands emitting GitHub writes and the history fold. Materialize approved dependency tips before starting dependent lanes. Regenerate derivative artifacts from their canonical inputs. No operator credentials, infrastructure or registry work.

## WP01 — Define and load declarative pack v1

Dependencies: none. [Work package](tasks/WP01-format.md)

- [x] T001 Complete the work defined in the linked prompt.
- [x] T002 Complete the work defined in the linked prompt.
- [x] T003 Complete the work defined in the linked prompt.

## WP02 — Evaluate five passive Markdown matchers

Dependencies: WP01. [Work package](tasks/WP02-matching.md)

- [x] T004 Complete the work defined in the linked prompt.
- [x] T005 Complete the work defined in the linked prompt.
- [x] T006 Complete the work defined in the linked prompt.

## WP03 — Bind rule packs to the offline check and report gate

Dependencies: WP01, WP02. [Work package](tasks/WP03-integration.md)

- [x] T007 Complete the work defined in the linked prompt.
- [x] T008 Complete the work defined in the linked prompt.
- [x] T009 Complete the work defined in the linked prompt.
- [x] T010 Complete the work defined in the linked prompt.
- [x] T011 Complete the work defined in the linked prompt.

## WP04 — Ship and verify the example rule pack

Dependencies: WP03. [Work package](tasks/WP04-guide.md)

- [ ] T012 Complete the work defined in the linked prompt.
- [ ] T013 Complete the work defined in the linked prompt.
- [ ] T014 Complete the work defined in the linked prompt.
