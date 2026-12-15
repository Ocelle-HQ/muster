# R2-Merged — M44 post-plan squad merge round (synthesizer)

Mission: recording-policy-consistency-01M9PG3K (Ocelle-HQ/muster#212). Branch `feat/recording-policy-consistency` @ `82d761f`.
Inputs: R1-L1.md (5 findings), R1-L2.md (5), R1-L3.md (4 FIND + 2 REJ-candidate), R1-L4.md (9) = **25 findings** (the tasking context said 24 with L1:7/L2:4 — the files are authoritative; noted in merge-round notes).
Method: every anchor cited by a finding was re-opened on the branch this round (read-only); two inter-lens conflicts adjudicated on the code. Repo untouched: `git status --porcelain` md5 `b851be925c0cb5ab0c024f9c21c6c765` identical before/after, HEAD `82d761f`, stash empty.

Severity scale used here: sev4 = following the plan as written reds tests / implements wrong behavior; sev3 = inventory/classification/surface gap the tasks phase trips on; sev2 = wording/provenance/anchor precision, no action change; sev1 = nit. Source severities noted per entry where they differ.

## Dedupe verdicts on the tasking's suggested pairs

All three suggested pairs **do not match the actual finding content on re-open — keep separate**; the real merge groups are below.

1. "L1-F4 ≈ L4-F7 (manifest.t anchor nitpick)": L1-4 is the research.md D-01 reachability overstatement (`research.md:23`); L4-7 is the plan.md:74 conformance-grep scope misstatement. Different artifacts and claims → kept separate (R2-08 vs R2-06). The genuine grep-scope triple is **L1-2 + L3-4 + L4-7** → merged into R2-06.
2. "L1-F2 ≈ L4-F2 (mixed-manifest string unbound)": L1-2 is the grep-scope misstatement (merged into R2-06); L4-2 is the unpinned warn-callback thread + omitted `index.ts:1601` surface (R2-10). Different → kept separate.
3. "L1-F5 ≈ L4-F6 (parse variant unbound)": L1-5 is `recordTargets`' unused `suiteId` param (R2-09); L4-6 is the skills wrap-anchor error (R2-13). Different → kept separate. L1-5's genuine pair is **L4-9** → merged into R2-09.

Other true merges: capped-record inventory **L2-01 + L2-02 + L4-5** → R2-02; warning-test unassigned **L2-04 + L3-2 + L4-8** → R2-04; `docs/sop-crosslayer-cassettes.md:17` **L3-1 + L4-1** → R2-05.

## Consolidated ledger

### R2-01 — IC-05's `--force`-threading remedy breaks `memory.test.ts:223-248` and `:289-301`
**sev4 | FIND | sources: L1-1 (sev3); L2's silent-coverage confirmation is compatible (classification right, remedy wrong) | IC-05/IC-03; FR-002, BD-002, F-01/F-04**
Anchors (CONFIRMED): plan.md:104 (remedy "thread `--force`" spans all listed silent sites); `memory.test.ts:223-248` (7 variants; 5 ownership-guard exercises), `:289-301` (foreign-suite re-record); `memory-cassette.ts:202-207` (deleted ownership guard), `:187-200` (aliasing checks that stay), `:493`/`:495` (gate-before-source ordering).
Verified: with `--force` threaded, the displaced ownership mechanism is gone so the run proceeds (exit 0 / tape overwritten) → `:244-246` and `:298-300` fail; without `--force` every assertion at both sites passes verbatim (no message pins; dead-string grep re-verified 0 matches). The remedy stays correct exactly where the displaced mechanism survives the mission: `memory.test.ts:159-171`, `sop.test.ts:147-156`, `capped-record.test.ts:99-100`/`:135-136` (re-derived on the code this round).
**Fix**: reclassify `:289-301` as a survivor/refusal pin and split `:223-248` — thread `--force` only for the `source`/`hardlink` variants (keeps the aliasing guard covered; optional) and leave the five ownership variants untouched, with `--force` threading retained only at the mechanism-surviving sites.

### R2-02 — `capped-record.test.ts` inventory: `:101` and `:139` are hard breaks (and `:142` transitively) missing from IC-05
**sev3 | FIND | sources: L2-01 + L2-02 (sev3) + L4-5 (sev3; its ":139 still passes" claim REFUTED on re-open) | IC-05/IC-03; FR-002, F-01/F-03, BD-002, SC-004/SC-005**
Anchors (CONFIRMED): `tests/integration/capped-record.test.ts:11-21` (hoisted fs mock clears `fault.destination` only inside an intercepted `renameSync`), `:89-101` (`:101` `toHaveBeenCalledTimes(11)` → 8 under refusal), `:135-142` (`:138` refusal pre-empts `renameSync` → `:139` `expect(fault.destination).toBe("")` FAILS; `:141` already listed; `:142` transitive); `memory-cassette.ts:416-418` (capped path → `recordTargets`).
**Fix**: add `:101`/`:139`/`:142` to the hard-break list — or require per-invoke `--force` threading at `:99` and `:135`/`:138`/`:141` (never into the shared `run` helper: `:144`'s `--replay` invoke must not carry `--force`, or the new discipline line throws) — with the contract change recorded in the PR.

### R2-03 — `crosslayer.test.ts:131-132` is a silent-coverage site missing from IC-05
**sev3 | FIND | sources: L2-03 | IC-05/IC-01; F-01, FR-002, BD-002, NFR-003**
Anchors (CONFIRMED): `crosslayer.test.ts:123-132` (re-record with the key value as response content; assertions are exit-2/stdout-""/no-sentinel/snapshot); `sop-crosslayer-cassette.ts:88-93` (source closure), `memory-cassette.ts:493`/`:495`/`:532-540` (gate precedes `source()`; secret check lives in `finish`).
Verified: post-mission without `--force` the refusal gate fires first → all `:132` assertions pass while the secret-echo mechanism is displaced; with `--force` the run proceeds and `finish`'s `containsSecret` throws → mechanism stays covered.
**Fix**: add `crosslayer.test.ts:131-132` to IC-05's silent-coverage list with `--force` threading on the `:131` re-record.

### R2-04 — SC-001's unset-key warning test is assigned to no IC (done-when line 1)
**sev3 | FIND (L4-8's REJ-candidate label overruled — L2-04 and L3-2 independently FIND with mechanism; R3 may still attempt refutation) | sources: L2-04 (sev2) + L3-2 (sev3) + L4-8 (sev4 REJ) | IC-01/IC-05; SC-001, FR-001, done-when line 1, F-05, NFR-004**
Anchors (CONFIRMED): plan.md:70-74 (IC-01 pins the warning mechanics but assigns no test), plan.md:106 (IC-05's only new test = uncapped-behave refusal), `crosslayer.test.ts:20-23` (io-callback capture harness — `console.warn` not capturable), `crosslayer.test.ts:85-96` (deliberate-update sequence, natural home).
Verified: the P2 probe produces spike evidence, not a durable test; the tasks phase builds test work from IC-05 → done-when line 1 can drop silently.
**Fix**: add one bullet to IC-01 or IC-05: new offline test — crosslayer `--record` with the key env unset → exit 0 + the warning present in captured stderr via `io.errLine` (NFR-004-compatible, rides IC-01's warn thread).

### R2-05 — IC-06 surface list misses `docs/sop-crosslayer-cassettes.md:17`, which states the pre-mission credential policy as fact
**sev3 | FIND | sources: L3-1 (sev2) + L4-1 (sev3) | IC-06/IC-01; FR-001, FR-003 docs clause, SC-001, BD-003, BD-004, F-06/F-07**
Anchors (CONFIRMED): `docs/sop-crosslayer-cassettes.md:15-18` — verbatim "Use a fresh destination for each suite." and "Crosslayer requires the selected API-key variable during recording."; plan.md:112 and :58-59 (surfaces list only the heartbeat/skills guide + `cassette-format.md`).
Verified: the key-requirement sentence goes false under FR-001/BD-003 (recording becomes endpoint-only + warning); the fresh-destination sentence goes stale under BD-004 refusal + `--force`.
**Fix**: add `docs/sop-crosslayer-cassettes.md:17` to IC-06's affected surfaces — drop/reword the credential sentence and the fresh-destination sentence to the refuse-unless-`--force` policy, written together with the refusal message per F-07's pairing rule.

### R2-06 — plan.md:74's conformance-grep claim is false (grep scope is `src/core/behavioral/` only) and self-contradictory with IC-01's own design
**sev2 | FIND | sources: L1-2 (sev4) + L3-4 (sev1) + L4-7 (sev4) | IC-01; FR-001, SC-001, F-05, NFR-003**
Anchors (CONFIRMED): plan.md:74; `tests/behavioral/runner.test.ts:755-770` (`behavioralDir` = `src/core/behavioral/` at :756; `client.ts` exempt :763-767); CLI precedent reads `sop-crosslayer-cassette.ts:89`/`:91`, `memory-cassette.ts:538`, `index.ts:3166-3167` (plus many more in `index.ts`).
Verified: the ban never reaches `src/cli/`; the same IC also specifies "the warning reads `process.env` directly in the closure" — internally contradictory; design unaffected, wording must not mislead the tasks phase.
**Fix**: reword to "the conformance grep bans `process.env` within `src/core/behavioral/` only (exempt `client.ts`); the CLI-seam env read is outside its scope and intended (precedent `sop-crosslayer-cassette.ts:89`)."

### R2-07 — IC-01's F-08 deletion list under-enumerates the `apiKey` parameter thread
**sev2 | FIND | sources: L1-3 (sev4) | IC-01; FR-001, F-08**
Anchors (CONFIRMED): `manifest-runner.ts:590` (sole `resolveApiKey` call) → `:616` (`dispatchCase(..., apiKey, ...)`) → `:664` (wrapper param) → `:675` (`runBehavioralCase(..., apiKey, ...)`) → `:400` (param) → `:406` (consumer); plan names only the ends (`:590`, `:406`) plus stale doc `:263-267`.
Verified: `tsconfig.json` carries no `noUnused*` flags (grep count 0), so a missed intermediate compiles — residual dead parameter risk only.
**Fix**: extend IC-01's deletion list to `manifest-runner.ts:616`/`:664`/`:675` (parameter removal through the dispatch wrapper chain).

### R2-08 — research.md's D-01 "reachable exactly as claimed" overstates the rule-survival guard's live-path reach
**sev2 | FIND (provenance note only — BD-003 drop-list action and the deliberate test update stand) | sources: L1-4 | IC-01; BD-003, D-01, FR-001**
Anchors (CONFIRMED): `research.md:23` (claim verbatim); `index.ts:1616-1622`/`:1632-1636` (cassette-less live paths, `:1619` passes `liveClient`); `manifest-runner.ts:382-385` (`!apiKey` pre-filter) / `:406-407` / `:419-421`; `rule-survival.ts:366` (`"baseline" in endpoint` early return) / `:368-374` (guard); `rule-survival.test.ts:833-861` (direct-call pin).
Verified: on the live paths the guard is shadowed (pre-filtered before `runRuleSurvival`, or the early return takes it); reachable only via direct unit calls — exactly what the deliberate update covers.
**Fix**: amend the research.md line to "path reaches `runRuleSurvival`; the guard itself is shadowed by the `:384` pre-filter on that path and fires only on direct calls (unit-pinned)".

### R2-09 — IC-03's dead-code delete is silent on `recordTargets`' own now-unused `suiteId` parameter (while deleting the analogous `expectedSuite` param)
**sev2 | FIND (L4-9's "likely REJ as a nit" label overruled — the plan's own asymmetry makes this a tasks-phase trip; fix is one line) | sources: L1-5 (sev4) + L4-9 (sev4 REJ) | IC-03; F-04, BD-002, FR-004**
Anchors (CONFIRMED): `memory-cassette.ts:184` (`recordTargets(directory, ids, suiteId, manifest)`), `:201` (early return, deleted), `:202-207` (ownership block, deleted), `:418` (passes `undefined`), `:493` (passes `suiteId`); plan.md:88 (deletes `expectedSuite` + `:76` throw, silent on `suiteId`); `tsconfig.json` no unused flags.
**Fix**: pin deletion of `recordTargets`' `suiteId` parameter and both call-site arguments in IC-03's list, or record a deliberate keep.

### R2-10 — IC-01 leaves the warn-callback thread mechanism unpinned and omits `index.ts:1601` from its surfaces and the region map
**sev3 | FIND | sources: L4-2 | IC-01/IC-03; FR-001, SC-001, F-05, C-004**
Anchors (CONFIRMED): `sop-crosslayer-cassette.ts:72-75` (ctor params `(opts, manifest, clientFactory)` — no warn channel); `index.ts:1601` (sole `new CrossLayerCassette` site; outside the `:1606-1614` try, ctor trivial → NE-1 unaffected); plan.md:70-74 (pins channel `io.errLine` but not the mechanism) and :44 (region map lists index.ts under IC-03/IC-04 only).
Verified: the enroll closure can only receive the callback via the ctor; the alternative thread through `MemoryCassetteOptions` would put IC-01 inside IC-03's heavily-rewritten file — the ctor-param choice keeps IC-01/IC-03 file overlap nil.
**Fix**: pin the thread in IC-01 (warn param on the `CrossLayerCassette` constructor, `io.errLine` passed at `index.ts:1601`), add `:1601` to IC-01's affected surfaces and the plan's `index.ts` region map.

### R2-11 — IC-03 does not pin the uncapped pre-flight gate's error type; a plain Error there is a fresh bare `unexpected error:` site (FR-005 regression on the mission's own new path)
**sev3 | FIND | sources: L4-3 | IC-03/IC-04; FR-003, FR-004, FR-005, SC-003, SC-004, BD-005, F-03**
Anchors (CONFIRMED): `index.ts:741-751` (`validateCassetteFlags` — every message `ExecutionError("behave run: …")`), `:857`/`:3309` (both call sites), `:884-888` (placement window after `budget`), `:919` (case loop), `:3446-3451` (`runCli` catch → `muster: unexpected error:` at :3449); plan.md:88 (pre-flight placement pinned, error class not).
Verified: IC-04's wrap inventory is exactly three sites and does not cover new pre-flight code; capped-excluded vs double-gate also unpinned (capped stays on the `recordTargets` gate `memory-cassette.ts:416-418`).
**Fix**: pin in IC-03 that the pre-flight throws `ExecutionError("behave run: …")` per the `validateCassetteFlags` convention, and pick capped-excluded or double-gated explicitly.

### R2-12 — F-06's "identical discipline line across all three validators" is ambiguous against behave's `behave run: ` prefix convention
**sev3 | FIND | sources: L4-4 | IC-02/IC-03; FR-003, NFR-002, SC-003, F-06**
Anchors (CONFIRMED): `index.ts:741-751` (prefixed), `memory-cassette.ts:37-43` + `skill-heartbeat-cassette.ts:35-43` (unprefixed plain Errors); `spec.md:49` (FR-003: "per-command prefix follows the existing wrapping convention … not one identical full line"; discipline choice "is a plan decision"); `tests/unit/cli.test.ts:504-544` (`toContain` on existing phrases, no `--force` anywhere → pinned messages stay green either way).
Verified: a literally identical line breaks behave's in-function convention; a prefixed behave variant is not "identical" — the plan must choose and pin.
**Fix**: pin the exact line text and the behave variant's prefix in IC-02 (e.g. `--force is meaningful only with --record` vs `behave run: --force is meaningful only with --record`).

### R2-13 — IC-04's wrap anchor "heartbeat/skills `:1701-1703`" is heartbeat-only; the skills wrap sites are elsewhere
**sev2 | FIND | sources: L4-6 (sev4) | IC-04; FR-005, BD-006, NE-1**
Anchors (CONFIRMED): `index.ts:1701-1703` (`heartbeat manifest run failed:` — no `skills manifest run failed:` exists in the file); skills wraps at `:2328-2329` (unprefixed `ExecutionError(errorMessage(error))` around cassette construction), validator `:2309-2310`, finish `:2378-2379`.
Verified: the claim (skills already wrapped, stays as-is) is true; only the anchor is wrong.
**Fix**: cite skills `:2328-2329` (+ `:2309-2310`) separately in IC-04's wrapped-commands list.

### R2-14 — IC-03's `optionalFile` edit is adjacent to M43 WP1's throw site in the same function; the coordination trigger understates it
**sev2 | FIND | sources: L2-05 | IC-03/IC-04; F-04, C-003, BD-006, D-05, E-6**
Anchors (CONFIRMED): `memory-cassette.ts:48-57` (`optionalFile` spans both; M43 WP1's `catch { throw new Error("Invalid cassette JSON"); }` sits at `:56`, verbatim); plan.md:88 (delete list includes `optionalFile`'s `:48-50` branch) and :148 (Pins: "M43 #211 not started (C-003: no coordination today)").
Verified: no present collision (M43 not started); future hunk-level conflict in `optionalFile` when M43 lands is unstated.
**Fix**: one line in plan Pins (or IC-03 risks): IC-03's `optionalFile` edit (`:48-57`) is adjacent to M43 WP1's `:56` site in the same function — hunk-level coordination note for when M43 #211 starts.

### R2-15 — BD-004's add-a-case `--force` documentation clause has no named memory-family surface
**sev3 | FIND | sources: L3-3 | IC-06/IC-03; BD-004, FR-003, SC-003, D-02**
Anchors (CONFIRMED): plan.md:111-112 (IC-06 cites BD-004; surfaces = heartbeat/skills guide + optional `cassette-format.md:95-99`); `docs/memory-cassettes.md:17` (only "choose a separate output directory" — no ownership/add-a-case text); `cassette-format.md:95-99` (store-level overwrite semantics, stays true post-mission).
**Fix**: name the surface in IC-06 — extend `docs/memory-cassettes.md:17`'s recording paragraph (or promote the `cassette-format.md:95-99` note from optional) with the refusal-set-includes-index + add-a-case-needs-`--force` sentence.

### R2-16 — Scope-exceedance flag on IC-02's `fileName`/`indexName` single-sourcing should be REJECTED (within delegated D-03 authority)
**sev1 | REJ-candidate | sources: L3-5 | IC-02; FR-004/D-03, NFR-001/C-002**
Anchors (CONFIRMED): plan.md:80 (single-source item); duplication anchors `memory-cassette.ts:45-46` / `skill-heartbeat-cassette.ts:45-46` (identical, verified); spec.md:50 (D-03 delegates module/API/gate-order to the plan; single-sourcing changes no behavior, core stays byte-unchanged).
**Fix**: none — record the refutation; do not propagate a scope-exceedance flag on this item.

### R2-17 — "BD-001 not carried into the plan" flag should be REJECTED (process decision, no implementation surface)
**sev1 | REJ-candidate | sources: L3-6 | plan.md:116-137 (Carried-to-plan remit is D/F/E/NE)**
Anchors: plan side CONFIRMED (full plan read; Summary references wave 2 of programme #204); DM decision-file presence ANCHORED-R1 (L3 verified all six BD files + `decisions/DM-01M9PGH25ZRGMVCF41GHFR73HT.md`; not re-opened this round).
**Fix**: none — at most a one-line acknowledgment in the plan would silence the flag.

## Merge-round notes (verified vs carried)

**Verified this round (re-opened on HEAD `82d761f`)**: every source anchor cited by any finding — `memory-cassette.ts` `:18-24/:26-35/:37-43/:45-46/:48-57/:56/:71-86/:76/:184-209/:187-200/:201/:202-207/:240-246/:416-418/:481-497/:493/:495/:532/:538`; `skill-heartbeat-cassette.ts` `:24-33/:26/:35-43/:45-46/:291-307/:302/:303-306`; `sop-crosslayer-cassette.ts` `:72-75/:80-93/:89/:91`; `manifest-runner.ts` `:263-275/:382-385/:400-407/:419-421/:590/:616/:664/:675`; `rule-survival.ts` `:358/:366-374/:451/:582-587`; `index.ts` `:177-180/:741-751/:850-890/:919/:951/:962-971/:1044-1063/:1394-1409/:1599-1614/:1616-1622/:1632-1636/:1701-1703/:2309-2310/:2326-2329/:2378-2379/:2549-2551/:2941-2955/:2973/:2998/:3038/:3107/:3133/:3196/:3309/:3444-3452` (registration call-sites exact: `:2973/:2998/:3038/:3107/:3133/:3196`); tests — `capped-record.test.ts:11-21/:80-146`, `crosslayer.test.ts:20-23/:59/:80-96/:123-133`, `memory.test.ts:159-171/:223-248/:273-275/:289-301`, `memory-utilization.test.ts:130-137`, `sop.test.ts:147-156`, `skills.test.ts:15-30/:260-275`, `cli.test.ts:504-523`, `rule-survival.test.ts:833-846`, `heartbeat.test.ts:89/:139/:195`, `runner.test.ts:753-770`; docs — `sop-crosslayer-cassettes.md:15-18`, `skills-heartbeat-cassettes.md:16-18`, `cassette-format.md:95-99`, `memory-cassettes.md:16-18`; `tsconfig.json` (0 `noUnused` matches); dead-string grep (0 matches in `tests/`); plan.md whole; `research.md:22-23`; `spec.md` FR-001…FR-004 rows + done-when lines.

**Adjudications on the code**: (a) `capped-record.test.ts:139` — L2-02's hard-break analysis wins; L4-5(b)'s ":138/:139 still pass" is refuted (the fault clears only inside an intercepted `renameSync` that refusal pre-empts). (b) L4-8's REJ label on the SC-001 warning test overruled → R2-04 FIND (two independent lenses with mechanism). (c) L4-9's REJ label on the `suiteId` param overruled → R2-09 FIND-sev2 (trivial pin, prevents module divergence). (d) L1-1 vs L2's "silent-coverage confirmed": compatible — classification holds, remedy does not (R2-01).

**Carried ANCHORED-R1 (not re-opened this round)**: `heartbeat.test.ts` full NE-3 sweep argument (L2); help-tests `toContain` immunity for `--force` (L1/L2); spec done-when ↔ issue #212 verbatim comparison and DM-file presence (L3); full M42/M43/M40 region-disjointness sweeps (L2/L4 — M44-side regions re-verified here); R3-ledger internals.

**R1 anchor slips found during merge (substance holds; propagate corrected line numbers only)**: L1's "ctor `:39-42` only sets replay" → the trivial `CrossLayerCassette` ctor is `sop-crosslayer-cassette.ts:72-75` (`:39-42` is enroll-population code); L1's "aliasing guard `:187-199`" / L2's "alias loop `:192-199`" → folding check `:187-189`, alias loop `:193-200`; L1's "capped publish `:887-889`, sole caller `:888`" → publish expression `index.ts:886-888`, call at `:887`; L2's "`new MemoryCassette` (:86)" in `sop-crosslayer-cassette.ts` → `:88`.

**No DECISION entries**: every finding is fixable as plan/research text within delegated authority (the pre-flight capped-exclusion choice and the discipline-line text are plan decisions per FR-003 "is a plan decision" and the D-03 sub-delegation); nothing requires an owner/binder decision, and no bound decision is relitigated.

**Input-count discrepancy**: tasking context said 24 findings (L1:7, L2:4); the R1 files contain 25 (L1:5, L2:5, L3:4+2, L4:9). Files are authoritative; ledger covers all 25 (23 after the four merges above + 2 REJ-candidates kept).

## Do-not-propagate items

1. **spec.md FR-002's silent-coverage list** (`memory.test.ts:223-248/:289-301` "needing `--force`") is spec-bound text — R2-01's reclassification lands in plan IC-05 only; spec.md is the frozen baseline, do not edit it; record the reclassification in the PR.
2. **R3's count-sanity parenthetical** naming "skills" among the five churn files (skills.test.ts contributes the surviving pin only; `sop.test.ts:147-156` is the true fifth churn file) — the plan's own IC-05 enumeration is correct; do not propagate the parenthetical.
3. **L4-5(b)'s classification** of `capped-record.test.ts:137-139` as silent coverage / ":139 still passes" — refuted on re-open; propagate R2-02's hard-break treatment instead.
4. **The R1 line-number slips** listed in merge-round notes — propagate corrected anchors only, never the slipped ones.
5. **Scope-exceedance flags** on the `fileName`/`indexName` single-sourcing (R2-16) and **"BD-001 not carried"** gaps (R2-17) — both REJ; not plan gaps.
6. **research.md's "reachable exactly as claimed" wording** (R2-08) — amend the research.md line as provenance; do not propagate any change to BD-003's drop-list action.
7. **L4-8/L4-9's REJ-candidate labels** — overruled by R2-04/R2-09's FIND treatment; do not propagate as "no action".