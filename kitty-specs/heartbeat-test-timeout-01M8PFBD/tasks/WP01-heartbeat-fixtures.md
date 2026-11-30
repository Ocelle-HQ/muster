---
work_package_id: WP01
title: Isolate offline execution and scope the live timeout
dependencies: []
requirement_refs:
- FR-001
- FR-002
- FR-003
- FR-004
- NFR-001
- C-001
- C-002
tracker_refs: []
planning_base_branch: test/heartbeat-test-timeout
merge_target_branch: test/heartbeat-test-timeout
branch_strategy: Planning artifacts for this mission were generated on test/heartbeat-test-timeout. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into test/heartbeat-test-timeout unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
- T004
- T005
agent: "codex"
history: []
agent_profile: node-norris
authoritative_surface: tests/heartbeat/fixture-suite.test.ts
create_intent: []
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- tests/heartbeat/fixture-suite.test.ts
role: implementer
tags: []
shell_pid: "49473"
---
# WP01 — Isolate offline execution and scope the live timeout

## ⚡ Do This First: Load Agent Profile

Load node-norris with the active profile loader, read spec.md, plan.md and the tasks.md hand-back and ownership sections. Review routes independently to reviewer-renata / gpt-6.2-astra. The orchestrator materializes the lane using `spec-kitty agent action implement WP01 --agent codex --mission heartbeat-test-timeout-01M8PFBD`. Use only the assigned lane and the existing test file. Keep implementation and review instrumentations in independent scratch outside the checkout.

## T001 — Establish two distinct red controls

At baseline cfc7c8852c94dab608cb624a8b511043a2b887c9 examine the external heartbeat75-probe.aph37O logs. With endpoints unset the file had 58 passed, one skipped, zero synthetic fetch traces. With a fast synthetic canonical endpoint all 59 passed but the trace recorded 126 fetch entries. Alias-only caused the “should be skipped” assertion to fail, with nine fetch entries. The delayed dedicated case failed on the 5,000 ms timeout with three entries; the comparison budget passed in approximately 5.51 seconds with nine entries. Traces counted starts, not successful completions.

Reproduce the canonical and alias red offline controls on isolated copies. Record revision, exact commands and Vitest status, the factory count, chat invocation count and successful mock completion count separately. Use a strict in-process fake that rejects unexpected destinations and never calls the underlying network. Start sanitized child environments without inherited provider credentials. Prove an affected full-manifest test actually invokes the stub before remediation.

## T002 — Keep ordinary fixtures offline

Audit every runManifest call in T019, T022 and other describes. Route the ordinary full-manifest fixtures through a test-local scope with both MUSTER_ENDPOINT and MUSTER_BASE_URL removed during the awaited callback. Preserve the pre-test existence and exact value of each variable, restoring them in finally after resolution or rejection. Do not assign undefined to process.env. Declare worker-global environment-mutating describes explicitly sequential or establish enforced equivalent nonconcurrency, including the independently stubbed describe. Verify normal-return and thrown-error restoration against absent, present-empty and populated values for both names. Use focused assertions in the owned file if needed.

Leave the explicitly stubbed behavioral describe active and retain its detection of grader successes, errors and failures. Preserve sorting, double-run equality, skip reasons, static results and totals. The dedicated configured test stays outside the offline scope. Demonstrate zero makeClient constructions AND zero chat calls in the offline full-manifest tests, including under ambient synthetic endpoints. Keep production src, CLI and global settings frozen.

## T003 — Give only the live case its endpoint and budget

Use the existing resolveEndpointBaseUrl behavior at collection time for the live skip gate. Preserve the caller’s intended target including canonical precedence and empty-as-unset fallback. Apply 600,000 ms only to this dedicated case. Keep the default test budget for ordinary fixtures and intentionally stubbed cases. Retain assertions that hb-behavioral-001, -002 and -003 exist, are unskipped, have boolean verdicts and omit skipReason. Keep the live case capable of exercising its normal production path when explicitly configured outside the synthetic verification.

## T004 — Verify six configurations and the slow control

Run isolated processes with (canonical, alias) pairs: (absent, absent), (A, absent), (absent, B), (A, B), (empty, B), (empty, empty). A and B are distinguishable synthetic targets. Expect dedicated live targets respectively: skipped, A, B, A, B, skipped. Record actual target per successful mocked call, successful-response count and per-fixture results. For the offline-only cases require zero constructions and zero chat calls in every row. Separately check the intentionally mocked behavioral cases still use their mocks. Assure the child processes make no external calls.

Use two scratch copies of the same candidate case with only its per-test budget different. Use the identical real 600 ms delay per request in each arm with no fake timers. Keep fixture, endpoint, transport, payload and trial count identical. Default-deny fetch accepts only the expected synthetic destination and never delegates or opens a socket. The exploratory logs used different per-request delays and are insufficient for this causal proof. Require a timeout at 5,000 ms and completion under 600,000 ms including all expected successful responses. Report elapsed time, located timeout and completion counts. The negative scratch case must be green again after restoring the budget. Keep the artificial delay out of checked-in routine tests.

## T005 — Clean verification and review

With Node 22 and frozen pnpm dependencies rerun targeted fixture, all heartbeat tests, pnpm typecheck, pnpm typecheck:tests, pnpm build and pnpm test. Record counts and intentional skips for no-endpoint versus synthetic configured runs. Verify the only product diff is the named fixture test, no environment or credential files were written, and controls leave no residue. The reviewer independently repeats restoration and red/green controls. The orchestrator records hosted CI after the ordinary clean PR runs.

## Activity Log

Append dated evidence and exact owned changes at local hand-back. Keep raw synthetic-run logs in unique scratch paths. Implementers do not commit or use GitHub write actions.
- 2026-11-30T15:06:21Z – codex – shell_pid=36879 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Six environment cases proved offline zero calls and correct live targets; both keys restore after success and exceptions. Matched 600 ms transport red at default and passed explicit budget. Source/test tsc and build passed; full 2113 passed, 3 skipped. Canonical RG-005 evidence citation allowance.
- 2026-11-30T15:11:42Z – codex – shell_pid=36879 – Six environment cases proved offline zero calls and correct live targets; both keys restore after success and exceptions. Matched 600 ms transport red at default and passed explicit budget. Source/test tsc and build passed; full 2113 passed, 3 skipped. Canonical RG-005 evidence citation allowance.
- 2026-11-30T15:11:44Z – codex – shell_pid=49473 – Started review via action command
- 2026-11-30T15:14:09Z – user – shell_pid=49473 – Independent review approved ff23501: six-row matrix, alias fallback replay, exact restoration after success and throw, and matched 600 ms controls timing out at default and completing under dedicated budget.
