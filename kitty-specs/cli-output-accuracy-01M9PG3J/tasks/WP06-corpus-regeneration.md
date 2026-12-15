---
work_package_id: WP06
title: legacy corpus regeneration + matrix revision (IC-06)
dependencies:
- WP04
- WP05
requirement_refs:
- BD-003
- C-005
planning_base_branch: feat/cli-output-accuracy
merge_target_branch: feat/cli-output-accuracy
branch_strategy: Planning artifacts for this mission were generated on feat/cli-output-accuracy. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/cli-output-accuracy unless the human explicitly redirects the landing branch.
subtasks:
- T025
- T026
- T027
- T028
- T029
phase: Phase 1 - Implementation
history: []
agent_profile: node-norris
authoritative_surface: tests/report/fixtures/legacy-expected.json
create_intent: []
execution_mode: code_change
model: task:high
owned_files:
- tests/report/fixtures/legacy-expected.json
- tests/report/legacy-matrix.json
- tests/report/capture-legacy.ts
- tests/report/legacy-harness.ts
tags: []
tracker_refs:
- '#210'
---

# Work Package WP06 — legacy corpus regeneration (IC-06)

## Goal

Regenerate the pinned corpus rows under the new attribution (+ held-control rows) and bump both
revision fields — applied on top of M40 #217's wording per the landing-time rule. LAST WP.

## Read first

- `kitty-specs/cli-output-accuracy-01M9PG3J/plan.md` — IC-06 (landing-time rule, exact rows,
  footprint), Phase 0 probe P1 (the pre-step verdict decides the path).
- `kitty-specs/cli-output-accuracy-01M9PG3J/research.md` — corpus facts, M40 collision.

## Hard rules

- Edit **only** `owned_files`. Corpus files have a single owner: this WP.
- Landing-time rule (BD-001 interaction), decided at implement time:
  - **#217 merged to `dev`**: regenerate via `capture-legacy.ts` from a checkout containing
    #217, applying only its **corpus + src hunks** (the PR also carries an unrelated
    `kitty-specs/changelog-accuracy-01M9E0PQ/**` tree). Never regenerate from a checkout
    without #217 — it silently reverts M40's wording (C-005).
  - **#217 unmerged**: hand-edit **only this mission's rows** (`:135-142` memory-utilization
    human/json attribution, `:347/:357` skills-alias/skills-both held-control) + the paired
    revision bump. #217's rows stay as the tree has them — embedding its wording would redden
    the parity gate (the branch's CLI cannot reproduce it); taking its src is out of scope
    (C-005). Reconciliation happens when #217 lands (documented post-merge follow-up).
- Bump **both** revision fields to the same new value: `legacy-expected.json:2 productRevision`
  + `legacy-matrix.json:2 revision` (the gate `legacy-compatibility.test.ts:18` compares them).
  From `37782d5c3391c9e99329546757e7bc242646ee56`.
- #217's full footprint: six stderr lines `:308/:313` (crosslayer-alias), `:348/:353`
  (skills-alias), `:368/:373` (heartbeat-alias), src `index.ts:1338`, plus
  `tests/cassette/heartbeat.test.ts:187` (pins the same warning string — travels with any
  partial application), CHANGELOG, two docs copies.
- BD-003 binds the corpus content: attribution rows per BD-002 + held-control rows, on top of #217's wording (C-005).
- No commits, pushes, merges, or GitHub writes.

## Subtasks

- [ ] T025 Decide the path per the landing-time rule (check `git log origin/dev` for #217's
      merge); record the decision + basis in the lane report; capture the expected parity
      failure (stale rows) as the red-first plant (R2-02/R5-F4). If the P1 pre-step stop
      condition fired (capture-legacy cannot produce a #217 checkout), the hand-edit path is
      binding regardless.
- [ ] T026 Apply the rows per the chosen path (regenerate or hand-edit `:135-142` +
      `:347/:357` under the new attribution / held-control wording from WP04/WP05). The
      regeneration scratch checkout follows the P1 probe recipe recorded in `research.md` §
      Phase 0 probes; copy resulting rows back into owned_files (R2-16).
- [ ] T027 Bump both revision fields to the same new value.
- [ ] T028 Verify: `pnpm vitest tests/report/legacy-compatibility.test.ts` green (parity
      `:18/:31/:33-41`, 76 cases); full `pnpm test` green.
- [ ] T029 Record the final corpus diff (rows + revision fields) for the PR body; confirm the
      heartbeat pin `:187` state is consistent with the chosen path.

## Done when

T025–T029 complete in the lane; the parity gate green; `owned_files` only; report to the
orchestrator.