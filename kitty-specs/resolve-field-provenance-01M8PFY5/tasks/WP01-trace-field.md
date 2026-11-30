---
work_package_id: WP01
title: Trace effective field assignments
dependencies: []
requirement_refs:
- FR-006
- FR-007
- FR-008
- NFR-001
- C-001
tracker_refs: []
planning_base_branch: feat/resolve-field-provenance
merge_target_branch: feat/resolve-field-provenance
branch_strategy: Planning artifacts for this mission were generated on feat/resolve-field-provenance. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/resolve-field-provenance unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
- T004
- T005
agent: "codex"
history: []
agent_profile: node-norris
authoritative_surface: src/adapters/rfc1/resolve.ts
create_intent:
- src/adapters/rfc1/field-trace.ts
- tests/unit/field-trace.test.ts
execution_mode: code_change
model: gpt-6.2-astra
owned_files:
- src/adapters/rfc1/resolve.ts
- src/adapters/rfc1/state.ts
- src/adapters/rfc1/index.ts
- src/adapters/rfc1/field-trace.ts
- tests/unit/field-trace.test.ts
tags: []
shell_pid: "12799"
---

# WP01 — Trace effective field assignments

Read [spec](../spec.md), [plan](../plan.md), [data model](../data-model.md), [CLI contract](../contracts/explain.md) and [quickstart](../quickstart.md). Use only the owned files listed above.

## Subtasks and acceptance

- [ ] T001 Repeat the Commander and Standard Merge probes in research.md; add red-first resolver tests with an independently scripted counted loader. The root extending left and right, both extending base, must load [left,base,right,base] once per occurrence, in both plain and traced runs. At the existing depth limit check a legal chain and one extra level, identical loader calls and depth diagnostic in both modes, and no winner on failure.
- [ ] T002 Implement request-local, non-eager adapter delegation and an optional resolver capture alongside the actual merges. No second walk, global mutable state, adapter I/O, core imports of adapters or fabricated winners. Verify simultaneous independent requests and that construction leaves the thresholds getter unevaluated.
- [ ] T003 Implement branch-local summaries with own-path presence, prefix blockers and stable occurrence routes. Pin four branch-export cases and the restored root history from the spec. Include equal values, ordered mixins, nested extends, null, atomic lists and type changes.
- [ ] T004 Track candidate-state origins until the selected root profile has merged. Project only the chosen state’s relevant applied delta and its true source. Test two references supplying sibling keys, profile-induced state selection, a profile-authored state origin, sticky ancestor replacement and ignored nested state changes.
- [ ] T005 Run pnpm exec vitest run tests/unit/field-trace.test.ts and pnpm typecheck:tests. Plant an extra reference load and a swapped state author separately; capture expected red assertions, remove plants and rerun green. Record the exact ordered loader and origin evidence.

## Review and hand-back

Use Node 22 and pnpm 10.27.0. Prefix each heavy suite/build with the shared heavy wrapper exactly once, serially. Give the orchestrator changed paths, base SHA, red-first failure, plant failure, removed-plant confirmation and green commands. Stop for scope exceptions or git/GitHub operations. The independent reviewer reruns the actual gates and hands back findings or approval. Only the orchestrator may commit, integrate, push or open a PR within operator authorization.

## Activity Log

The orchestrator appends dated main-checkout records of the implementer hand-back and reviewer disposition, listing files, gate counts, red-first and plant proofs, and decisions.
- 2026-11-30T15:22:56Z – codex – shell_pid=8561 – Assigned agent via action command

# M23 WP01 implementer hand-back

Ready for independent review at base d4be338be56cfc0aa37663fa4eecf4a814693c59 in lane-a. Loaded the node-norris profile, mission/work package instructions and AGENTS.md. No git mutations or GitHub operations.

Owned changes: src/adapters/rfc1/resolve.ts, src/adapters/rfc1/state.ts, src/adapters/rfc1/index.ts, src/adapters/rfc1/field-trace.ts and tests/unit/field-trace.test.ts.

- Repeated the research probes using Node 22, --import tsx --input-type=module, Commander Command.getOptionValueSource and actual merge with RFC1_MERGE_STRATEGY. Results in order: default/cli, {x:{v:55,other:true}}, {x:[]}, {x:{v:20}}.
- Before production edits, sourced the shared environment and ran heavy pnpm exec vitest run tests/unit/field-trace.test.ts. All ten initial examples failed because createFieldTraceAdapter was absent (m23-trace-red.log). Corrected the test soul's mandatory materialized fields after the resolver exercised schema validation.
- The detailed adapter uses request-local delegation. Child records are transferred when the existing resolver imports a completed child. Candidate state origins are tracked per name and projected only at the filtered state application.
- Both plain and traced diamond loaders observed left,base,right,base. Equal values 55/55 carried respective routes extends[0]/extends[0] and extends[1]/extends[0]. Separate legal and one-too-deep chains retained calls, diagnostics and effective outcome. Four child shapes and root restoration verify 55; never-present; 55/removal; 55/20; and 55/removal/null. A profile selects night; state.states.night.extensions.example.value resolves to 10 from left, and its sibling third to 3 authored under root profile_overrides.chat.state.states.night. Ordered terminal mixins, concurrent requests, the lazy getter, ignored nested state and sticky state blockers have independent assertions.
- Scratch plant one: inserted if (ctx.trace) await loadRef(ref, doc.path) before the real load. heavy pnpm exec vitest run tests/unit/field-trace.test.ts -t diamond failed the call-count oracle (8 versus 4). Restored the scratch resolver.
- Scratch plant two: replaced the selected-state author's file with this.file. heavy pnpm exec vitest run tests/unit/field-trace.test.ts -t 'selected state leaf' failed on root versus left. Restored the scratch tracker. Both plants were isolated from the lane; m23-trace-plant-load.log and m23-trace-plant-author.log contain the independent failures.
- Final lane checks after removal: heavy pnpm exec vitest run tests/unit/field-trace.test.ts passed 13/13. heavy pnpm typecheck:tests passed. git diff --check passed. Logs m23-trace-final.log and m23-trace-ts.log. No core or package changes.
- 2026-11-30T15:27:37Z – codex – shell_pid=8561 – Ready for review
- 2026-11-30T15:27:39Z – codex – shell_pid=12799 – Started review via action command
- 2026-11-30T15:29:28Z – codex – shell_pid=12799 – Independent GPT review approved. Evidence in kitty-specs/resolve-field-provenance-01M8PFY5/reviews/WP01-review.md.
