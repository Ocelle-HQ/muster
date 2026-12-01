---
model: gpt-6.2-sol
---

# Baseline and waiver work packages

| WP | Needs | Scope | Routing |
|---|---|---|---|
| [WP01](tasks/WP01-policy.md) | — | Pure formats, clock input, matching and evaluator | node-norris, GPT-6.2 Sol |
| [WP02](tasks/WP02-attribution.md) | WP01 | Native static causality, residual errors, protected exclusions | node-norris, GPT-6.2 Sol |
| [WP03](tasks/WP03-cli.md) | WP01, WP02 | CLI, files, annotated reports, policy exit | node-norris, GPT-6.2 Sol |
| [WP04](tasks/WP04-consumers.md) | WP03 | Guides, example, consumer/regression proof | node-norris, GPT-6.2 Sol |

## Shared-file protocol

| File | First editor | Later editor and limit |
|---|---|---|
| src/cli/report/static.ts | WP01 scheme literal only | WP02 internal native attribution; preserve identical tuple/digest |
| src/cli/index.ts | WP02 native attribution hooks only | WP03 registration/IO/finalization after WP02 review |
| docs/rubric/recorded-gaps.md | WP04 | Numeric citation offsets only if checks require |
| Other wave CLI work | Independent branch | Orchestrator rebases latest dev and reruns touched controls before integration |

## Hand-back points and implement-phase orchestration

Every WP returns exact owned paths, red-first controls, green checks and evidence for independent reviewer Renata/Astra before the next lane starts. Native attribution coverage and untouched raw-report fixtures gate WP03. Orchestrator materializes approved lane tips, resolves shared file integration, reruns typechecks and offline CLI/process gates, folds to a single feature PR and waits for normal hosted checks. Agents do not publish or update issues. No operator credentials or registry steps.

## Rulings

Use the requested UTC CLI clock and every exit-affecting static severity; Heartbeat advisory is the positive non-error control. #96 owns SARIF, #151 diff, #152 additional rules and #155 project configuration. Preserve ordinary native counts and evidence. Exact policy exit and mutation semantics are in contracts/policy.md.

## WP01 — Parse, match and evaluate external policies

Dependencies: none. [Work package](tasks/WP01-policy.md)

- [x] T001 Complete the work defined in the linked prompt.
- [x] T002 Complete the work defined in the linked prompt.
- [x] T003 Complete the work defined in the linked prompt.
- [x] T004 Complete the work defined in the linked prompt.

## WP02 — Identify actionable static findings and native residual failures

Dependencies: WP01. [Work package](tasks/WP02-attribution.md)

- [x] T005 Complete the work defined in the linked prompt.
- [x] T006 Complete the work defined in the linked prompt.
- [x] T007 Complete the work defined in the linked prompt.
- [x] T008 Complete the work defined in the linked prompt.

## WP03 — Apply policy at the CLI and publish files safely

Dependencies: WP01, WP02. [Work package](tasks/WP03-cli.md)

- [x] T009 Complete the work defined in the linked prompt.
- [x] T010 Complete the work defined in the linked prompt.
- [x] T011 Complete the work defined in the linked prompt.
- [x] T012 Complete the work defined in the linked prompt.

## WP04 — Publish static gate guide and downstream contract

Dependencies: WP03. [Work package](tasks/WP04-consumers.md)

- [ ] T013 Complete the work defined in the linked prompt.
- [ ] T014 Complete the work defined in the linked prompt.
- [ ] T015 Complete the work defined in the linked prompt.
