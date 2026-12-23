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

## Activity Log — WP03 implementation (lane-c, 2026-12-16→17)

**Files changed (all owned_files; no out-of-map edits; `git diff --stat` = 8 files, +79/−5):**
- `src/cli/memory-cassette.ts` — IC-03: empty-recorded publish-skip in `finish` (now `:551-552`, mirroring `skill-heartbeat-cassette.ts:353` — fires only record-mode + `recorded.length === 0`, never under `--replay`, never on a normal recorded run); `hasRecorded()` accessor (now `:520`). Digest loop, `containsSecret`, `publish`/`publishEntry`, `assertCassetteTargets` untouched (K1/K2/C-003).
- `src/cli/sop-crosslayer-cassette.ts` — `hasTape()` accessors on `SopCassette` (`:58`) and `CrossLayerCassette` (`:120`) covering the no-enrollment shape (NF-3).
- `src/cli/index.ts` — IC-04: module-level helper `noteNoRecordedExchanges` (`:1023-1026`; `io.errLine`, `muster: ` prefix) + five seams gated `opts.record === true`: memory `:1100` (proxy + `hasRecorded()`), crosslayer `:1653` (`hasTape()`), heartbeat `:1742` (post-run proxy), skills `:2432` (proxy), sop `:2614` (`hasTape()`). Verdict/exit paths unchanged (C-005); stdout discipline kept (stderr-only); crosslayer fallback `:1581-1584`-region, behave, memory-utilization untouched (E-4/E-8/E-13).
- `tests/cassette/memory.test.ts` — new BD-004 zero-case test (`:155-170`, absent + populated destination, with/without `--force`); E-6 pin updated (`:145-153`: replay equality kept as its own assertion; record side = unchanged + diagnostic).
- `tests/cassette/heartbeat.test.ts` — record-side pin updated (`:196`); replay equality `:195` UNCHANGED.
- `tests/cassette/crosslayer.test.ts` — no-eligible pin extended (`:112-115`); `:82-83` UNCHANGED.
- `tests/cassette/skills.test.ts` — NEW additive zero-eligible test (`:236-251`) + `existsSync` import; `:223-234` UNCHANGED.
- `tests/cassette/sop.test.ts` — NEW additive zero-eligible test (`:207-222`, `fixture([])` enroll-zero manifest) + `mkdirSync` import.

**Red-first evidence (pre-fix, same worktree):**
- BD-004 captured: zero-recorded manifest + `memory run --behavioral --cassette <dir> --record` (non-repo) → `{"exit":0,"stderr":"","tapesExists":true,"files":["_suite-index.json"]}` — index-only publish, exit 0, no warning (exactly the plan's failure signature).
- Test run pre-fix: 5 files → **6 failed | 69 passed (75)**, each new/updated assertion red for the right reason: `expected '' to contain 'no eligible cases'` (memory record pin, skills, sop, crosslayer) and heartbeat deep-equal `stderr: ""` vs the diagnostic.

**Gates (post-fix):**
- `npx vitest run tests/cassette/memory.test.ts tests/cassette/heartbeat.test.ts tests/cassette/crosslayer.test.ts tests/cassette/skills.test.ts tests/cassette/sop.test.ts` → **5 files passed, 75/75 tests**.
- `pnpm typecheck` → green; `pnpm typecheck:tests` → green.
- Untouched-pin set: `skills.test.ts:223-234` + `crosslayer.test.ts:82-83` green inside the run above (no diff hunk touches them); `tests/report/legacy-compatibility.test.ts` (legacy-expected.json corpus gate) → **1/1 passed**.
- No pin break beyond the E-6 deliberate-update set (diff hunks verified) — stop condition not triggered.

**Regression coverage (changed assertions; original guarantee → focused command → reproduced failure → restore):**
1. **memory record side** (base `:146` loop → now `:147-148`). Original guarantee: `--record` on a static-only manifest is byte-identical to the no-flag run (silent no-op, no cassette, same stdout/exit). Varying inputs: the mode flag. Fixed: manifest, destination, env. Production code: `doMemoryRun` static path + `validateMemoryCassette`. Regression that would have failed the original: the diagnostic leaking to **stdout**. Introduced (`io.errLine`→`io.outLine` in the helper): focused memory run fails at `:148` (and the BD-004 test at `:159`). Restored → green.
2. **heartbeat record side** (`:195` → `:196`). Same original guarantee (record output identical incl. stderr); same introduced regression: focused heartbeat run fails at `:196`. Restored → green; replay equality at `:195` untouched.
3. **crosslayer equality** (base `:113` `replay toEqual inactive` → now `:114-115`). Original guarantee: on a zero-eligible manifest the replay run is identical to the record run (no stderr differential, no cassette). Regression that would have failed the original: any record↔replay stderr differential. Mutation B (record gate removed): focused crosslayer run fails at `:115` — the replacement equality (replay leaks the diagnostic). Mutation C (gate inverted to `opts.replay`): fails at `:113` (record side silent). Both restored → green.

**Interpretations:**
- Diagnostic wording (shared helper, single source): `muster: --record found no eligible cases; no exchanges were recorded`. WP04 owns the final docs/CHANGELOG wording.
- Memory seam needs proxy **and** `hasRecorded()`: the behavioral gate constructs the cassette eagerly (its constructor calls the client factory immediately) with `ids=[]` tolerated, while a non-behavioral `--record` never constructs it (true silent no-op, NF-1).
- sop/crosslayer use tape presence: `tape` is built only at enrollment with plans (`sop-crosslayer-cassette.ts:31-36`; `:80` early return), so the no-enrollment shape (NF-3) is invisible to `finish`; the BD-004 skip covers the tape-delegating empty-recorded shape.
- The memory adapter constructor eagerly calls `clientFactory`; the zero-case tests pass the `scripted` factory (never used for chat).
- Scratch: `/tmp/ocelle-scratch/m49-wp03-*` (repro script, index backup used for mutation restore).
