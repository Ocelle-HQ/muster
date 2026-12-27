---
work_package_id: WP03
title: Integrate CLI output and validate packaged SARIF goldens
dependencies:
- WP02
requirement_refs:
- FR-002
- FR-003
- FR-007
- FR-014
- C-001
- C-002
- C-003
- C-004
- C-005
- NFR-001
tracker_refs: []
planning_base_branch: feat/wave-3-96
merge_target_branch: feat/wave-3-96
branch_strategy: Planning artifacts for this mission were generated on feat/wave-3-96. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/wave-3-96 unless the human explicitly redirects the landing branch.
subtasks:
- T008
- T009
- T010
- T011
- T012
history: []
agent_profile: node-norris
authoritative_surface: src/cli/report/writer.ts
create_intent:
- scripts/generate-report-sarif.mts
- tests/report/sarif-cli.test.ts
- tests/report/fixtures/sarif-schema-2.1.0.json
- fixtures/report/a2a.sarif
- fixtures/report/behave.sarif
- fixtures/report/check.sarif
- fixtures/report/claude-subagent.sarif
- fixtures/report/crosslayer.sarif
- fixtures/report/cts.sarif
- fixtures/report/heartbeat.sarif
- fixtures/report/memory-utilization.sarif
- fixtures/report/memory.sarif
- fixtures/report/merged/control/errored-case.sarif
- fixtures/report/merged/control/k-of-n.sarif
- fixtures/report/merged/stack.sarif
- fixtures/report/skills.sarif
- fixtures/report/skprofile.sarif
- fixtures/report/sop.sarif
- fixtures/report/tools.sarif
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- src/cli/report/writer.ts
- src/cli/report/options.ts
- src/cli/report/merge.ts
- src/cli/report/policy-options.ts
- package.json
- pnpm-lock.yaml
- site/src/content/docs/reference/cli.md
- CHANGELOG.md
- scripts/generate-report-sarif.mts
- tests/report/sarif-cli.test.ts
- tests/report/fixtures/sarif-schema-2.1.0.json
- fixtures/report/a2a.sarif
- fixtures/report/behave.sarif
- fixtures/report/check.sarif
- fixtures/report/claude-subagent.sarif
- fixtures/report/crosslayer.sarif
- fixtures/report/cts.sarif
- fixtures/report/heartbeat.sarif
- fixtures/report/memory-utilization.sarif
- fixtures/report/memory.sarif
- fixtures/report/merged/control/errored-case.sarif
- fixtures/report/merged/control/k-of-n.sarif
- fixtures/report/merged/stack.sarif
- fixtures/report/skills.sarif
- fixtures/report/skprofile.sarif
- fixtures/report/sop.sarif
- fixtures/report/tools.sarif
tags: []
agent: "codex"
shell_pid: "627479"
---

# Integrate CLI output and validate packaged SARIF goldens

- **T008** Add sarif to existing direct format combinations and suffixes, explicit policy-destination matching and intact-write guard. Preserve no-format behavior, native output, explicit-policy precedence and directory source protections.
- **T009** Extend merge stdout and side destinations with .sarif extension, existing guards, cleanup, refusal to overwrite and discovery exclusion. Test valid static, mixed and historical inputs. Repeat direct writes and change native findings without changing identity; reject wrong-identity, modified, aliased or competing output consistently.
- **T010** Pin official schema and exact test-only draft-04 support from research. Verify a malformed results/locations payload fails the actual schema. Generate every owned .sarif, compare two clean output directories and validate all bytes including behavioral/merged controls. Keep runtime dependencies fixed.
- **T011** Run published guide against built CLI and synthetic passive specimens, all applicable command routes, projected green/failed/operational outcomes, alias and combined-output paths and waiver process/native split. Use offline passive report inputs for behavioral exclusions, never invoke a live provider. Verify all real fixture rule IDs resolve, boundary notifications and secret scans.
- **T012** Update CLI reference and Unreleased entry; recheck unchanged raw matrices, JSON/Markdown/JUnit goldens, package tarball contents, existing hosted gate contract, TS build/tests and site. Hand back local results and identify hosted gates separately.

## Activity Log

- 2026-12-01T14:51:27Z – codex – shell_pid=618370 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Fifteen real CLI controls passed, exact official schema and offline reproducible fixture generation. Build and strict checks passed. Packed sixteen goldens byte-identical. Full and site checks running.
- 2026-12-01T14:57:52Z – codex – shell_pid=618370 – Fifteen real CLI controls passed, exact official schema and offline reproducible fixture generation. Build and strict checks passed. Packed sixteen goldens byte-identical. Full and site checks running.
- 2026-12-01T14:57:54Z – codex – shell_pid=627479 – Started review via action command
