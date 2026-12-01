---
work_package_id: WP02
title: Expose one-field CLI explanations
dependencies:
- WP01
requirement_refs:
- FR-001
- FR-002
- FR-003
- FR-004
- FR-005
- NFR-001
- C-001
tracker_refs: []
planning_base_branch: feat/resolve-field-provenance
merge_target_branch: feat/resolve-field-provenance
branch_strategy: Planning artifacts for this mission were generated on feat/resolve-field-provenance. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/resolve-field-provenance unless the human explicitly redirects the landing branch.
subtasks:
- T006
- T007
- T008
- T009
- T010
agent: "codex"
history: []
agent_profile: node-norris
authoritative_surface: src/cli/index.ts
create_intent:
- src/cli/explain.ts
- tests/unit/resolve-explain-cli.test.ts
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- src/cli/index.ts
- src/cli/explain.ts
- tests/unit/resolve-explain-cli.test.ts
tags: []
shell_pid: "17775"
---

# WP02 — Expose one-field CLI explanations

Read [spec](../spec.md), [plan](../plan.md), [data model](../data-model.md), [CLI contract](../contracts/explain.md) and [quickstart](../quickstart.md). Use only the owned files listed above.

## Subtasks and acceptance

- [ ] T006 Start with a failing real runCli test. Add the resolve-local option, track repeated occurrences, validate grammar and distinguish explicit format via option-source metadata. Check both argument orders, default versus explicit canonical-json, global JSON before/after command, invalid syntax and a missing root to prove usage-first exit 2 with the syntax/conflict diagnostic on stderr, no file-read diagnostic and empty stdout.
- [ ] T007 Use WP01’s request-scoped adapter in the existing checkSoulFile path. Preserve loader restrictions, mode and report gate. Cover strict failures, malformed/materialized invalid input, cycle and rejected references via real temp-file CLI tests. All failure stdout is empty; preserve execution errors and suppress successful permissive warnings while printing actual profile and state. Combine a failed check with state.base: require the ordinary failed-report diagnostic, no lookup diagnostic or winner and empty stdout. Run separate successful permissive profile-fallback and state-fallback cases and assert actually applied names, exit 0 and empty stderr for each.
- [ ] T008 Render escaped selections, source paths, route, phase, values, winner, final effective value and final newline. Implement reserved roots including descendants, scalar/list terminal, unsupported map/list traversal, never-present, explicit null, loss and restoration priorities. Verify lost history, authored blocker path/value, absent/no winner on stderr.
- [ ] T009 Check raw displayed values recursively before any output. A nonfinite leaf, nested list, superseded assignment or replacing ancestor produces diagnostic and source on stderr, exit 1 and no winner. Test .inf, -.inf, .nan and genuine null with real extension fields; keep unflagged bytes unchanged.
- [ ] T010 Run pnpm exec vitest run tests/unit/resolve-explain-cli.test.ts tests/unit/cli.test.ts and pnpm typecheck:tests. Plant a report-gate bypass against an invalid materialized config and verify an empty-stdout assertion goes red; remove plant and verify green.

## Review and hand-back

Use Node 22 and pnpm 10.27.0. Prefix each heavy suite/build with the shared heavy wrapper exactly once, serially. Give the orchestrator changed paths, base SHA, red-first failure, plant failure, removed-plant confirmation and green commands. Stop for scope exceptions or git/GitHub operations. The independent reviewer reruns the actual gates and hands back findings or approval. Only the orchestrator may commit, integrate, push or open a PR within operator authorization.

## Activity Log

The orchestrator appends dated main-checkout records of the implementer hand-back and reviewer disposition, listing files, gate counts, red-first and plant proofs, and decisions.
- 2026-11-30T15:29:32Z – codex – shell_pid=14783 – Assigned agent via action command

# M23 WP02 implementer hand-back

Lane-b base 25ddae7cf55a1ab82b6969ac649c8d39ca6037cf. Ready for independent review. Owned files are src/cli/index.ts, src/cli/explain.ts and tests/unit/resolve-explain-cli.test.ts. No git writes or GitHub operations.

Loaded node-norris, AGENTS.md, implementation rules, the generated work package and shared mission inputs. Node 22.23.5, pnpm 10.27.0, shared heavy wrapper used per command. The generated prompt's optional charter selectors terminology-canon and code-review-checklist returned “No charter section found” in this checkout.

- Red first: heavy pnpm exec vitest run tests/unit/resolve-explain-cli.test.ts against the unmodified production code. The real local-assignment test expected code 0 and the authored winner, received code 2 with unknown option '--explain' and empty stdout (m23-cli-red.log).
- Scoped the option to resolve. Commander tracks duplicate assignments and its option-source API distinguishes explicit canonical-json from the implicit default. Actual report selection and ordinary diagnostics are preserved through checkSoulFile and its existing restricted loader.
- New in-process runCli tests use real temporary Soul files. They cover both orders of explicit format conflicts, global JSON on both sides, path grammar before file loading, cycles, broken/restricted references, strict and separate permissive fallback cases, invalid materialized configs and precedence over state.base. They independently exercise reserved descendants, map and list traversal, scalar, atomic list, null, historical removal/restoration, escape controls in values/paths/selections, and nonfinite nested/superseded/blocker values.
- Scratch report-gate plant: in the check following checkSoulFile, replaced !report.ok with (!opts.explain && !report.ok). Ran heavy pnpm exec vitest run tests/unit/resolve-explain-cli.test.ts -t 'gates a materialized'. The empty-stdout assertion failed on a winning name row and effective value despite the stored schema error (m23-cli-plant.log). Restored the scratch index.ts from the intact lane.
- After removing the plant, heavy pnpm exec vitest run tests/unit/resolve-explain-cli.test.ts tests/unit/cli.test.ts passed 90/90 in two files (m23-cli-suite.log). heavy pnpm typecheck:tests passed (m23-cli-type.log), and git diff --check passed.
- 2026-11-30T15:34:18Z – codex – shell_pid=14783 – Ready for review
- 2026-11-30T15:34:21Z – codex – shell_pid=17775 – Started review via action command
- 2026-11-30T15:35:53Z – codex – shell_pid=17775 – Independent GPT review approved. Evidence in kitty-specs/resolve-field-provenance-01M8PFY5/reviews/WP02-review.md.
