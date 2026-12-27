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

## Activity Log

### 2026-12-15 — WP05 implementation (lane-a, agent M42ImplWP05)

**Files changed (owned_files + one recorded out-of-map allowance):**
- `src/cli/index.ts` (owned, allowed regions only): `formatA2aSummaryHuman` (plan anchor `:1949-1965`; now `:1956-1980`) — held predicate `detail.controlInverted && passed` (read-only from `a2a/index.ts` `applyControlInversion`), `(N control held)` appended end-of-line, omitted entirely at zero; `formatSkillsResultHuman` (anchor `:2434-2446`; now `:2449-2469`) — held predicate `isControl ∧ controlDiscriminated ∧ passed ∧ not skipped` (mirrors the live predicate in `runBehavioralSkillCase`), clause mid-line after the passed count, `skippedSuffix` follows it, denominator `total - skipped` unchanged; `a2a run` help text (now `:3103-3120`) + `skills run` help text (now `:3166-3181`) — additive-only control-count paragraphs pointing at the new guide (loose pins `tests/skills/cli.test.ts:295-306` untouched). doCtsRun region (WP01) and comment/detail regions (WP04) untouched.
- `docs/guides/discrimination-controls.md` (owned, new per create_intent): control-count vocabulary (per-adapter clause shape + held definitions; R2-10 zero-control omission; R2-14/R5-F1 held∧skipped composition); `graderRawPassed`/`controlDiscriminated`/`controlInverted` discoverability via `--json`; memory-utilization stated accurately — the held reason (`controls.ts:52-55`) stays in the structured result and the human summary prints the scrambled-control reason only on FAILURE; the doc does not claim it prints.
- `tests/skills/control-counts.test.ts` (owned, new per create_intent): 7 tests — skills held (exact mid-line first line), skills ran-but-not-held (clause absent), skills static-only zero-held (byte-identical), skills `--json` measurements unchanged + no human clause, a2a held (exact end-of-line first line), a2a zero-held (byte-identical), a2a `--json` `controlInverted` detail unchanged. All CLI-wired (`runCli` + injected mock `TriggerChatClient` / real offline static-lint leg), per rule 7.
- `docs/rubric/recorded-gaps.md` (OUT-OF-MAP, recorded allowance — mechanical anchor update, checker-gated, no version bump): the src insertions shifted live citation anchors; RG-007 `src/cli/index.ts:2433`→`:2441`, `:2565`→`:2581`; RG-010 `:2061`→`:2069`. `tests/scripts/check-register-schema.test.ts` + `tests/scripts/check-rubric-citations.test.ts` were red on the first post-src gate run and green after the anchor update.

**Gates (post-change):**
- `pnpm typecheck`: green.
- `pnpm test`: 186 files — 3282 passed | 1 failed | 4 skipped (3287). The single failure is the allowed one: `legacy-compatibility.test.ts` → "memory-utilization.human stdout bytes" (`legacy-expected.json:135-142`, WP04's rows — R2-01 parity until WP06). Pre-change baseline (before first edit): 185 files, 3275 passed | 1 failed | 4 skipped (3280) — the same single allowed red, confirmed the only red before proceeding. Note: corpus rows `:347/:357` (skills-alias/skills-both human) now also churn — their replay scenarios carry a held control — but the parity assert fails at the first mismatch (memory-utilization.human, earlier in matrix row order), so the visible assertion is unchanged; WP06 re-pins both.
- Task-card pins: `tests/skills/cli.test.ts:199/:211/:295-306/:687/:718` green (full skills cli suite green; 15-file run incl. all of `tests/a2a/`: 429 tests passed).

**Red-first evidence** (`/tmp/ocelle-implement/m42-wp05-red.log`, pre-implementation `pnpm vitest run tests/skills/control-counts.test.ts`): 2 failed | 5 passed (7). Both held-clause tests failed on the old format for the right reason — skills received `skills: PASS — 17/17 cases passed, 0 failed` (held control proven present by the concurrently-passing JSON test: `controlDiscriminated:true` pre-fix), a2a received `a2a: PASS — 2 passed, 0 failed, 3 skipped of 5` (two static controls held). The five old-format guards (zero-held omission ×2, ran-but-not-held, JSON-unchanged ×2) passed pre-fix by design.

**Regression coverage:** no existing assertion changed or removed — purely additive; the rule-6 migration loop is not applicable. The only non-owned edits are the checker-gated anchor updates above. Key confinement verified on the full diff (no `/home/` paths, emails, or key material).

**Baseline evidence** (`/tmp/ocelle-implement/m42-wp05-baseline-tail.log` + identity re-run): exactly one red pre-edit — `legacy-compatibility.test.ts > preserves original process bytes and exit status with and without a report` → `AssertionError: memory-utilization.human stdout bytes` — the tolerated R2-01 parity failure; nothing else red, so work proceeded.

**Interpretations:** held counts use the adapter-native predicates per the plan (skills mirrors `runBehavioralSkillCase`'s live predicate; a2a uses `applyControlInversion`'s `controlInverted` detail, read-only). BD-005 honored: no `[CONTROL-HELD]` mechanism — counts + docs suffice. Zero-control omission (R2-10) is proven byte-identical by the existing pins plus the new tests. Help-text additions are additive-only (no pin rewritten).