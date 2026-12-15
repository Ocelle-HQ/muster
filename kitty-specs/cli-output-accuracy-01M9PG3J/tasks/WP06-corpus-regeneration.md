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
base_branch: kitty/mission-cli-output-accuracy-01M9PG3J
base_commit: 19d7e497b8b66422e0420de75215ae528645086d
created_at: '2026-12-15T04:34:13.426346+00:00'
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

## Activity Log

### 2026-12-15 — WP06 implementation (lane-d, agent M42ImplWP06)

**T025 path decision — hand-edit path binding (#217 unmerged).** Basis: `origin/dev` tip = `cbdfb18` (merge of #218); no #217 merge commit in `git log origin/dev`; `origin/fix/208-deprecation-window` (`5ebcd24`) exists unmerged; the tree still carries the pre-#217 deprecation wording in `src/cli/index.ts:1337-1341`, corpus stderr rows `:308/:313/:348/:353/:368/:373`, and the heartbeat pin `tests/cassette/heartbeat.test.ts:187`. P1 stop condition did not fire (probe P1 PASS), but the landing-time rule keys off #217's dev-merge state → #217's rows stay as the tree has them. Confirmed empirically: the divergence scan churned exactly this mission's 4 rows; zero #217 rows churned (their stderr bytes unchanged in the re-pin diff).

**Files changed (owned_files only; no new out-of-map edits):**
- `tests/report/fixtures/legacy-expected.json`: re-pinned 4 rows byte-exactly from a fresh `captureLegacy` run of the current tree — `memory-utilization.human` + `memory-utilization.json` (WP04 attribution: all-refuse-guard reason → `no reachable endpoint: every run of every probe errored with a connection-class failure — the model was never reached`; human detail line + report-JSON `reason` field) and `skills-alias.human` + `skills-both.human` (WP05 `(1 control held)` clause in the skills human summary); `productRevision` bumped `37782d5c3391c9e99329546757e7bc242646ee56` → `cli-output-accuracy-01M9PG3J`.
- `tests/report/legacy-matrix.json`: `revision` bumped to the same value (gate `legacy-compatibility.test.ts:18` compares the pair).
- Out-of-map: the `docs/rubric/recorded-gaps.md` RG-007/RG-010 anchor re-mapping (recorded allowance, WP05 work) was already committed in the lane before WP06; verified every re-mapped anchor resolves against current `src` (`index.ts:989-998`, `:1881-1885`, `:2441`, `:2581`, `:2069`).

**Gates (post-change):** `pnpm typecheck` green. `pnpm test`: 186 files — 3283 passed | 0 failed | 4 skipped (3287). Focused parity `pnpm vitest run tests/report/legacy-compatibility.test.ts`: 1 passed (76 cases × human/json + md/json report modes; revision gate green). Log: `/tmp/ocelle-implement/m42-wp06-gate.log`.

**Red-first / baseline evidence** (`/tmp/ocelle-implement/m42-wp06-baseline-red.log`): pre-re-pin parity run exit 1, 1 failed — `AssertionError: memory-utilization.human stdout bytes` at `legacy-compatibility.test.ts:33`: the single tolerated R2-01 parity failure. A full divergence scan (`/tmp/ocelle-implement/m42-wp06-diff.mts`, all 76 cases) enumerated exactly those 4 rows and nothing else, confirming the baseline red was the only red before proceeding.

**Regression coverage** (rule 6; drills in-lane, src restored clean before the gate run — `git diff --stat -- src/` empty):
- memory-utilization rows — original guarantee: BD-002/FR-004 connection-class attribution (WP04). Planted regression: `controls.ts:95` condition → `false` (all all-zero cases fall back to all-refuse wording). Focused command: `pnpm vitest run tests/report/legacy-compatibility.test.ts`. Expected failure reproduced: `memory-utilization.human stdout bytes`. Restore → green.
- skills rows — original guarantee: WP05 held-control clause present at held>0, omitted at zero (R2-10). Planted regression: `index.ts:2459` `held > 0` → `false` (clause omitted). Same focused command. Expected failure reproduced: `skills-alias.human stdout bytes`. Restore → green.

**T029:** final corpus diff = 4 stdout rows + `productRevision`/`revision` (diff inspected in full). Heartbeat pin `:187` consistent with the hand-edit path: it pins the pre-#217 warning string the current src emits; untouched.

**Interpretations:** the new revision value `cli-output-accuracy-01M9PG3J` — repo convention is the SHA of the last change whose output is pinned (`37782d5c` = #109), but the WP06 landing commit does not exist at authoring time; the mission handle is a deterministic, non-fabricated marker and the gate only requires equality of the two fields. The orchestrator may swap in the landing SHA if preferred. Re-pin performed 0 execution-root token replacements (churned rows contain no checkout paths) → no tokenization risk. Key confinement verified on the full diff (no `/home/` paths, emails, or key material).