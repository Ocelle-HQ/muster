---
model: gpt-6.2-astra
---

# Tasks — JUnit status projection

Single sequential lane `lane-a`. WP01 → WP02. Reviewer-renata independently checks both handbacks. Status, scope/key check, staging, commits and hosted actions belong to the orchestrator.

| WP | Subtasks | Profile and model | Prerequisite |
| --- | --- | --- | --- |
| [WP01](tasks/WP01-junit-projection.md) | T001–T004, named rules, pure XML and proofs | node-norris, gpt-6.2-astra | none |
| [WP02](tasks/WP02-junit-cli-packaging.md) | T005–T009, CLI, writer, fixture and package evidence | node-norris, gpt-6.2-astra | WP01 |

WP02 consumes WP01’s API and may not modify WP01 paths without a reviewed scope allowance. Each hand-back contains exact files, proof paths and limitations; temporary mutations and scratch results stay outside tracked files. The release assertion for #95 is additive to #94/#93, with each new root or merged entry located beside its original family. Other active missions own their command behavior and fixtures.

## WP01 — Document and implement the pure JUnit status projection

Dependencies: none. [Work package](tasks/WP01-junit-projection.md)

- [x] T001 Document and ground.
- [x] T002 Pure rendering.
- [x] T003 Boundary proof.
- [x] T004 Hand-back.

## WP02 — Publish opt-in JUnit through layer and merge CLIs and package fixture siblings

Dependencies: WP01. [Work package](tasks/WP02-junit-cli-packaging.md)

- [ ] T005 Extend existing layer publication.
- [ ] T006 Extend merge projection.
- [ ] T007 Exercise real offline CLI.
- [ ] T008 Golden artifacts and discoverability.
- [ ] T009 Integrated hand-back.
