---
work_package_id: WP02
title: Classify tool replies and transport failures
dependencies: []
requirement_refs:
- FR-002
- FR-003
- C-001
- NFR-001
tracker_refs: []
planning_base_branch: feat/competing-skill-routing
merge_target_branch: feat/competing-skill-routing
branch_strategy: Planning artifacts for this mission were generated on feat/competing-skill-routing. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/competing-skill-routing unless the human explicitly redirects the landing branch.
subtasks:
- T004
- T005
- T006
agent: "codex"
history: []
agent_profile: node-norris
authoritative_surface: src/core/behavioral/client.ts
create_intent:
- src/adapters/skills/compare-outcome.ts
- tests/unit/skills-compare-outcome.test.ts
execution_mode: code_change
model: gpt-6.2-astra
owned_files:
- src/core/behavioral/client.ts
- src/adapters/skills/compare-outcome.ts
- tests/unit/skills-compare-outcome.test.ts
role: implementer
tags: []
shell_pid: "10938"
---
# WP02 · Classify tool replies and transport failures

Load .claude/agents/node-norris.md and read spec.md, plan.md, research.md, data-model.md, quickstart.md and tasks.md before editing. Implement only in the orchestrator-materialized lane. Read the shared-file table, hand-back points and orchestration rules. Scope new files to create_intent and edits to owned_files. Use session scratch with m21-wp02 prefix for planted failures and logs.

## T004 · Reproduce transport-stage loss

Run the research probe through makeClientWithTools. Show current successful-header stream rejection and fully read invalid JSON coalesce. Include non-2xx with sentinel provider body and timeout/transport rejection. Pin comparison failure kinds before implementation; exercise legacy behavior separately.

## T005 · Expose additive typed transport failures

Keep fetch confined to core, existing request and auth construction, timeout and redirect behavior. Provide an additive comparison path that distinguishes dispatch/status/read failures from JSON decoding after a complete read. Keep legacy behavior and single-target parser. Publish safe tags only to the comparison path. Test one logical dispatch per call.

## T006 · Classify selection data

Implement the exact tagged outcome union in data-model.md and FR-003. Gate envelope/completion/refusal/legacy fields before counting calls. Test invalid/null result structures, blank replies, valid abstention and exact known/unknown names, multiple calls with identifiable names, malformed single calls, null/length/contradictory finishes and valid absent finish_reason. Plant ambiguous multi-call plus truncation and prove malformed. Re-run existing skills trigger and core invariant checks.

## Acceptance and hand-back

Report the red-first diagnostic, plant, restored green outcome, commands, affected files, and any deviations. Reviewer-renata independently replays the negative and positive proofs. Agents perform no Git/GitHub writes or state transitions. Orchestrator owns check, commit, review transition and integration.

## Activity Log

The orchestrator appends the implementer’s files, red-first proof, restored gate counts and decisions in this main-checkout log before independent review.
- 2026-11-30T15:23:24Z – codex – shell_pid=9306 – Assigned agent via action command

WP02 implements T004–T006. Owned files are src/core/behavioral/client.ts, src/adapters/skills/compare-outcome.ts and tests/unit/skills-compare-outcome.test.ts.

The first run of `heavy pnpm exec vitest run tests/unit/skills-compare-outcome.test.ts` reproduced legacy behavior through makeClientWithTools and a scripted fetch. A broken Response body and a fully read invalid JSON body both produced “not valid JSON”. HTTP 503 included a sentinel excerpt and a rejected timeout included its reason. That test passed. The typed path failed with “client.chatWithToolsResult is not a function” (one passed, one failed). Adding the classification assertions before implementation gave a missing compare-outcome module diagnostic.

The additive factory method shares request construction with the legacy method. It returns only endpoint_error or invalid_json for failures, and payload on success. The comparison adapter classifies that result with classifyCompareOutcome(result, offeredNames). The existing ToolChatClient interface and legacy single-target parser remain compatible. Tests check five fetch calls for five typed attempts, including successful recovery after failures.

After implementation, `heavy pnpm exec vitest run tests/unit/{skills-compare-outcome,skills-trigger,invariants}.test.ts` passed all 116 tests across three files. `heavy pnpm typecheck:tests` exited 0. In a scratch copy, changed the finish_reason guard to apply only when calls.length < 2. The focused suite then failed three of 31 tests, reporting multiple_calls for length, null and stop on multi-call replies. Re-ran the original three-file command in the lane after the plant and all 116 passed. No Git, GitHub or status writes.

The generated prompt’s terminology-canon and code-review-checklist charter selectors were both queried and returned “No charter section found”. The repository AGENTS.md and mission requirements governed the implementation.
- 2026-11-30T15:26:04Z – codex – shell_pid=9306 – Ready for review
- 2026-11-30T15:26:06Z – codex – shell_pid=10938 – Started review via action command
- 2026-11-30T15:28:30Z – codex – shell_pid=10938 – Independent GPT review approved. Evidence in kitty-specs/competing-skill-routing-01M8PFY5/reviews/WP02-review.md.
