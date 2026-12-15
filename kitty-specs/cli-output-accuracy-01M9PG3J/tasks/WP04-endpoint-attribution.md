---
work_package_id: WP04
title: endpoint attribution — typed connection-class error + guard reason (IC-04)
dependencies:
- WP01
requirement_refs:
- FR-004
- SC-004
- NFR-003
- C-001
- C-002
- BD-002
- BD-003
- BD-004
planning_base_branch: feat/cli-output-accuracy
merge_target_branch: feat/cli-output-accuracy
branch_strategy: Planning artifacts for this mission were generated on feat/cli-output-accuracy. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/cli-output-accuracy unless the human explicitly redirects the landing branch.
subtasks:
- T014
- T015
- T016
- T017
- T018
- T019
phase: Phase 1 - Implementation
history: []
agent_profile: node-norris
authoritative_surface: src/adapters/memory-utilization/controls.ts
create_intent:
- tests/memory-utilization/endpoint-attribution.test.ts
execution_mode: code_change
model: task:high
owned_files:
- src/core/behavioral/client.ts
- src/adapters/memory-utilization/index.ts
- src/adapters/memory-utilization/controls.ts
- src/cli/index.ts
- docs/rubric/memory-utilization-taxonomy.md
- tests/memory-utilization/endpoint-attribution.test.ts
tags: []
tracker_refs:
- '#210'
---

# Work Package WP04 — endpoint attribution (IC-04)

## Goal

When every run of every probe in a case errors with a connection-class failure, the failure
carries an explicit "no reachable endpoint" reason instead of baseline-invalid / all-refuse
wording. Exit 1 and `measurement.verdict` unchanged. BD-004: connection-class only; HTTP-status
keeps current wording.

## Read first

- `kitty-specs/cli-output-accuracy-01M9PG3J/plan.md` — IC-04 (typed error, seams, exact strings,
  quantifier, pin groups), BD-002/BD-003/BD-004, N1/N2.
- `kitty-specs/cli-output-accuracy-01M9PG3J/research.md` — d4 reproduction, N1/N2 evidence.

## Hard rules

- Edit **only** `owned_files`. In `src/cli/index.ts` touch ONLY the comment block `:1342-1352`
  and detail lines `:1427-1446` — the doCtsRun region (`:638-643`) belongs to WP01 and the
  formatter regions to WP05. Rebase adjacency: #217's src line `:1338` hunk context reaches
  `:1341` — a trivial conflict at the `:1338/:1342` boundary is expected, both sides keep.
- Typed error: `Error` subclass whose `.message` is exactly
  `chat request to ${host} failed: ${reason}` (`client.ts:288-291`); connection = unreachable /
  fetch-throw `:288-291`; HTTP-status `:294-305` keeps current wording; precedent
  `RequestBudgetExceededError` rethrown through the same catch (`memory-utilization/index.ts:205`).
  Classification is `instanceof` at the flattening seam, before the generic catch. Message
  invariance matters across 14 `behavioral/client` consumers (single mock pin
  `tests/unit/cli.test.ts:486`).
- Capture the error class at `mu/index.ts:204-207` **before** generic flattening (the class is
  lost at `:204-207`; `RunResult.errorMessage?` `:139-142` is a string; FR-009 counting
  `:217-220` unchanged).
- Guard: `controls.ts:68-82` `evaluateAllRefuseGuard` — guard input additive/optional,
  `AllRefuseGuardResult`'s field set unchanged so JSON `:1247` stays stable; single-arg callers
  `mu/index.ts:551` + `tests/adapters/memory-utilization/controls.test.ts:66-80` survive (the latter asserts `fired` only).
- Exact strings (bound): human detail keeps the `all-refuse-guard: ` prefix (pin
  `tests/memory-utilization/cli.test.ts:559-575` `toContain`), reason =
  `no reachable endpoint: every run of every probe errored with a connection-class failure — the
  model was never reached`; the JSON `:1247` reason field is the same string; genuine-refusal
  wording byte-unchanged (reword applies only when the connection-class quantifier holds).
- Quantifier: **every run of every probe in the case** errored with a connection-class failure.
  Exit-2 convention (N1) explicitly declined (BD-002 keeps exit 1). `CutLiftCase status:"errored"`
  excluded (exits 2).
- Rubric: attribution wording only, **no version bump** (N2; rationale recorded in the report for
  the PR).
- The five pin groups survive: `tests/memory-utilization/cli.test.ts:447-456,464-531,559-575`;
  `tests/adapters/memory-utilization/index.test.ts:348-363,371-397`;
  `tests/cassette/memory-fixtures.test.ts:53-54` — read, never edit.
- No cassette-format change (C-003); sop/crosslayer missing-endpoint conventions untouched (C-004) — R2-04 strict carry.
- No commits, pushes, merges, or GitHub writes.

## Subtasks

- [ ] T014 Red-first: new `tests/memory-utilization/endpoint-attribution.test.ts` — env-scrubbed
      run against an unreachable endpoint: failure carries the bound reason (human + JSON);
      HTTP-status failures keep current wording; genuine refusal unchanged. Capture the red run
      (current: baseline-invalid / all-refuse wording).
- [ ] T015 `src/core/behavioral/client.ts`: typed connection-class error per the hard rules.
- [ ] T016 `mu/index.ts:204-207` capture-before-flattening + guard input plumbing (additive,
      `AllRefuseGuardResult` unchanged); `controls.ts:68-82` reason reword per the bound string.
- [ ] T017 `src/cli/index.ts` comment block `:1342-1352` + detail lines `:1427-1446`; human
      detail keeps the `all-refuse-guard: ` prefix; JSON `:1247` reason identical.
- [ ] T018 `docs/rubric/memory-utilization-taxonomy.md`: attribution wording only, no bump;
      record the no-bump rationale for the PR body.
- [ ] T019 Full gate: `pnpm typecheck && pnpm test` green; the five pin groups green; record the
      d4-style before/after. Parity allowance (R2-01): `legacy-compatibility.test.ts` fails on
      exactly `legacy-expected.json:135-142` until WP06 refreshes them — tasks.md merge-order rule.

## Done when

T014–T019 complete in the lane; red-first evidence captured; `owned_files` only; report to the
orchestrator.