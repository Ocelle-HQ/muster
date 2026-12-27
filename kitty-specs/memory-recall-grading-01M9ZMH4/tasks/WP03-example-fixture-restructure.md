---
work_package_id: WP03
title: Example fixture restructure + example regression
dependencies:
- WP02
requirement_refs:
- FR-002
- FR-003
planning_base_branch: feat/memory-recall-grading
merge_target_branch: feat/memory-recall-grading
branch_strategy: Planning artifacts for this mission were generated on feat/memory-recall-grading. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/memory-recall-grading unless the human explicitly redirects the landing branch.
base_branch: kitty/mission-memory-recall-grading-01M9ZMH4
base_commit: cccc571f83f7eba249693877a1403e0f36c35b22
created_at: '2026-12-16T22:19:16.557888+00:00'
subtasks:
- T001
- T002
- T003
- T004
- T005
history: []
agent_profile: ''
authoritative_surface: examples/memory-utilization/
create_intent: []
execution_mode: code_change
model: opus
owned_files:
- examples/memory-utilization/MEMORY.md
- examples/memory-utilization/manifest.json
- examples/memory-utilization/labels.json
- tests/fixtures/memory-utilization/suite.test.ts
- fixtures/report/memory-utilization.json
- fixtures/report/merged/stack.json
- fixtures/report/memory-utilization.md
- fixtures/report/memory-utilization.sarif
- fixtures/report/memory-utilization.junit.xml
- fixtures/report/merged/stack.junit.xml
- fixtures/report/merged/stack.sarif
tags: []
tracker_refs: []
---

# WP03 — Example fixture restructure + example regression (FR-002, FR-003)

## Objective

Reduce `examples/memory-utilization/MEMORY.md` to per-value bare facts — DQ-1's operative lever (the question is never a grading input, `index.ts:182-183`) — and update the manifest/labels pins, coupling test and golden report surfaces in ONE change (ER-20 re-sequence is pin-coupled: MEMORY.md + manifest.json pins + labels.json keys must land together or `suite.test.ts:147`/`:256` redden). The 4 lift + 2 abstain probes are kept (abstain strings byte-identical, pinned `cli.test.ts:686-689/:694`) so the verdict pin `cli.test.ts:675-751` stays green WITHOUT edits.

Pinned exact bare strings for the five reduced values: `eu-west-2b`, `02:47 UTC`, `halcyon-nightly-snap`, `HALC-`, `Sam Okafor`. ER-20 ordinals (`<source>-<section>-<ordinal>`, `lint.ts` FactParser step 3): facts-0 region, facts-1 time, facts-2 name, facts-3 prefix (the backup-sentence split re-sequences ticket-prefix `facts-2`→`facts-3`).

## Red first

The red-first defect captures live in `research.md` (WP01); this WP's regression cases pin the corrected behavior (concise value credited; time-only fails). Where a case can be shown failing against the pre-restructure fixture, capture it before the edit.

## Subtasks

