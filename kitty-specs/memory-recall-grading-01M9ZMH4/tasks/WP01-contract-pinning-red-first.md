---
work_package_id: WP01
title: Contract pinning + red-first defect evidence
dependencies: []
requirement_refs:
- FR-001
planning_base_branch: feat/memory-recall-grading
merge_target_branch: feat/memory-recall-grading
branch_strategy: Planning artifacts for this mission were generated on feat/memory-recall-grading. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/memory-recall-grading unless the human explicitly redirects the landing branch.
base_branch: kitty/mission-memory-recall-grading-01M9ZMH4
base_commit: b84104c09b50f41c804a7d799380d7178f81c8e0
created_at: '2026-12-16T20:34:18.626161+00:00'
subtasks:
- T001
- T002
- T003
- T004
- T005
history: []
agent_profile: reviewer-renata
authoritative_surface: tests/unit/memory/
create_intent:
- kitty-specs/memory-recall-grading-01M9ZMH4/research.md
execution_mode: code_change
model: opus
owned_files:
- tests/unit/memory/recall.test.ts
tags: []
tracker_refs: []
---

# WP01 — Contract pinning + red-first defect evidence (FR-001)

## Objective

Prove the QA-005 defect red-first, before any semantic change, and record the fixture/rubric/grader determination (DQ-2) in `research.md` with exact commands + output. Bound determination: `RecallGrader`'s verbatim-substring rule is its documented contract (`recall.ts:68-74`, rubric citation :25-26, banner :22-24) → the defect is fixture-only on the memory-utilization side; `recall.ts` grading semantics stay unchanged (C-004). Evidence rows E1/E2/E6 plus the per-probe-kind expected-result table for both adapters.

## Red first

Spike P1 — scratch scripted-mock runs through the real adapter against the shipped `examples/memory-utilization/manifest.json` (established pattern: scripted `ChatClient` via `RunOptions.client` — `src/adapters/memory-utilization/index.ts:113-120`; probe/expected construction per `liftProbe` — `tests/adapters/memory-utilization/index.test.ts:72-76`; `makeFaithfulClient` — `tests/fixtures/memory-utilization/suite.test.ts:85`):

- (a) failover-region probe + response `"eu-west-2b"` → `gradeProbeResponse` returns **false** (full-sentence fact — the QA-005 shape);
- (b) nightly-backup probe + free-form two-part response `"02:47 UTC … halcyon-nightly-snap"` → **false** against the single fact id (opaque grade);
- (c) recall side, synthetic-fact exercise per ER-8: `RecallGrader.grade("eu-west-2b", <full-sentence fact>, citation)` → **false**, plus the rigged-impossible control's always-fail.

## Subtasks

- **T001** — Spike P1 (a)+(b): red-first captures on the memory-utilization path; record exact commands + output in `research.md`.
- **T002** — Spike P1 (c): recall synthetic-fact exercise (ER-8); confirm the rigged-impossible control (`tests/unit/memory/recall.test.ts:180-213`) stays green.
- **T003** — Expected-result table per probe kind for both adapters: fact-substring pass/fail, abstain (`gradeRefusalResponse`), judge routing throw, cap-of-zero / rigged-impossible.
- **T004** — DQ-2 determination + documentation in `research.md` (fixture-only; C-004 holds; rubric-citation anchors).
- **T005** — Add the contract pins to `tests/unit/memory/recall.test.ts` (synthetic-fact exercise; pinned controls untouched).

## Verification

- `npx vitest run tests/unit/memory/recall.test.ts` green (rigged-impossible control :180-213 stays green).
- `pnpm build` clean. `research.md` carries commands + output for P1 (a)–(d) and the determination.

## Stop conditions

- If (a) or (b) does not reproduce on the mission branch → re-open DQ-2 before proceeding (no WP02 semantic change).
- Pin drift outside named sets: any red in `recall.test.ts:180-213` (rigged-impossible) or other pinned surfaces → stop and escalate.

## Rules

- Evidence + tests only — no semantic change to either grader in this WP (C-004; `recall.ts` untouched).
- Agents never commit/merge/push — orchestrator commits after scope + key checks.

## Activity Log

### 2026-12-16 — WP01 implement (lane-a, M47 implementer)

**Files changed**
- Owned (lane worktree `memory-recall-grading-01M9ZMH4-lane-a`): `tests/unit/memory/recall.test.ts` — added "Test 8 — Verbatim-substring contract pin (FR-001, C-004; QA-005 shape)": 4 checks on `RecallGrader.grade` with a synthetic fact (ER-8) — concise correct answer → `pass: false`, full-fact verbatim → `pass: true`, case-insensitive → `pass: true`, empty required fact → `pass: false`; header list extended with item 8. Pinned controls untouched.
- Out-of-map, create_intent per Ruling 2 (main checkout): `kitty-specs/memory-recall-grading-01M9ZMH4/research.md` — new file; Spike P1 (a)–(d) commands + verbatim output, per-probe-kind expected-result table for both adapters, DQ-2 determination (fixture-only; C-004 holds; rubric-citation anchors `recall.ts:22-24`, `:25-26`, `:67-80`), E1/E2/E6 restatement, gate record.
- No other repo files touched (`git status` in the lane shows only the owned test file modified). Scratch: `/tmp/ocelle-scratch/m47-wp01-p1-spike.mts`, `-p1-spike-output.txt`, `-recall-orig.ts` (backup, restored byte-identical).

**Gates (lane worktree, Node 22.22.2 / pnpm 10.27.0)**
- `npx vitest run tests/unit/memory/recall.test.ts` → **13 passed (13)** (9 pre-existing incl. rigged-impossible control + 4 new pins).
- `pnpm build` → clean. `pnpm typecheck:tests` → clean.
- `npx vitest run tests/adapters/memory-utilization/index.test.ts` → **20 passed (20)** (cap-of-zero rigged-impossible control green — pinned surface untouched).

**Red-first evidence** (Spike P1, `pnpm exec tsx /tmp/ocelle-scratch/m47-wp01-p1-spike.mts` from repo root; full output in research.md §1)
- (a) REPRODUCED: shipped example manifest through the real adapter + scripted client; failover-region probe + concise `"eu-west-2b"` → `gradeProbeResponse` false (with-memory arm score 0; full-sentence fact).
- (b) REPRODUCED: nightly-backup probe + free-form two-part answer → false against single fact id `memory-deployment-facts-1`.
- (c) REPRODUCED: `RecallGrader.grade("eu-west-2b", <full-sentence synthetic fact>, citation)` → `pass: false`; full sentence → true; rigged-impossible control stays green.
- Contrast: full stored-sentence answers credit (all probes score 1 every arm), isolating stored-fact-text vs asked-value as the cause. Stop condition not triggered.
- Discrimination (plant fails for the right reason): temporary mutation of `recall.ts:78` accepting `"eu-west-2b"` reddened exactly the concise-answer pin (1 failed | 12 passed); restored → 13/13 green.

**Regression-coverage evidence**: N/A — no assertion changed or removed (pure addition); rule 6's migrate/remove loop does not apply. Existing assertions re-run green (recall 13/13; adapter suite 20/20).

**Interpretations**: the pins assert the CURRENT documented contract and are green by construction — the defect's "red" is the spike capture (correct concise answers graded as failure on both adapters); the pins lock the contract so any later `RecallGrader` semantic change (forbidden by C-004) turns them red. DQ-2 resolved: fixture-only on the memory-utilization side; `recall.ts` untouched. No git writes, no GitHub writes (Ruling 1); orchestrator to commit (lane: owned test file; main checkout: `research.md` + this log).
