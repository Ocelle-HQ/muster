---
model: gpt-6.2-sol
---
# Tasks — Unified report envelope

WP01 (lane A) → WP02 → WP03 → WP04 → WP05 (lane B). Gate lane B on independent acceptance of WP01. The five commits are review units for one release.

## WP01 — Freeze the report-v1 contract

Dependencies: none. Implementer node-norris / gpt-6.2-astra; reviewer reviewer-renata / gpt-6.2-astra. [Prompt](tasks/WP01-schema-contract.md)

- [x] T001 Verify the baseline and freeze the structural boundary.
- [x] T002 Implement portable semantic checks.
- [x] T003 Freeze evidence mappings and identity.
- [x] T004 Prove group representations.
- [x] T005 Pass the independent design gate.

## WP02 — Build the CLI writer and parity harness

Dependencies: WP01. Implementer node-norris / gpt-6.2-astra; reviewer reviewer-renata / gpt-6.2-astra. [Prompt](tasks/WP02-cli-writer.md)

- [x] T006 Maintain the baseline comparison harness.
- [x] T007 Define options and status handling.
- [x] T008 Implement deterministic identity and atomic writes.
- [x] T009 Exercise the writer boundary.

## WP03 — Project static and aggregate verdicts

Dependencies: WP02. Implementer node-norris / gpt-6.2-sol; reviewer reviewer-renata / gpt-6.2-astra. [Prompt](tasks/WP03-static-projections.md)

- [x] T010 Project check and conformance cases.
- [x] T011 Map suites and findings.
- [x] T012 Integrate completed static command surfaces.
- [x] T013 Prove static compatibility.

## WP04 — Connect behavioral and crosslayer evidence

Dependencies: WP03. Implementer node-norris / gpt-6.2-astra; reviewer reviewer-renata / gpt-6.2-astra. [Prompt](tasks/WP04-behavioral-evidence.md)

- [x] T014 Expose the private evidence channel.
- [x] T015 Wire behavior and cassette modes.
- [x] T016 Verify measured and unavailable evidence.
- [x] T017 Enforce privacy and timing isolation.
- [x] T018 Run the three red-first controls.

## WP05 — Publish fixtures and verify installed contracts

Dependencies: WP04. Implementer node-norris / gpt-6.2-sol; reviewer reviewer-renata / gpt-6.2-astra. [Prompt](tasks/WP05-release-contract.md)

- [ ] T019 Publish separate CLI contracts.
- [ ] T020 Generate and pin report fixtures.
- [ ] T021 Verify installed artifacts.
- [ ] T022 Run final parity and evidence suite.
- [ ] T023 Hand back release proof.

## Shared-file protocol

| Owner | Editor | Allowed surface |
| --- | --- | --- |
| WP02 | WP03, then WP04 | src/cli/index.ts only in named static/mixed dispatch and registration seams. Consume the WP02 writer API. Preserve upstream behavior. |
| WP01 | WP02–05 consumers | Freeze schema/types/rubric after review. If a variant cannot fit, return to WP01 gate and epic #91. |
| WP02 | WP05 consumer | WP05 imports the existing parity harness. WP02 owns the complete invocation matrix and capture runner; WP05 owns the checked-in expected corpus and portable release and packaging assertions. WP01 owns the rubric and index together and runs the official citation lint before its gate. |

## Hand-back points

Stop for a scope conflict, necessary frozen-contract revision or external action. Implementers return evidence, exact diff and restored green gates to the orchestrator. Reviewers independently repeat controls. WP01 approval is a mandatory gate. WP05 hands the three mandatory planning-artifact drafts listed in its prompt to the orchestrator for installation in the feature checkout outside the lane. WP05 hands hosted confirmation to the orchestrator on the clean PR. Operator steps consist of normal PR approval/merge when authorized.

## Implement-phase orchestration rules

Materialize finalized lanes, integrate coordination into the lane, merge WP01 before lane B and apply WP02–05 in dependency order. Orchestrator conducts staged scope/key confinement checks at each commit and before merge. Regenerate generated mission state and fixture files from authoritative inputs. Fold to one planning commit plus one green commit per WP, submit as one feature PR. No remote failing probes.

## Rulings

BD-001 binds portable draft-07 structural validation and a shipped semantic validator. Preserve current #58/#59 behavior and independently landed #109 controls. Refresh compatibility evidence against the actual merge base if overlaps land. No new dependency or network service.