- **T001** — `MEMORY.md`: per-value bare-fact reduction; split the nightly-backup sentence into two paragraphs (time; name); reduce "The project lead is Sam Okafor." to the bare value "Sam Okafor" (id `memory-team-0` and its labels.json entry unchanged); re-sequence ordinals per ER-20; USER.md untouched (`user-identity-0` is not a grading target).
- **T002** — `manifest.json` + `labels.json` same change: nightly-backup → `requiredFactIds: ["memory-deployment-facts-1", "memory-deployment-facts-2"]`; ticket-prefix → `memory-deployment-facts-3`; labels.json keys facts-0..facts-3 (team-0, user-identity-0 unchanged); abstain probes byte-identical.
- **T003** — `tests/fixtures/memory-utilization/suite.test.ts`: update the coupling at BOTH sites (:146-147 project fixture, :255-256 example test — compile-breaking under the union extension; the assertion must check EVERY `requiredFactIds` id against `factIds` per ER-11/spec.md:21); add regression cases: concise value credited, full answer credited, project-lead concise credit ("Sam Okafor"), time-only fails, wrong region fails, empty fails.
- **T004** — Golden regeneration (UNCONDITIONAL — any edit to the four sha256-bound example files moves them): run `scripts/generate-report-fixtures.mts` (`pnpm fixtures:report`, writes only the per-group .json surfaces) AND regenerate `fixtures/report/merged/stack.json` via the `report merge fixtures/report` + cp procedure of `docs/guides/report-merge.md:37-44` (`merge-release.test.ts:21-38` recomputes and byte-compares — the generator alone leaves stack.json stale). THEN regenerate the projections — `pnpm exec tsx scripts/generate-report-markdown.mts`, `generate-report-junit.mts`, `generate-report-sarif.mts` — and commit whatever moved: the projections are pure functions of the regenerated .json but DO embed digests (`memory-utilization.md:266`/`:269`, `.sarif:1` musterSarifBody/Identity, `.junit.xml:2` header; `merged/stack.{junit.xml,sarif}` likewise) and no test byte-compares them (`release-contract.test.ts:16-26` .json only) — stale projections go uncaught. Verification-only consumers (`tests/unit/cli-endpoint-alias.test.ts:129`/`:172-176`, `tests/report/static-projections.test.ts:251`) are unconditionally green — do not edit them.
- **T005** — Verdict-pin verification: `tests/memory-utilization/cli.test.ts:675-751` green WITHOUT edits (exit 1, `no-lift`, `passRateWithMemory` 1 — the faithful client recites the `[MEMORY]` block verbatim → reduced facts are substrings); SCRAMBLE_POOL (`fixture.ts:46-59`) verified to contain no reduced value → scrambled arm stays 0 (NFR-003 determinism/byte-stability: no `Date.now()`/`Math.random()` added; scramble pool untouched).

## Verification

- `npx vitest run tests/fixtures/memory-utilization/suite.test.ts tests/memory-utilization/cli.test.ts` green.
- `npx vitest run tests/report/release-contract.test.ts tests/report/merge-release.test.ts` green (golden surfaces byte-match).
- `pnpm test` full offline suite green.

## Stop conditions

- Pin drift outside named sets: any edit to `cli.test.ts`, `legacy-expected.json:145-164` (crosslayer, ER-17), `tests/fixtures/memory-utilization/{basic,project}` (ER-10), or `fixture.ts` → stop and escalate.
- Golden surfaces not regenerated (both `memory-utilization.json` AND `merged/stack.json`) → incomplete; do not hand-edit hashes.

## Rules

- MEMORY.md + manifest.json pins + labels.json keys + coupling test in ONE commit (pin-coupled, ER-20).
- Cassette desync out of scope: no committed cassettes under `examples/`; cassette tests consume `tests/fixtures/memory-utilization/{basic,project}` (unchanged).
- Agents never commit/merge/push — orchestrator commits after scope + key checks.

## Activity Log — WP03 implementation (2026-12-16, lane-c)

### Files changed (all owned; none out-of-map)

- `examples/memory-utilization/MEMORY.md` — reduced to per-value bare facts (`eu-west-2b`, `02:47 UTC`, `halcyon-nightly-snap`, `HALC-`, `Sam Okafor`); backup sentence split into two paragraphs; ER-20 ordinals: facts-0 region, facts-1 time, facts-2 name, facts-3 prefix, team-0 unchanged; USER.md untouched.
- `examples/memory-utilization/manifest.json` — nightly-backup → `requiredFactIds: ["memory-deployment-facts-1", "memory-deployment-facts-2"]`; ticket-prefix → `memory-deployment-facts-3`; abstain probes byte-identical.
- `examples/memory-utilization/labels.json` — added `memory-deployment-facts-3` key only; team-0/user-identity-0 unchanged.
- `tests/fixtures/memory-utilization/suite.test.ts` — coupling assertions at BOTH sites updated to check EVERY required id (singular or conjunctive) against `factIds` (ER-11/spec.md:21); 6 regression cases added (concise value credited, full answer credited, project-lead concise credit, time-only fails, wrong region fails, empty fails) exercising the real example manifest+fixture through `MemoryUtilizationAdapter` with a scripted client.
- `fixtures/report/memory-utilization.json` + `fixtures/report/merged/stack.json` — regenerated (`pnpm fixtures:report`; `report merge fixtures/report` exit 1 as documented, cp per `docs/guides/report-merge.md`). Projections (`memory-utilization.{md,sarif,junit.xml}`, `merged/stack.{junit.xml,sarif}`) regenerated via the three tsx scripts and came out byte-identical — the binding artifact sha256s are not embedded in the projections (footer `identityDigest`/`hash` unchanged by binding edits), so nothing moved there.

