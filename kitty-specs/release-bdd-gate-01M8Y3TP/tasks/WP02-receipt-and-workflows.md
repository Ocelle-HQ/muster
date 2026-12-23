---
work_package_id: WP02
title: Verify bounded BDD evidence and rehearse the release boundary
dependencies:
- WP01
requirement_refs:
- FR-001
- FR-002
- FR-003
- FR-004
- FR-005
- FR-006
- C-001
- NFR-001
tracker_refs: []
planning_base_branch: feat/wave-3-177
merge_target_branch: feat/wave-3-177
branch_strategy: Planning artifacts for this mission were generated on feat/wave-3-177. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/wave-3-177 unless the human explicitly redirects the landing branch.
subtasks:
- T005
- T006
- T007
- T008
- T009
history: []
agent_profile: node-norris
authoritative_surface: scripts/release-smoke-evidence.mjs
create_intent:
- .github/workflows/release-smoke-rehearsal.yml
execution_mode: code_change
model: gpt-6.2-astra
owned_files:
- scripts/release-smoke-evidence.mjs
- scripts/release-guard.mjs
- tests/scripts/release-smoke-evidence.test.ts
- tests/scripts/release-guard.test.ts
- .github/workflows/release.yml
- .github/workflows/release-smoke-rehearsal.yml
- qa/release-smoke/README.md
- qa/release-smoke/pack-lock.json
- qa/release-smoke/requirements.lock
- qa/release-smoke/spec.md
- qa/release-smoke/tasks/WP01-cases.md
tags: []
agent: "codex"
shell_pid: "10094"
---

# Verify evidence and publication boundaries

- T005. Replace obsolete pack ingestion, carrier generation and unconditional activation hold with validated repository-owned BDD evidence. Delete the four obsolete active QA assets listed under qa/release-smoke; preserve historical mission records. Verify each original JUnit case observation-sha256 against the recomputed digest from its native facts per gate.md, rejecting missing or mismatched bindings. Generate safe JUnit, measured mapping/coverage, report and tightly bound receipt.
- T006. Retain all official/latest candidate selection, provenance and integrity guards. Implement the single pure shared admission predicate in the owned evidence module. The real publication callsite fixes controlled mode; both bootstrap and OIDC must require controlled mode, exact candidate/runtime identity and successful uploaded evidence for same run/attempt. Remove external pack checkout/pip from workflow. No change to release enablement, literal authentication configuration, no-release or verify treatment.
- T007. Add dedicated secretless PR rehearsal workflow targeting dev using actual PR head SHA, checkout identity check, persist-credentials false and pinned dependencies. The stub callsite fixes rehearsal mode and calls the same pure admission predicate as real publication, with only no-write spies available. Both legs run the same entry point, segregate candidates and evidence. Assert healthy reaches harmless stub only; intentionally regressed blocks with exactly invalid_persona/native 0 and three healthy cases. Require distinct SRI and recorded mutation. No release mechanism reachable. Always attempt allowlisted sanitized upload; verify expected states and upload success after both legs, fail if either leg missing or wrong.
- T008. Exercise cross-mode replay, stale/mismatched SHA, version, run, attempt, integrity, missing/duplicate/faked scenario or upload, failed/cancelled/skipped smoke. Mutate a legitimate graded positive word count to another passing count below 35 without changing four statuses, totals or original JUnit; reject the split evidence. For a healthy runner with corrupt receipt/failed upload, assert both fixed-mode callsites block. In isolated offline copy bypass the shared predicate and prove both callsite tests catch forbidden spy invocation; test all four scenarios after the second case fails. Verify sanitizer, early preparation failure and correctness of go/no-go, no uploaded raw runner logs or user material.
- T009. Document matched commands/inputs, report fields and gate boundaries in QA README; run both typechecks, build, targeted suites, actionlint, package compatibility and clean installed rehearsal. Give orchestration exact CI artifacts/run IDs if observed; list hosted evidence pending otherwise. No actual provider, credentials, publication or Release dispatch.

## Activity Log

- 2026-12-03T14:23:31Z – codex – shell_pid=6509 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Frozen reviewed scope includes the two runner hold replacement lines. Thirty-six focused tests, both strict checks, build, citations and actionlint passed. Genuine offline installed 2.0.0 healthy and intentional regression measured; both mocked gates detect bypass. Hosted proof pending.
- 2026-12-03T14:29:03Z – codex – shell_pid=6509 – Frozen reviewed scope includes the two runner hold replacement lines. Thirty-six focused tests, both strict checks, build, citations and actionlint passed. Genuine offline installed 2.0.0 healthy and intentional regression measured; both mocked gates detect bypass. Hosted proof pending.
- 2026-12-03T14:29:05Z – codex – shell_pid=8413 – Started review via action command
- 2026-12-03T14:29:49Z – codex – shell_pid=8413 – Moved to planned
- 2026-12-03T14:29:51Z – codex – shell_pid=9314 – Started implementation via action command

- 2026-11-30 · delegated implementer · Red-first traceability control now associates all four BDD observations with current FR-002. Thirty-seven offline tests, strict type checks, actionlint and remeasurement passed.
- 2026-12-03T14:31:04Z – codex – shell_pid=9314 – Red-first traceability control now associates all four BDD observations with current FR-002. Thirty-seven offline tests, strict type checks, actionlint and remeasurement passed.
- 2026-12-03T14:31:06Z – codex – shell_pid=10094 – Started review via action command
