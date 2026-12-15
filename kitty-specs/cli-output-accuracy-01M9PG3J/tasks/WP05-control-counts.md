---
work_package_id: WP05
title: control counts in the human summary — skills + a2a (IC-05)
dependencies:
- WP04
requirement_refs:
- FR-005
- SC-005
- NFR-002
- BD-003
- BD-005
planning_base_branch: feat/cli-output-accuracy
merge_target_branch: feat/cli-output-accuracy
branch_strategy: Planning artifacts for this mission were generated on feat/cli-output-accuracy. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/cli-output-accuracy unless the human explicitly redirects the landing branch.
subtasks:
- T020
- T021
- T022
- T023
- T024
phase: Phase 1 - Implementation
history: []
agent_profile: node-norris
authoritative_surface: src/cli/index.ts
create_intent:
- docs/guides/discrimination-controls.md
- tests/skills/control-counts.test.ts
execution_mode: code_change
model: task:high
owned_files:
- src/cli/index.ts
- docs/guides/discrimination-controls.md
- tests/skills/control-counts.test.ts
tags: []
tracker_refs:
- '#210'
---

# Work Package WP05 — control counts in the human summary (IC-05)

## Goal

Skills and a2a human summaries distinguish held-control cases; the zero-control format is
byte-unchanged; report-JSON measurements unchanged. BD-005: no `[CONTROL-HELD]` mechanism —
controls-count vocabulary + docs suffice.

## Read first

- `kitty-specs/cli-output-accuracy-01M9PG3J/plan.md` — IC-05 (formatters, predicates, example
  formats, pin labels), BD-005.
- `kitty-specs/cli-output-accuracy-01M9PG3J/tasks.md` — shared-file protocol (src/cli/index.ts
  regions).

## Hard rules

- Edit **only** `owned_files`. In `src/cli/index.ts` touch ONLY `formatA2aSummaryHuman
  :1949-1965`, `formatSkillsResultHuman :2434-2446`, and the `skills run`/`a2a run` help texts —
  the doCtsRun region belongs to WP01, the comment/detail regions to WP04.
- Zero-control omission is mandatory: pinned summaries survive only when the clause is omitted
  at held-count 0 (`tests/skills/cli.test.ts:211` substring pin; `:687`/`:718` byte-exact;
  unlisted loose pin `:199` survives; legacy `skills.human :195-197`).
- Count predicates: skills held = `r.isControl && r.controlDiscriminated && r.passed &&
  r.skipped !== true` (fields `cli/index.ts:2006-2008`; live predicate `:2219-2228`); a2a held =
  `detail.controlInverted && passed` (`a2a/index.ts:346-361` — read-only).
- Example formats (bound): `skills: PASS — X/Y cases passed (1 control held), Z failed`
  (denominator `total - skipped`); `a2a: PASS — 3 passed, 0 failed, 0 skipped of 3 (1 control
  held)` — `(N control held)` appends end-of-line, omitted at zero. The held∧skipped composition
  is bound (R2-14/R5-F1): `X/Y cases passed (1 control held), Z failed, N skipped` — held clause
  mid-line per the bound example, `skippedSuffix` (`cli/index.ts:2436-2438`) follows it.
- New guide page `docs/guides/discrimination-controls.md`: control-count vocabulary;
  `graderRawPassed` discoverability; the MU held reason `controls.ts:52-55` never prints — the
  doc must not claim it does.
- Help-text pins `tests/skills/cli.test.ts:295-306` are additive-safe loose pins — additions
  only, no rewrites.
- Corpus rows `:347`/`:357` churn via WP06 — do not touch corpus files.
- No commits, pushes, merges, or GitHub writes.

## Subtasks

- [ ] T020 Red-first: new `tests/skills/control-counts.test.ts` — held-control clause present
      with a held control, absent (byte-identical) at zero for both skills and a2a; report-JSON
      measurements unchanged. Capture the red run (controls currently reported as product passes).
- [ ] T021 `formatSkillsResultHuman :2434-2446`: held clause per the bound format; denominator
      `total - skipped`.
- [ ] T022 `formatA2aSummaryHuman :1949-1965`: `(N control held)` appended end-of-line, omitted
      at zero.
- [ ] T023 `docs/guides/discrimination-controls.md` (new) + `skills run`/`a2a run` help-text
      additions (additive-safe).
- [ ] T024 Full gate: `pnpm typecheck && pnpm test` green; `tests/skills/cli.test.ts:199/:211/
      :295-306/:687/:718` green; record the before/after summaries. Parity allowance (R2-01/
      R5-F3): `legacy-compatibility.test.ts` fails on exactly `legacy-expected.json:135-142`
      (WP04's rows — lane-a serial: WP04 merged before this lane) + `:347/:357` until WP06
      refreshes them — tasks.md merge-order rule.

## Done when

T020–T024 complete in the lane; red-first evidence captured; `owned_files` only; report to the
orchestrator.