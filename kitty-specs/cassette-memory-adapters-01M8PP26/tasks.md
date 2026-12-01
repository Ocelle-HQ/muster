# Work packages and hand-backs

| Package | Dependencies | Outcome | Role and model |
|---|---|---|---|
| WP01 | none | Native memory replay, common memory-suite cassette orchestration, raw baseline | node-norris, gpt-6.2-astra |
| WP02 | WP01 approved | Utilization all-arm/judge integration, real post-blinding key and stale discrimination | node-norris, gpt-6.2-astra |
| WP03 | WP02 approved | Both offline fixture suites, generator, documentation and end-to-end compat proof | node-norris, gpt-6.2-astra |

Independent reviewer-renata, gpt-6.2-astra, repeats each acceptance proof. Orchestrator materializes exactly one shared lane after formal claim for each sequential WP and issues implementation/review prompts; no new file is authorized by this draft until the formal gate. Three WPs, no independent implementation lane. Issue #103 remains follow-up after this mission.

| Contested path | Owner and permitted edit |
|---|---|
| src/cli/index.ts | WP01 memory command group/options and native memory output only. WP02 utilization command group/options and native utilization output only. Preserve #92 capture paths and all other command groups. |
| src/cli/report/static.ts | WP01 projectMemory replay measurements only. WP02 projectMemoryUtilization and its private input type if necessary, for documented replay measurements only. Preserve other projections. |
| src/cli/memory-cassette.ts | WP01 owns private common orchestration; WP02 consumes its public-to-CLI contract and requests an exact exception before editing it. No core changes. |
| fixtures/cassettes/memory/, fixtures/cassettes/memory-utilization/ | WP03 owns both generated fixture trees and regenerates from a reviewed recipe after any rebase. Existing cassette and #92 golden fixtures are byte-stable controls. |
| docs/rubric/recorded-gaps.md | No planned prose edit. If validators establish existing numeric source anchors drift due to scoped CLI additions, report the exact numeric-only update to the orchestrator before modifying the document. |

T001–T005 in WP01 cover FR-001/002/004/006/007/008/010 and baseline capture. T006–T010 in WP02 cover FR-003–008. T011–T015 in WP03 cover FR-009/010 and end-to-end SC-001–009. The WP prompts list explicit ownership.

All heavy jobs use the pinned Node 22 toolchain and one heavy wrapper, sequentially. Agents own only lane code and test/regeneration output, return raw proof and Activity Log row, and never stage, commit, merge, rebase, push, change labels/status, or edit hosted settings. The orchestrator checks write scope/key confinement, coordinates dependency integration, materializes each lane, records approval, preserves one commit per WP plus planning on history fold, and verifies final protected branch state and hosted head checks before authorized squash. Scratch reproduction and frozen byte controls stay outside the commit. Operator actions comprise any actual new hosting or secret configuration if required; this design requires neither.

## WP01 — Record and replay recall and privacy cases

Dependencies: none. [Work package](tasks/WP01-memory-case-seam.md)

- [x] T001 Complete the work defined in the linked prompt.
- [x] T002 Complete the work defined in the linked prompt.
- [x] T003 Complete the work defined in the linked prompt.
- [x] T004 Complete the work defined in the linked prompt.
- [x] T005 Complete the work defined in the linked prompt.

## WP02 — Record and replay learning-lift subjects and blinded judges

Dependencies: WP01. [Work package](tasks/WP02-learning-lift-replay.md)

- [x] T006 Complete the work defined in the linked prompt.
- [x] T007 Complete the work defined in the linked prompt.
- [x] T008 Complete the work defined in the linked prompt.
- [x] T009 Complete the work defined in the linked prompt.
- [x] T010 Complete the work defined in the linked prompt.

## WP03 — Publish synthetic tapes and prove compatibility

Dependencies: WP02. [Work package](tasks/WP03-fixtures-and-compatibility.md)

- [ ] T011 Complete the work defined in the linked prompt.
- [ ] T012 Complete the work defined in the linked prompt.
- [ ] T013 Complete the work defined in the linked prompt.
- [ ] T014 Complete the work defined in the linked prompt.
- [ ] T015 Complete the work defined in the linked prompt.
