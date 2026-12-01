---
mission: ci-test-typecheck-01M8J491
model: gpt-6.2-sol
---
# Tasks — Check test TypeScript in CI

## WP01 — Enforce the strict test compiler gate

**Priority** P1 · **Dependencies** none · **Lane** one · **Implementer** node-norris / gpt-6.2-sol · **Reviewer** reviewer-renata / gpt-6.2-astra. One independently reviewable, green implementation commit covers the complete mission. [WP01 prompt](tasks/WP01-test-typecheck.md)

- [ ] T001 Capture red-first behavior, diagnostic inventory and clean production build baseline.
- [ ] T002 Add the strict local command, retire misleading Vitest wiring and correct guidance.
- [ ] T003 Restore type safety in adapter, cassette and test-fixture assertions.
- [ ] T004 Type the two script modules and complete the strict diagnostic inventory.
- [ ] T005 Wire the unconditional CI step and verify membership plus both controlled failures.
- [ ] T006 Verify clean suite, production/package parity and hosted hand-back evidence.

**Success criteria** SC-001 through SC-004. The reviewer checks the same command that CI invokes, two independent temporary failures, unchanged production outputs, and actual hosted results on the ordinary clean PR. Hosted evidence belongs to the orchestrator after local hand-back.

## Shared-file protocol

| Owner WP | Editor | Allowed edit |
| --- | --- | --- |
| WP01 | WP01 only | The prompt enumerates exact files. T002 owns command/config and command guidance. T003 owns ten diagnostic test files and the discrimination-control comment. T004 owns the two script diagnostic tests and two script declarations. T005 consumes the T002 command in ci.yml. |
| WP01 | Orchestrator | Integrate compatible upstream fixes only after they land on main. #109 overlaps skills imports, #125 register-schema, and #118/#119/#127 SOP tests. Rebase the lane, refresh the baseline and rerun the controls and full gates. Preserve upstream assertions. |
| Mission | Implementer and reviewer | Append implementation evidence to the main-checkout WP Activity Log and supply review feedback through the orchestration workflow. Keep scratch evidence outside product files. |

## Hand-back points

1. Implementer stops and reports missing substrate, a required out-of-map edit or an incompatible upstream change to the orchestrator. Record the rationale before any allowance.
2. With the restored candidate green, report exact files, assertions retained per diagnostic, gate counts, probe diagnostics and artifact comparisons. Orchestrator owns staging, scope/key checks, commit and movement to review. Reviewer independently replays probes and gates in scratch and hands back the verdict through authorized mission status tooling.
3. Orchestrator owns lane integration, history folding, status changes and authorized external actions. After the ordinary clean PR runs, record its SHA, URL, build step and Sonar conclusion. Operator owns any outstanding approval before merge.

## Implement-phase orchestration rules

Materialize the sole lane from finalized lanes.json, bring coordination into it before WP01 and consult the resulting path. No dependency lanes. Use one top-level heavy wrapper per heavy command, sequentially. The orchestrator checks the staged write scope and key confinement before committing and again before integrating. Regenerate generated mission state from authoritative events using Spec Kitty when needed. Keep dist, coverage and scratch evidence out of commits. Preserve the linear planning commit followed by one green WP01 commit on feat/ci-test-typecheck before the ordinary PR to main. Never publish a red probe.

## Rulings

The approved plan resolves implementation choices. No operator setting, secret, ruleset change or new approval policy is required. The operational reviewer and operator handle their existing review/merge responsibilities. An unavailable hosted result stays pending until the PR check completes. Use the existing cassette Pick as regression coverage and temporary scratch probes for negative controls. Add no permanent probe or new test suite.
