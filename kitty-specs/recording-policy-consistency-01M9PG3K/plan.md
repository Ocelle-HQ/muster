# Implementation Plan: Recording policy consistency

**Branch**: `feat/recording-policy-consistency` | **Date**: 2026-12-13 | **Spec**: `kitty-specs/recording-policy-consistency-01M9PG3K/spec.md`
**Input**: Mission specification from `kitty-specs/recording-policy-consistency-01M9PG3K/spec.md` (post-spec squad R6 PASS; BD-001…BD-006 bound)

## Summary

Cassette-recording policy diverges on two axes (issue #212, wave 2 of programme #204): **credential policy** — crosslayer is the only recording command whose path requires an API key (`sop-crosslayer-cassette.ts:89`, `manifest-runner.ts:384`, plus the rule-survival third guard per BD-003); **overwrite policy** — skills/heartbeat refuse an existing target, the MemoryCassette family replaces same-suite files behind an ownership guard, behave overwrites unconditionally (capped via `suiteId=undefined`, and the default uncapped legacy path has no preflight at all). Operator rule (BD-002): same rule everywhere — refuse unless `--force`. Approach: one shared publication-policy helper (new `src/cli/cassette-publication.ts`, D-03 shape bound below) owning refuse-or-force across all four recording paths and three registration surfaces; key guards dropped in lockstep with a record-mode-gated stderr warning; `ExecutionError` wrapping standardized at the three bare sites in the same pass (BD-006 rider). No new dependencies. No cassette-format/replay change (NFR-001, C-002 — M43 #211 territory).

## Technical Context

**Language/Version**: TypeScript (strict, `tsc`), Node 22 (v22.22.2 observed)
**Primary Dependencies**: none added — supply-chain check N/A (see `research.md` pins)
**Storage**: cassette fixture trees under test dirs; suite index `_suite-index.json`
**Testing**: vitest offline suite (`pnpm test`); red-first evidence per behavior change; deliberate contract-test updates recorded in the PR (FR-002/SC-002); `--help` containment assertion per registration surface (F-06/SC-003)
**Target Platform**: CLI (node), fully offline (NFR-004: no new test requires a network or real endpoint)
**Project Type**: single package (pnpm workspace root)
**Performance Goals**: N/A — policy/guard changes
**Constraints**: `--force` is the only new CLI option (NFR-002); `src/core/cassette/` byte-unchanged (NFR-001/C-002); credential *source* unchanged (NFR-003/codebase NFR-005); M42 regions of `src/cli/index.ts` disjoint (E-6/C-004); no M43 WP1 collision (C-003/BD-006)
**Scale/Scope**: 7 recording commands, 3 registration surfaces, 4 recording paths, ~15 test assertions across 5 files (F-01 inventory, R3-complete)

## Charter Check

*Gates (AGENTS.md hard rules + repo checks):*

- No `src/core/` imports `src/adapters/`: the helper lives in `src/cli/` (not `src/core/cassette/` — barrel charter "Spec-agnostic core"; also M43 territory). ✓
- No secrets: the mission *relaxes a presence requirement only*; cassettes stay credential-safe (hostname+model); the repo's secret-shape test stays green; nothing added to `src/core/behavioral/` (F-05). ✓
- One logical change per commit: credential policy (IC-01) and overwrite policy (IC-02…IC-04) are separate logical changes; contract-test updates ride their behavior commit with the PR recording the contract change. ✓
- Build/test gates: `pnpm build` (tsc strict) + `pnpm test` offline green on the mission branch (SC-005/NFR-004). ✓

No violations → Complexity Tracking not filled.

## Project Structure

### Source Code (repository root)

```
src/
├── cli/
│   ├── cassette-publication.ts    # IC-02: NEW — assertCassetteTargets + shared --force help constant
│   ├── sop-crosslayer-cassette.ts # IC-01: :89 guard drop, endpoint-only throw, warning via warn callback
│   ├── memory-cassette.ts         # IC-03: recordTargets gate order (:201 early return), dead ownership block (F-04), validator :37-43
│   ├── skill-heartbeat-cassette.ts# IC-03: checkTargets (:302), validator :35-43, "fresh" wording :26
│   └── index.ts                   # IC-01: :1601 CrossLayerCassette ctor call (warn thread, R2-10); IC-03: behave inline options :2941-2955, uncapped pre-flight in doBehaveRun, validateCassetteFlags :741-751; IC-04: bare sites :1046/:1396-1399/:887-889
├── crosslayer/
│   ├── manifest-runner.ts         # IC-01: :384 guard drop, resolveApiKey :268-275 delete (F-08)
│   └── rule-survival.ts           # IC-01: :368-374 third guard drop (BD-003)
└── core/behavioral/client.ts      # untouched (transport already omits Authorization on empty key, :10-11)

tests/
├── cassette/crosslayer.test.ts    # IC-01: :85-96 sequence deliberate update (FR-002)
├── crosslayer/unit/rule-survival.test.ts  # IC-01: :833-861 deliberate update (BD-003)
├── cassette/memory.test.ts, skills.test.ts, sop.test.ts, memory-utilization.test.ts
├── integration/capped-record.test.ts      # IC-05: inventory sites
└── unit/cli.test.ts               # IC-02: validator pins :504-544 stay green

docs/guides/
├── skills-heartbeat-cassettes.md  # IC-06: :17 policy statement rewrite
└── cassette-format.md             # IC-06: :95-99 optional note
```

**Structure Decision**: single-package layout unchanged; one new `src/cli/` module (precedent: `sop-crosslayer-cassette.ts:7` imports `./memory-cassette.js`).

## Implementation Concern Map

> Concerns are not WPs; `/spec-kitty.tasks` translates them.

### IC-01 — crosslayer credential policy (FR-001, FR-002, SC-001, SC-002, BD-003)

- **Purpose**: crosslayer recording requires only an endpoint; the three key guards drop in lockstep; an unset-key stderr warning rides a threaded warn callback, gated to record mode.
- **Relevant requirements**: FR-001/FR-002; BD-003 (third guard joins the drop list); F-05/F-08; pins `tests/cassette/crosslayer.test.ts:85` (`!config` throw survives), `:85-96` sequence (deliberate update), `tests/crosslayer/unit/rule-survival.test.ts:833-861` (deliberate update, recorded in PR).
- **Affected surfaces**: `src/cli/sop-crosslayer-cassette.ts:88-93` (guard drop; new endpoint-only wording — free, zero test matches) + ctor `:72-75` (warn-callback param added — R2-10 pins the thread mechanism), `src/crosslayer/manifest-runner.ts:382-385` (guard drop) + `resolveApiKey :268-275` **deleted** with its call `:590`, stale doc `:263-267` and the full `apiKey` parameter thread: `dispatchCase :616` → wrapper param `:664` → `runBehavioralCase :675` → param `:400` → consumer `liveBehavioralSource :406` (F-08 disposition: delete — parameter removal through the dispatch wrapper chain, R2-07; the warning reads `process.env` directly in the closure, independent), `src/crosslayer/rule-survival.ts:368-374` (guard drop; `@throws` doc `:358` updated), `src/cli/index.ts:1601` (sole `new CrossLayerCassette` site — receives `io.errLine`; outside the `:1606-1614` try, ctor trivial → NE-1 unaffected, R2-10).
- **Sequencing/depends-on**: none (independent of IC-02…IC-06).
- **Risks**: warning placement/channel/gating pinned per F-05 — emitted from the recording seam (enroll closure), **gated to record mode** (construction fires on every non-replay, `memory-cassette.ts:485-497`; no warning on live `--cassette` non-record), env read on the record path only, emitted via a warn callback — **mechanism pinned (R2-10): a warn param on the `CrossLayerCassette` constructor (`sop-crosslayer-cassette.ts:72-75`), `io.errLine` passed at `index.ts:1601`**; threading via `MemoryCassetteOptions` declined — it would put IC-01 inside IC-03's heavily-rewritten file, while the ctor-param choice keeps IC-01/IC-03 file overlap nil; precedent `finish(warn?)` `memory-cassette.ts:532`, invoked `index.ts:1610`); `console.warn` ruled out (harness captures stderr only through `runCli`'s io callback, `crosslayer.test.ts:20-23`; precedent `rule-survival.ts:451` never lands there); the conformance grep bans `process.env` **within `src/core/behavioral/` only** (`tests/behavioral/runner.test.ts:755-770`, `behavioralDir` at `:756`, `client.ts` exempt `:763-767`) — the CLI-seam env read is outside its scope and intended (precedent `sop-crosslayer-cassette.ts:89`) (R2-06 reword). Nothing added to `src/core/behavioral/`.