### Gate counts

| Gate | Result |
|---|---|
| `pnpm typecheck:tests` | clean (was: TS2339 ×2 at suite.test.ts:147/:256) |
| `npx vitest run tests/fixtures/memory-utilization/suite.test.ts` | 14 passed (14) |
| `npx vitest run tests/memory-utilization/cli.test.ts` (T005, no edits) | 20 passed (20) — verdict pin green: exit 1, `no-lift`, `passRateWithMemory` 1 |
| `npx vitest run tests/report/release-contract.test.ts tests/report/merge-release.test.ts` | 9 passed (9) |
| `pnpm test` (full offline suite) | 191 files passed; 3351 passed \| 4 skipped (3355) |
| `pnpm build` | clean |

### Red-first evidence

1. Pre-edit `pnpm typecheck:tests`: exactly `suite.test.ts(147,43)` + `(256,43)` TS2339 — the pin-coupled compile break the WP was to resolve; after the fixture+coupling change: clean.
2. Regression cases added BEFORE the fixture restructure, run against the pre-restructure fixture: **2 failed | 12 passed (14)** — "concise value credited" and "project-lead concise credit" both `expected +0 to be 1` (full-sentence fact text vs concise answer — the QA-005 shape); after restructure: 14/14. The other four cases are green on both sides by design (they pin behavior the restructure must not change).

### Regression-coverage evidence (changed assertions)

- Changed: the two coupling assertions (old `:147`/`:256` `factIds.has(probe.expected.requiredFactId)` → new check-EVERY-id loop). Original guarantee: every fact-substring probe declares fact ids that exist among the fixture-parsed facts. Inputs that vary: probe expectation shape/form. Fixed: fixture parsing + `loadRealFacts`. Production code exercised: `FactParser.parse` (lint.ts step 3 ids) + manifest/labels coupling.
- Concrete regression that would have failed the original test: a probe pinning a nonexistent fact id. Planted temporarily in the example manifest (in-place, restored from `/tmp/ocelle-scratch/m47-wp03-manifest-backup.json`; no git writes):
  - Plant A (singular form, `requiredFactId` → `memory-deployment-facts-9`): focused test `matches every probe's declared fact id` FAILED — `expected false to be true` at the new loop;
  - Plant B (conjunctive form, first `requiredFactIds` element → `memory-deployment-facts-9`): same focused test FAILED at the same assertion;
  - after restore: suite 14/14 green; `git diff` on the manifest shows only the two intended WP lines.
- Site `:147` (project `case.json`) carries the identical replacement; not planted there per the ER-10 stop condition (`tests/fixtures/memory-utilization/{basic,project}` untouchable) — its pre-fix failure mode is the captured TS2339 red.

### Interpretations

- T005 SCRAMBLE_POOL: `fixture.ts` contains zero occurrences of any reduced value (grep count 0) → scrambled arm stays 0; suite e2e + cli pins assert this; no `Date.now()`/`Math.random()` added (NFR-003).
- No stop condition fired: no edits to `cli.test.ts`, `legacy-expected.json`, `tests/fixtures/memory-utilization/{basic,project}` or `fixture.ts`; both goldens (`memory-utilization.json` AND `merged/stack.json`) regenerated by tooling, no hand-edited hashes.
- Pin-coupled edit landed together: MEMORY.md + manifest pins + labels keys + coupling test in one working-tree change (single commit is the orchestrator's).
