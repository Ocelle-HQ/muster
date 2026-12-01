---
work_package_id: WP02
title: Publish opt-in JUnit through layer and merge CLIs and package fixture siblings
dependencies:
- WP01
requirement_refs:
- FR-002
- FR-011
- FR-012
- NFR-001
- NFR-002
- NFR-003
tracker_refs: []
planning_base_branch: feat/report-junit-projection
merge_target_branch: feat/report-junit-projection
branch_strategy: Planning artifacts for this mission were generated on feat/report-junit-projection. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/report-junit-projection unless the human explicitly redirects the landing branch.
subtasks:
- T005
- T006
- T007
- T008
- T009
history: []
agent_profile: node-norris
authoritative_surface: src/cli/report/writer.ts
create_intent:
- scripts/generate-report-junit.mts
- tests/report/junit-cli.test.ts
- fixtures/report/a2a.junit.xml
- fixtures/report/behave.junit.xml
- fixtures/report/check.junit.xml
- fixtures/report/crosslayer.junit.xml
- fixtures/report/cts.junit.xml
- fixtures/report/heartbeat.junit.xml
- fixtures/report/memory-utilization.junit.xml
- fixtures/report/memory.junit.xml
- fixtures/report/skills.junit.xml
- fixtures/report/skprofile.junit.xml
- fixtures/report/sop.junit.xml
- fixtures/report/tools.junit.xml
- fixtures/report/merged/stack.junit.xml
- fixtures/report/merged/control/errored-case.junit.xml
- fixtures/report/merged/control/k-of-n.junit.xml
execution_mode: code_change
model: gpt-6.2-astra
owned_files:
- src/cli/report/options.ts
- src/cli/report/writer.ts
- src/cli/report/merge.ts
- scripts/generate-report-junit.mts
- tests/report/junit-cli.test.ts
- tests/report/writer.test.ts
- tests/report/merge-cli.test.ts
- tests/report/release-contract.test.ts
- site/src/content/docs/reference/cli.md
- fixtures/report/a2a.junit.xml
- fixtures/report/behave.junit.xml
- fixtures/report/check.junit.xml
- fixtures/report/crosslayer.junit.xml
- fixtures/report/cts.junit.xml
- fixtures/report/heartbeat.junit.xml
- fixtures/report/memory-utilization.junit.xml
- fixtures/report/memory.junit.xml
- fixtures/report/skills.junit.xml
- fixtures/report/skprofile.junit.xml
- fixtures/report/sop.junit.xml
- fixtures/report/tools.junit.xml
- fixtures/report/merged/stack.junit.xml
- fixtures/report/merged/control/errored-case.junit.xml
- fixtures/report/merged/control/k-of-n.junit.xml
tags: []
agent: "codex"
shell_pid: "223568"
---

# WP02 — Integration

Read WP01's guide, implementation and accepted evidence, plus the CLI and projection contracts. No layer adapter changes are needed.

## T005 — Extend existing layer publication

Put offline acceptance and preflight controls in place red-first. Extend selection and filenames, use the existing protected writer and preserve selection semantics, accepted JSON/Markdown bytes and results. Validate artifact ownership before any publish and prove native reporting failure behavior. Check partial publication on deterministic fault.

## T006 — Extend merge projection

Accept explicit single `junit` token and route serialized merged report to existing stdout/named-output mode or to the required literal `--report <dir> --report-format junit` side-file route. Guard the directory, pin deterministic merge-derived basename and reject mutually exclusive outputs without reading inputs. Use fresh-file-only guarded publication for JUnit. Preserve JSON default, validation, file protection, discovery, unrelated file diagnostics and native status. Test real merge invocation for all three JUnit dispositions and a named JUnit output rerun with no overwritten artifact. Plant deterministic pre-publication destination failure and post-publication cleanup failure, asserting artifact state, diagnostics, and unchanged native verdict after publication for 0/1/2.

## T007 — Exercise real offline CLI

Table-drive all twelve layer commands including existing mock/replay seams and uses of shared privacy/timing controls. Assert destination inventory, stream/status preservation and omission or presence of permitted content. Cover bad tokens, duplicate choices, representative three-format combination, genuine fatal zero-case XML with preserved native exit and no invented test, and parse-valid generated artifact. Check the existing legacy byte suite and JSON/Markdown fixtures.

## T008 — Golden artifacts and discoverability

Generate, read and verify fifteen exact XML siblings against validated source JSON byte-for-byte. Write deterministic regeneration command in the generator and canonical/public CLI references. Keep the existing exact release allowlist intact and append only the declared fixtures. Record independent parser proof and actual offline package/installed smoke.

## T009 — Integrated hand-back

Run required strict checks, full tests with coverage, docs/citation/privacy checks and final tracked diff/scope inspection. Report exact paths, red/green and byte status, and controls; leave CI actions to the orchestrator.

## Activity Log

- 2026-11-30T18:39:20Z – codex – shell_pid=212052 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Both strict checks and build passed. The focused run passed 125 tests before the narrow empty-field companion. All 15 XML goldens regenerated twice and parsed independently. The actual package has exactly 46 report fixture paths and its installed renderer passed before the latest companion; exact rerun follows. Existing JSON and Markdown artifacts match. A previous full-coverage snapshot had a compiled skills child allocation failure under the local memory cap and is being isolated.
- 2026-11-30T18:46:49Z – codex – shell_pid=212052 – Both strict checks and build passed. The focused run passed 125 tests before the narrow empty-field companion. All 15 XML goldens regenerated twice and parsed independently. The actual package has exactly 46 report fixture paths and its installed renderer passed before the latest companion; exact rerun follows. Existing JSON and Markdown artifacts match. A previous full-coverage snapshot had a compiled skills child allocation failure under the local memory cap and is being isolated.
- 2026-11-30T18:46:53Z – codex – shell_pid=223568 – Started review via action command