### IC-02 — publication-policy helper (D-03, bound per lens recommendation)

- **Purpose**: one shared module owns refuse-or-force + the `--force` help vocabulary, callable from both cassette modules and `index.ts`.
- **Relevant requirements**: FR-004 (helper), NFR-002 (one shared description constant, F-06), SC-003 (`--force` documented per surface).
- **Affected surfaces**: NEW `src/cli/cassette-publication.ts` — `assertCassetteTargets(directory, names, force)` throwing a **plain** `Error` containing "already exists" (keeps `tests/cassette/skills.test.ts:272` green; plain Error required — `filesystemOperation` `memory-cassette.ts:240-246` and the `SkillHeartbeatCassette` constructor `skill-heartbeat-cassette.ts:303-306` rewrite code-bearing errors); the single `--force` description constant; `fileName`/`indexName` single source (duplicated at `memory-cassette.ts:45-46` / `skill-heartbeat-cassette.ts:45-46` today; within D-03's delegated helper-shape authority — R2-16 REJ upheld, no scope-exceedance flag); the discipline line — **exact text pinned (R2-12)**: `--force is meaningful only with --record` as a plain `Error` in `memory-cassette.ts:37-43` + `skill-heartbeat-cassette.ts:35-43`, and in the behave validator `index.ts:741-751` with its in-function prefix convention: `behave run: --force is meaningful only with --record` as `ExecutionError` — not one literally identical line (behave prefixes per its convention); pinned messages (`tests/unit/cli.test.ts:504-544`, toContain-based, no `--force` anywhere) stay green either variant; "fresh cassette targets" wording `skill-heartbeat-cassette.ts:26` reworded.
- **Sequencing/depends-on**: none upstream; IC-03/IC-04 consume it.
- **Risks**: not in `index.ts` (circular import: `index.ts:177/:180` import both cassette modules); not in `src/core/cassette/` (barrel charter + M43 WP1 surface). Placement pinned by D-03 anchor evidence.

### IC-03 — refuse-or-force wiring, all paths and surfaces (FR-003, FR-004, SC-003, SC-004, BD-002/004/005)

- **Purpose**: every recording command refuses an existing target (case files **and** `_suite-index.json`, BD-004) unless `--force`; behave's unconditional overwrite is gone; firing scopes preserved per call site.
- **Relevant requirements**: FR-003/FR-004; BD-002 (uniform refusal incl. same-suite), BD-004 (index in refusal set), BD-005 (scopes: heartbeat/skills non-replay `skill-heartbeat-cassette.ts:302`; memory family record-only `memory-cassette.ts:489-497`; uncapped behave record-only pre-flight); F-02 (all three surfaces / seven commands), F-03 (uncapped pre-flight), F-04 (dead-code disposition).
- **Affected surfaces**: `skill-heartbeat-cassette.ts` `checkTargets` call `:302` → helper; `memory-cassette.ts` `recordTargets :184-209` → helper gate at the **top** of the function — after `inspectDirectory` `:185`, before the folding/aliasing checks `:187-200` and the `:201` early return (R5-1: gate-at-top keeps R2-01's source/hardlink `--force` threading meaningful — the aliasing guard runs after the gate and still throws) — and the early return + dead ownership block are **deleted** (F-04 disposition: delete — ownership loop `:202-207`, `:201` early return, `expectedSuite` parameter + `:76` throw, **plus `recordTargets`' own `suiteId` parameter `:184` and both call-site arguments (`:418` passes `undefined`, `:493` passes `suiteId`) — deletion pinned symmetric with `expectedSuite` (R2-09)**, `replay=false` modes incl. `optionalFile`'s `readFileSync` branch `:48-50`; `recordedCounts :71-86` / `loadExchanges :110-124` functions STAY — alive on the replay path `:433/:441`; zero test matches on the dead strings; `tsconfig.json` carries no unused-parameter/locals flags, R3-confirmed); behave capped path (`prepareCappedBehaveRecording` `memory-cassette.ts:416-418`); behave default uncapped path — pre-flight gate in `doBehaveRun` **before the case loop** (the only safe placement: per-write gating would refuse mid-run after partial files, `index.ts:951/:964/:969`) — **the pre-flight throws `ExecutionError("behave run: …")` per the `validateCassetteFlags` convention (`index.ts:741-751`), never a plain Error (a plain Error there is a fresh bare `muster: unexpected error:` site at `:3449` — an FR-005 regression on the mission's own new path); the capped path is excluded from the uncapped pre-flight (capped stays on the `recordTargets` gate `memory-cassette.ts:416-418` — no double gate) (R2-11)**; `--force` added to all three registration surfaces (`registerMemoryCassette` `memory-cassette.ts:26-35` → memory/memory-utilization/crosslayer/sop; `registerSkillHeartbeatCassette` `skill-heartbeat-cassette.ts:24-33` → heartbeat/skills; behave inline `index.ts:2941-2955`); one `--help` containment assertion per surface.
- **Sequencing/depends-on**: IC-02 (helper + constant).
- **Risks**: gate order (D-03 trap 1) — after the `:201` early return the capped path bypasses refusal; the gate consults existence + force only (trap 3, BD-002 subsumption — no suiteId/ownership); uncapped-path safety checks (D-03 sub-decision): **not added** — aliasing/unsafe-directory checks never existed on that path; the refusal gate is the only addition, documented in the guide (FR-004 "safety checks stay" reads as "checks that exist stay"). Uniformity claim (BD-005 note): about the recording policy, not live runs.

### IC-04 — ExecutionError wrapping at the three bare sites (FR-005, BD-006, SC-003 rider)

- **Purpose**: cassette-recording errors wrap consistently; no bare `muster: unexpected error:` on the recording paths.
- **Relevant requirements**: FR-005 + BD-006(i); D-05 rider — lands in the **same pass** as IC-03 (FR-003 phrase-level consistency requires it).
- **Affected surfaces**: `src/cli/index.ts:1046` (memory construction, outside the try `:1056-1063`), `:1396-1399` (memory-utilization, outside `:1404-1409`), `:887-889` (behave capped, no try) → `ExecutionError` with per-command prefixes; the four wrapped commands stay as they are (crosslayer `:1613`, sop `:2551`, heartbeat `:1701-1703`, skills `:2328-2329` — unprefixed `ExecutionError(errorMessage(error))` around cassette construction, validator `:2309-2310`, finish `:2378-2379`; R2-13 anchor fix: `:1701-1703` is heartbeat-only, no `skills manifest run failed:` exists in the file); `src/core/cassette/` byte-unchanged; the cassette-specific error class is **declined** (BD-006(ii) — M43 WP1 collision, `memory-cassette.ts:56`).
- **Sequencing/depends-on**: same pass as IC-03 (one WP per D-05 rider).
- **Risks**: NE-1 (R3) refuted a fourth bare site — crosslayer/sop/heartbeat/skills construct inside `enroll`/try → already wrapped; the three-site inventory is exact.

### IC-05 — test inventory (F-01, R3-complete)

- **Purpose**: every assertion BD-002/FR-001 churns is updated deliberately; the mechanisms the displaced assertions named stay covered.
- **Relevant requirements**: FR-002 (inventory + `--force` threading = plan task); SC-005/NFR-004/done-when line 6.
- **Affected surfaces**: **hard breaks** (deliberate contract changes, same class as FR-002): `crosslayer.test.ts:88` (forbidden assertion inverts), `:93` (re-record exit 0 → refusal), `memory.test.ts:273-274`, `:323-341`, `:373-388`, `:390-408`, `:410-420`, `memory-utilization.test.ts:135-136` — **`capped-record.test.ts` carries NO hard break (R5-2 reconciliation: per-invoke `--force` threading at `:99` + `:135`/`:138`/`:141` keeps `:101` chat-count 11, `:139` fault cleared, `:141` code 0 and `:142` tape layout green; never into the shared `run` helper — `:144`'s `--replay` invoke must not carry `--force` or the new discipline line throws)**; **silent-coverage** sites (assertions pass, named mechanism displaced → thread `--force`): `memory.test.ts:159-171`, **`:223-248` — split (R2-01): thread `--force` only for the `source`/`hardlink` variants (aliasing guard stays covered — gate-at-top per R5-1); the five ownership variants stay untouched — threading them reds `:244-246` (ownership block gone → run proceeds)**, `sop.test.ts:147-156`, `capped-record.test.ts:99-100` + `:135-136` (threaded per the R5-2 reconciliation), **`crosslayer.test.ts:131-132` (`:131` re-record; without `--force` the refusal gate fires first and all `:132` assertions pass while the secret-echo mechanism is displaced — R2-03)**; **survivors verified** (no churn): `memory.test.ts:89-151`, `:173-185`, `:250-259`, `:278-287`, `:344-351`, `:353-371`, **`:289-301` (reclassified refusal pin — foreign-suite re-record refusal; threading `--force` reds `:298-300`, R2-01)**; all of `heartbeat.test.ts` (NE-3: no re-record site); `skills.test.ts:247-255`, `:236-245`; the pin that must survive: `skills.test.ts:272` (exit 2, stdout empty, stderr contains "already exists", provider uncalled, files unchanged — NE-2 confirms it is unaffected by the rollback test at `:262`).
- **Sequencing/depends-on**: IC-01, IC-03 (gate behavior defines the churn).
- **Risks**: red-first evidence for the uncapped-behave refusal needs a new offline test (F-03/NFR-004-compatible). The SC-001 unset-key warning test is assigned here (R2-04 — IC-01 pins the mechanism but had no test; the P2 probe is spike evidence, not a durable test): new offline test — crosslayer `--record` with the key env unset → exit 0 + the warning present in captured stderr via `io.errLine` (NFR-004-compatible, rides IC-01's warn thread; natural home: the `crosslayer.test.ts:85-96` deliberate-update sequence).

### IC-06 — user-facing docs (F-07)

- **Purpose**: docs stop describing the pre-mission policy; refusal message and doc sentence written together.
- **Relevant requirements**: FR-003 docs clause; BD-004 (add-a-case workflow now needs `--force` — documented).
- **Affected surfaces**: `docs/guides/skills-heartbeat-cassettes.md:17` ("exclusive publication … use a fresh destination" → refusal + `--force` policy), **`docs/sop-crosslayer-cassettes.md:15-18` (R2-05: "Use a fresh destination for each suite." goes stale under BD-004 refusal + `--force`, and "Crosslayer requires the selected API-key variable during recording." goes false under FR-001/BD-003 — drop/reword both sentences to the refuse-unless-`--force` policy, written together with the refusal message per F-07's pairing rule)**, **`docs/memory-cassettes.md:17` (R2-15: BD-004's add-a-case `--force` clause had no named memory-family surface — extend the recording paragraph with the refusal-set-includes-index + add-a-case-needs-`--force` sentence; the `cassette-format.md:95-99` note is promoted from optional)**, `docs/guides/cassette-format.md:95-99` (store-level overwrite semantics remain true post-mission, NFR-001), `--force` help text via IC-02's constant.
- **Sequencing/depends-on**: IC-03 (message wording).
- **Risks**: none beyond wording sync; #154 WP3 sweeps guides later (coordination note only).

## Carried to plan (spec squad, explicit)

All 22 R2 entries STAND after R3 refutation (0 refuted, 0 downgraded); errata E-1…E-8 tracked/applied in the spec; NE-1 (refuted candidate) and NE-2/NE-3 (strengthening) recorded in `research.md`.

| Item | Disposition in this plan |
|---|---|
| D-01 (sev4) rule-survival third guard | **BD-003**: joins the drop list + deliberate `rule-survival.test.ts:833-861` update (IC-01) |
| D-02 refusal set incl. suite index | **BD-004**: index included; guide documents add-a-case `--force` (IC-03/IC-06) |
| D-03 (sev3) helper placement/API/gate order | **Resolved here** per lens recommendation: `src/cli/cassette-publication.ts`, `assertCassetteTargets(directory, names, force)`, plain Error "already exists", gate before `:201` early return (deleted with the dead block), existence+force only (IC-02/IC-03); uncapped-safety sub-decision bound: not added |
| D-04 firing-scope asymmetry | **BD-005**: scopes preserved per call site; uniformity = recording policy (IC-03) |
| D-05 (sev2) wrap convention + M43 collision | **BD-006**: ExecutionError at the three bare sites; class declined; same pass as FR-003/FR-004 (IC-04) |
| F-01 test churn inventory | **Bound here**: hard-break + silent-coverage + survivor lists, R3-complete (IC-05) |
| F-02 registration-surface omission | **Bound here**: all three surfaces / seven commands (IC-03) |
| F-03 uncapped behave preflight | **Bound here**: `doBehaveRun` pre-case-loop gate; new offline red-first test (IC-03/IC-05) |
| F-04 dead-code disposition | **Resolved here**: delete (list in IC-03); replay-path functions stay |
| F-05 warning placement/channel/gating | **Bound here**: recording seam, record-mode gated, io-callback thread, conformance-grep compliance (IC-01) |
| F-06 `--force` discipline/help/stale wording | **Resolved here**: record-only discipline as a new identical validator line; shared constant; "fresh" reword; per-surface help assertion (IC-02) |
| F-07 docs staleness | **Bound here**: guide rewrite rides the refusal-message WP (IC-06) |
| F-08 guard message + dead apiKey thread | **Resolved here**: endpoint-only wording (free); `resolveApiKey` thread deleted (IC-01) |
| F-09 dropped decision provenance | Applied in spec C-001 (M41-OQ-4 rejection + keep-and-document verdict) |
| E-1…E-8 errata | Tracked in spec baseline table; anchors re-verified by R3 |
| NE-1/NE-2/NE-3 (R3 new evidence) | Recorded in `research.md`; NE-1 keeps the three-site inventory exact |

## Phase 0 probes (first technical task)

Risky assumptions proved as spikes before the code WPs, evidence recorded in `research.md`:

- **P1 (IC-02/IC-03, gate order)** — spike `assertCassetteTargets` + the gate placement in `recordTargets` (before `:201`); run `tests/cassette/skills.test.ts` (pin `:272` green) and `tests/cassette/memory.test.ts`; confirm the hard-break inventory matches R3's list exactly. Stop condition: if a plain Error cannot propagate through the `filesystemOperation`/constructor rewrites, re-open the D-03 API shape before proceeding.
- **P2 (IC-01, keyless record)** — spike the guard drop; run the crosslayer recording tests under the env-scrubbed harness; confirm exit 0 + the warning lands in the captured stderr via the io callback. Stop condition: warning invisible to the harness → re-open F-05 channel choice (io-callback threading is the only capturable channel).

## Pins

- **Base**: `dev@cbdfb18` (mission branch cut point); M43 #211 not started (C-003: no coordination today) — **but IC-03's `optionalFile` edit (`memory-cassette.ts:48-57`) is adjacent to M43 WP1's throw site `:56` in the same function: hunk-level coordination note for when M43 #211 starts (R2-14)**; M42 regions disjoint (E-6/C-004); #218 landed (zero `src/` changes).
- **Toolchain**: node v22.22.2; pnpm 10.27.0 (`packageManager` pin in `package.json`).
- **Spec-kitty**: CLI 4.0.0rc8 vs project 3.2.5 — `LEGACY_CHARTER_STATE` blocked every doctrine-loading command; project migrated in the clone (working-tree only, uncommitted — the branch keeps the 3.2.5 layout; see `research.md`).
- **Dependencies**: none added → no supply-chain check required.