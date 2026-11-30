---
model: gpt-6.2-astra
---
# Tasks — Aggregate versioned reports

One serial lane with WP01 → WP02 → WP03. WP01's closed, validated merge must pass independent review before any CLI registration.

| WP | Routing and ownership | Subtasks |
|---|---|---|
| WP01 | node-norris / gpt-6.2-astra; independent reviewer-renata / gpt-6.2-astra. Core merge, public export, shared #92 control and merge tests. | T001 establish original shared k-of-n fixture; T002 validate/version/identity/rule merge; T003 propagate counts/native exits/timing; T004 prove closure and reversible negatives. |
| WP02 | node-norris / gpt-6.2-astra; independent reviewer-renata / gpt-6.2-astra. CLI registration, discovery/publication, guide and boundary tests. | T005 parse CLI and default JSON output; T006 constrain discovery and writes; T007 exercise directory and warning/exit boundaries; T008 publish and execute guide. |
| WP03 | node-norris / gpt-6.2-sol; independent reviewer-renata / gpt-6.2-astra. Fixture/golden and release integration. | T009 generate portable stack/controls; T010 pin exact package entries; T011 discrimination, legacy, docs and full gates; T012 hand back release evidence. |

## Shared-file protocol

| Owner | Editor | Allowed edit |
|---|---|---|
| WP01 | WP01 only | src/core/report/index.ts exports merge; tests/report/contract.test.ts extracts only shared fixture loading, retaining original assertions. |
| WP02 | WP02 only | src/cli/index.ts imports and registers an independent report merge command. No existing layer or #93 writer changes. |
| WP02 | WP03 verifies | WP02 owns the guide and final regeneration command. WP03 executes the command and returns any needed edits to WP02. |
| WP03 | WP03 only | tests/report/release-contract.test.ts keeps the exact original 12 outputs plus 2 M10 recipe checks and adds only the enumerated merged paths. |

## Hand-back and orchestration

The orchestrator materializes lanes, syncs coordination, advances status, stages, checks keys and scope, commits, rebases on newer main, pushes and handles the PR. Implementers and independent reviewers supply evidence and stop before any external action, frozen-contract change or new owned path. Use one top-level heavy wrapper per heavy gate, sequentially. Regenerate authoritative artifacts after integration. Fold one planning commit plus three reviewed green WPs. No operator credentials/settings required for local implementation. Normal operator review/merge and authorized upstream epic hand-off apply. A missing schema capability goes back to #91, never an ad hoc v1 extension.

## WP01 — Build and validate the pure report merge

Dependencies: none. [Work package](tasks/WP01-merge-semantics.md)

- [x] T001 Complete the work defined in the linked prompt.
- [x] T002 Complete the work defined in the linked prompt.
- [x] T003 Complete the work defined in the linked prompt.
- [x] T004 Complete the work defined in the linked prompt.

## WP02 — Add confined report directory aggregation

Dependencies: WP01. [Work package](tasks/WP02-merge-command.md)

- [x] T005 Complete the work defined in the linked prompt.
- [x] T006 Complete the work defined in the linked prompt.
- [x] T007 Complete the work defined in the linked prompt.
- [x] T008 Complete the work defined in the linked prompt.

## WP03 — Ship merged fixtures and verify consumers

Dependencies: WP02. [Work package](tasks/WP03-merge-release.md)

- [ ] T009 Complete the work defined in the linked prompt.
- [ ] T010 Complete the work defined in the linked prompt.
- [ ] T011 Complete the work defined in the linked prompt.
- [ ] T012 Complete the work defined in the linked prompt.
