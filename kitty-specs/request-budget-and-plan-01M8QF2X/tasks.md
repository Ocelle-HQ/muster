---
model: gpt-6.2-sol
---
# Work packages

| Owner | Scope | Handoff |
| --- | --- | --- |
| WP01 | T001–T003 counter and decorator | Freeze public signatures and evidence before WP02 |
| WP02 | T004–T007 execution, case accounting, cap wiring | Freeze CLI options and report disposition before WP03 |
| WP03 | T008–T011 independent planning, integration and guide | Return plan-vs-script corpus and integrated gates |

## Shared-file protocol

WP02 owns src/cli/index.ts for cap registration, transport setup and budget report paths. WP03 edits it only for plan registration and early routing on top of WP02. WP02 creates src/cli/request-options.ts, WP03 extends its plan-only routing. Retain prior integration work and verify the resulting diff after each handoff. No generated files in lane ownership. Orchestrator materializes dependent lanes sequentially, records evidence and requires independent review before each merge, checks signing key at merge, regenerates derived state and folds history before PR. No operator credentials, services or runner changes. Hold publication for #143. Agents stop before Git or hosted writes.

WP02 owns the capped legacy publication change in core/cassette/store.ts and its destructive-failure simulation on disposable fixture directories. WP03 may extract read-only preflight/enrollment logic in the memory, skill-heartbeat and sop-crosslayer CLI cassette modules after WP02 freezes their behavior. The exact paths are enumerated in each prompt. Offline draft preparation may proceed; merge and publication await #143.

## WP01 — Per-invocation request accounting

Dependencies: none. [Work package](tasks/WP01-dispatch.md)

- [x] T001 Complete the work defined in the linked prompt.
- [x] T002 Complete the work defined in the linked prompt.
- [x] T003 Complete the work defined in the linked prompt.

## WP02 — Enforce budgets and preserve ungraded case outcomes

Dependencies: WP01. [Work package](tasks/WP02-execution.md)

- [ ] T004 Complete the work defined in the linked prompt.
- [ ] T005 Complete the work defined in the linked prompt.
- [ ] T006 Complete the work defined in the linked prompt.
- [ ] T007 Complete the work defined in the linked prompt.

## WP03 — Offline per-layer request plans and operator guidance

Dependencies: WP02. [Work package](tasks/WP03-plan.md)

- [ ] T008 Complete the work defined in the linked prompt.
- [ ] T009 Complete the work defined in the linked prompt.
- [ ] T010 Complete the work defined in the linked prompt.
- [ ] T011 Complete the work defined in the linked prompt.
