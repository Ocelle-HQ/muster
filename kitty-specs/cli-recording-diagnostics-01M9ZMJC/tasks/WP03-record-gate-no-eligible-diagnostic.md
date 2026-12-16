---
work_package_id: WP03
title: Record gate — BD-004 publish-skip + five-seam no-eligible diagnostic + E-6 pin updates (FR-003)
dependencies: []
requirement_refs:
- FR-003
planning_base_branch: feat/cli-recording-diagnostics
merge_target_branch: feat/cli-recording-diagnostics
branch_strategy: Planning artifacts for this mission were generated on feat/cli-recording-diagnostics. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/cli-recording-diagnostics unless the human explicitly redirects the landing branch.
base_branch: kitty/mission-cli-recording-diagnostics-01M9ZMJC
base_commit: 7328daaca9164efeeee490f50467461432836328
created_at: '2026-12-16T22:19:10.547828+00:00'
subtasks:
- T001
- T002
- T003
- T004
- T005
history: []
agent_profile: architect-alphonso
authoritative_surface: src/cli/index.ts
create_intent: []
execution_mode: code_change
model: opus
owned_files:
- src/cli/memory-cassette.ts
- src/cli/sop-crosslayer-cassette.ts
- src/cli/index.ts
- tests/cassette/memory.test.ts
- tests/cassette/heartbeat.test.ts
- tests/cassette/crosslayer.test.ts
- tests/cassette/skills.test.ts
- tests/cassette/sop.test.ts
tags: []
tracker_refs: []
---

# WP03 — Record gate: no-eligible diagnostics (FR-003)

## Objective

An explicit record request (`opts.record === true` — never `--replay`, E-4/NF-6) that finds no eligible cases today records nothing silently (QA-003/X3, D3), and for the memory family is worse than silent: a zero-case `--record` under the behavioral gate WRITES an index-only `_suite-index.json` with exit 0 (the BD-004 defect, reachable only non-repo + `--behavioral` + `--cassette` + `--record`, gate `index.ts:1053`; NF-1 precondition wording binds). Fix: (IC-03) `MemoryCassette.finish` empty-recorded publish-skip mirroring `skill-heartbeat-cassette.ts:353` (BD-004 option a, guard region `memory-cassette.ts:547-548`); (IC-04) one actionable stderr diagnostic on all five command seams — heartbeat `:1714`/`:1734` (`:1714` the `configureBehavioral` enrollment proxy; `:1734` the post-run `cassette?.finish(io.errLine)`), memory proxy + constructed-but-empty via the IC-03 accessor, skills `:2365-2367`/`:2422`, sop `:2582-2587`/`:2601` and crosslayer `:1636-1646` via tape-presence accessors on `SopCassette`/`CrossLayerCassette` (no-enrollment shape, NF-3) — with a shared module-level message helper (`io.errLine`, `muster: ` prefix). Exit code = the static verdict's (BD-003/C-005); no cassette created, truncated or replaced, with or without `--force`. behave and memory-utilization EXCLUDED with reasons (E-8/E-13).

## Red first

(a) Memory index-only publish: memory run with `--behavioral --cassette <dir> --record` against a zero-recorded manifest (non-repo) → today `_suite-index.json` is created, exit 0, no warning. Red test: `existsSync(.../_suite-index.json)` true pre-fix where the test expects false, and the test expects the diagnostic. (b) Static-only silence (heartbeat/skills/sop/crosslayer): `--record` on static-only manifests → today no diagnostic; the three E-6 pins break/extend in the same change (`heartbeat.test.ts:195`, `memory.test.ts:144-151`, `crosslayer.test.ts:107-117`) — `toEqual(unchanged)` equality pins go red once the stderr diagnostic line lands.

## Subtasks

- **T001** — Red tests: new zero-case record test in `tests/cassette/memory.test.ts` (no cassette written + diagnostic); extend `tests/cassette/crosslayer.test.ts:107-117` and update `heartbeat.test.ts:195` record side (`:194` replay equality stays); NEW additive zero-eligible tests in `tests/cassette/skills.test.ts` and `tests/cassette/sop.test.ts` (R-03 ruling: two of five seams shipped untested = acceptance risk). Absent and populated destinations, with and without `--force` (SC-003).
- **T002** — `src/cli/memory-cassette.ts`: empty-recorded publish-skip in `finish` guard region `:547-548` (mirror `skill-heartbeat-cassette.ts:353` exactly — fires only on empty-recorded, never under `--replay`, never on a normal recorded run) + a recorded-presence accessor for the command seam. Digest stamping loop `:552`, `containsSecret` `:557`, `publish`/`publishEntry`, `assertCassetteTargets` untouched (K1/K2/C-003).
- **T003** — `src/cli/sop-crosslayer-cassette.ts`: public tape-presence accessors on `SopCassette`/`CrossLayerCassette` covering the no-enrollment shape where `tape` is undefined (tape built only at enrollment — `:31-36` `if (plans.length)`, `:80` `!cases.length` early return).
- **T004** — `src/cli/index.ts`: shared module-level message helper + five command seams (memory `:1062-1104`, crosslayer `:1636-1646`, heartbeat `:1698-1740`, skills `:2365-2425`, sop `:2582-2605`), gate `opts.record === true`, verdict/exit path unchanged (C-005), stdout discipline `index.ts:16-18`. Crosslayer fallback `:1581-1584` and corpus `legacy-expected.json:158/:163` untouched (E-4).
- **T005** — E-6 pin updates land in the same change: `heartbeat.test.ts:195`, `memory.test.ts:144-151`, `crosslayer.test.ts:107-117` (extend); `skills.test.ts:223-234` and `crosslayer.test.ts:82-83` stay UNCHANGED (replay-vs-no-flag equality).

## Shared-region protocol

`src/cli/index.ts`: WP03 owns IC-04 regions only (listed above) + the module-level helper; WP04 owns the behave help region `:2994-3004` only, and lands AFTER this WP. `src/cli/memory-cassette.ts`: WP03 owns `finish` guard region `:547-548` + accessor; WP04 owns the `--record` option description `:30` only.

## Acceptance

SC-003 green: one actionable stderr diagnostic on all five seams, static verdict and exit code preserved, no cassette created/truncated/replaced with or without `--force` — including the memory family (BD-004 skip). Mixed and live suites record unchanged; `--replay` behaviour untouched.

## Verification

Scoped: `npx vitest run tests/cassette/memory.test.ts tests/cassette/heartbeat.test.ts tests/cassette/crosslayer.test.ts tests/cassette/skills.test.ts tests/cassette/sop.test.ts` green; `pnpm typecheck` + `pnpm typecheck:tests` green. Untouched-pin set green: `skills.test.ts:223-234`, `crosslayer.test.ts:82-83`, `legacy-expected.json` corpus gate. (Full offline suite is the mission gate, run at WP04.)

## Rules

- Agents never commit/merge/push — the orchestrator commits after scope + key checks.
- Edits confined to `owned_files` and to the shared regions named above; nothing else in the tree may change.
- No network in the offline suite; record-diagnostic tests run against local fixtures/cassettes only (NFR-002).
- Stop on any pin drift outside the E-6 deliberate-update set — any break beyond `heartbeat.test.ts:195`, `memory.test.ts:144-151`, `crosslayer.test.ts:107-117` is a stop condition; re-open before proceeding.
