---
work_package_id: WP03
title: Publish Markdown side files and packaged goldens
dependencies:
- WP02
requirement_refs:
- FR-002
- FR-008
- FR-009
- FR-010
- C-001
- C-002
- C-003
tracker_refs: []
planning_base_branch: feat/report-markdown-renderer
merge_target_branch: feat/report-markdown-renderer
branch_strategy: Planning artifacts for this mission were generated on feat/report-markdown-renderer. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/report-markdown-renderer unless the human explicitly redirects the landing branch.
subtasks:
- T009
- T010
- T011
- T012
- T013
- T014
history: []
agent_profile: node-norris
authoritative_surface: src/cli/report/writer.ts
create_intent:
- fixtures/report/a2a.md
- fixtures/report/behave.md
- fixtures/report/check.md
- fixtures/report/crosslayer.md
- fixtures/report/cts.md
- fixtures/report/heartbeat.md
- fixtures/report/memory-utilization.md
- fixtures/report/memory.md
- fixtures/report/skills.md
- fixtures/report/skprofile.md
- fixtures/report/sop.md
- fixtures/report/tools.md
- scripts/generate-report-markdown.mts
- tests/report/markdown-integration.test.ts
execution_mode: code_change
model: gpt-6.2-astra
owned_files:
- src/cli/index.ts
- src/cli/report/options.ts
- src/cli/report/writer.ts
- fixtures/report/a2a.md
- fixtures/report/behave.md
- fixtures/report/check.md
- fixtures/report/crosslayer.md
- fixtures/report/cts.md
- fixtures/report/heartbeat.md
- fixtures/report/memory-utilization.md
- fixtures/report/memory.md
- fixtures/report/skills.md
- fixtures/report/skprofile.md
- fixtures/report/sop.md
- fixtures/report/tools.md
- scripts/generate-report-markdown.mts
- tests/report/markdown-integration.test.ts
- tests/report/writer.test.ts
- tests/report/legacy-harness.ts
- tests/report/legacy-compatibility.test.ts
- tests/report/release-contract.test.ts
tags: []
agent: "codex"
shell_pid: "167473"
---

# WP03 — Artifact integration, goldens and parity

Read the spec, plan, Markdown contract, WP02 hand-back, and existing M10 writer protections. Work only in this lane. #94 owns separate merge behavior. In `src/cli/index.ts` edit only the format-forwarding seam.

## T009 — Verify untouched behavior and add report formats

Before editing, capture existing report and CLI tests over the shipped fixture matrix. Parse only permitted tokens and maintain current JSON default and resolve rejection. Forward requested formats at the existing capture. No duplicate projection, help change on unsupported commands, or change to case execution.

## T010 — Preserve writer integrity across formats

Prepare all selected bytes before acquiring ordered locks and preflight each extension's expected artifact identity. Use the existing guarded atomic write path for both file kinds. Verify absent claims, safe same-identity MD-only replacement, preservation of edited/unrelated/different-identity Markdown and input/symlink aliases. Reject malformed UTF-8 and verify the checksum against the exact persisted Markdown body bytes. Stage both destinations before publishing either and assert a preflight collision in either extension changes neither sibling. Inject a deterministic second-publication fault for both an absent first target and a valid same-identity first target. Compare exact before/after bytes: the first target contains the intended newly published bytes, the second retains its prior bytes or stays absent, source and unrelated files are unchanged, owned temps/locks are cleaned, and verdict status is preserved. Reuse write primitives, not a second file publisher.

## T011 — Add twelve deterministic packaged goldens

Use a readable regeneration script invoked via `pnpm exec tsx scripts/generate-report-markdown.mts`. Validate each released top-level JSON with both stages; render each into its same-name Markdown sibling using LF and no BOM. Treat the nested controls as recipe inputs and run them separately offline. Do not modify the released JSON or package allowlist. In the existing exact packaged fixture inventory, add a separate single-line `groups.map` for root Markdown siblings immediately beside the root JSON line. #94 appends its exact merged paths after the existing control entries. Preserve all base entries and the exact sorted assertion, and carry both additions through integration.

## T012 — Prove CLI, privacy and legacy parity

Across twelve command groups run default JSON, explicit JSON, Markdown, and both explicit token orders (`json,md` and `md,json`); assert expected extensions, a shared basename and byte-stable JSON. Reuse the existing same-root child-process matrix for legacy stdout/stderr/numeric status. Capture the report sibling inventory and raw bytes inside the declared legacy harness before it cleans scratch. Keep fatal branches, alias warnings and resolve refusal; assert invalid lists and Markdown-only reruns. Exercise cleanup and concurrency with spied local fs. Run all four independent timing/transcript flag combinations through the actual CLI with the shipped SOP recipe and separate writable report directories. Ensure sanitized text survives, raw configured secrets/host do not, and each optional section appears only when requested.

## T013 — Prove independent protective controls

Use frozen bytes for all twelve fixture comparisons. Replace renderer with a type-correct empty string in disposable scratch and show its equality test failing. Ensure malformed literal data cannot escape the generated structure, including diagnostics with GFM bare URL/email autolinks. Recompute fixture bytes and diff, package with lifecycle ignored offline, and test an isolated installed consumer against the shipped Markdown entry. Verify no package dependencies or frozen contract files changed.

## T014 — Verify and hand back

Run source/test typechecks, build, focused tests, full Vitest, V8 coverage with nonempty LCOV, audit suite secret confinement and canonical citation/register commands. Record exact toolchain, exits, focused/total counts, skips, installed tarball paths, parity observations and bounded writer failure behavior. Hand back clean candidate for independent review and hosted checks. Run optional epic smoke with a valid merged envelope only when #94 is available; no merge changes.

## Activity Log
- 2026-11-30T17:27:08Z – codex – shell_pid=146907 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Both strict checks, build and 101 focused tests passed before the narrow empty-field companion. All 12 Markdown goldens regenerated and appeared in the actual tarball. Empty renderer, prior JSON malformed UTF-8, and empty-field whitespace plants failed as intended. The #94 synthetic stack validates and renders with 22 cases and a valid raw-byte witness. Final coverage, 304 legacy invocations, installed-consumer proof and scoped reruns proceed on the frozen source.
- 2026-11-30T17:37:42Z – codex – shell_pid=146907 – Both strict checks, build and 101 focused tests passed before the narrow empty-field companion. All 12 Markdown goldens regenerated and appeared in the actual tarball. Empty renderer, prior JSON malformed UTF-8, and empty-field whitespace plants failed as intended. The #94 synthetic stack validates and renders with 22 cases and a valid raw-byte witness. Final coverage, 304 legacy invocations, installed-consumer proof and scoped reruns proceed on the frozen source.
- 2026-11-30T17:37:47Z – codex – shell_pid=167473 – Started review via action command
