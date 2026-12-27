# R3 — refutation lens — verdicts on the R2 merged ledger — recording-policy-consistency-01M9PG3K

Lens M44R3, 2026-12-13. Method: every cited file:line in all 22 ledger entries re-opened and re-anchored by this lens on the branch (repo @ `45e0a15`, read-only; `git log`/`rev-list`/`diff` used for counts only). Issues #212 and #211 bodies re-read in full via `gh issue view` (pipe only, no writes). Verdicts: STAND / DOWNGRADE / REFUTE / LABEL-CHANGE per entry.

## Headline result

**Stood: 22 / 22. Downgraded: 0. Refuted: 0. Label-changed: 0.**
All five DECISIONs stand as written (D-01…D-05). All nine FINDs stand. All eight errata stand as tracked. No new spec-unsatisfiability or spec-wrongness found; two strengthening anchors and one refuted candidate are recorded below.

---

## R3 handoff remainders — all four resolved

1. **F-01 remainder (memory.test.ts hard breaks + silent-coverage sites; sop.test.ts)** — all re-anchored, all confirmed:
   - `tests/cassette/memory.test.ts:323-341` ("preserves an unrelated replacement during %s" rollback/stage/lock): :324 first record exit 0, :328 second record with fault injection expecting mechanism-specific stderr (`:330` not-root, `:332-333` lock file, `:335-338` stage backup, `:339-340`). After BD-002 the refusal gate fires first (target exists): exit code coincidentally 2 and the not-root assertion hold, but the lock/stage files are never created → `:332`/`:337` throw ENOENT/undefined → **hard break**, `--force` must be threaded. CONFIRMED.
   - `memory.test.ts:373-388` (cleanup-fault retention): :377 first record, :379 second record expecting `/recorded.*cleanup/i` stderr + exit 0/1 pair (:380-384) + replay equality (:385-387). Refusal pre-empts → stderr mismatch → **hard break**. CONFIRMED.
   - `memory.test.ts:390-408` (normalized endpoint echo): :393 first record, :398 re-record loop expecting `stringContaining("Unsafe cassette content")` (:400), :404-407 permitted re-record exit 1. Refusal pre-empts → **hard break**. CONFIRMED.
   - `memory.test.ts:410-420` (Markdown-row echo): :412 first record, :417 re-record expecting "Unsafe cassette content" (:418) → **hard break**. CONFIRMED.
   - Silent-coverage sites: `memory.test.ts:159-171` (privacy/mid-publication rollback), `:223-248` (preflight it.each, kinds other-suite/wrong-case/orphan/malformed), `:289-301` (foreign-suite refusal), `sop.test.ts:147-156` (SOP privacy-echo abort): each records once (exit 0) then re-records expecting a mechanism-specific exit 2. Post-mission the refusal gate produces exit 2 with different stderr, but every assertion (exit code, snapshot equality, marker absence) still holds → tests **pass while the mechanism they name goes uncovered**; `--force` needed where coverage is to stay. CONFIRMED as silent-coverage, not hard breaks.
   - `sop.test.ts` full-file sweep: the only re-record site is `:147-156`; `:44/:63/:81/:159/:192` are single-record; `:105/:108/:110` (it at :102) fail before publication (endpoint guard `src/cli/index.ts:2533` / usage errors), so `:110` is a first record; `:119/:121/:125` validations fire before the refusal gate (`checkSopPopulation` at `sop-crosslayer-cassette.ts:32`, `validateIds` at `memory-cassette.ts:484`, `validateMemoryCassette` at `:481`). F-01's inventory is complete.
2. **tsconfig (F-04/F-08)** — `tsconfig.json` read in full: compilerOptions carry `strict`, `forceConsistentCasingInFileNames`, `skipLibCheck`; **no** `noUnusedParameters`/`noUnusedLocals`. Both lenses' claim CONFIRMED.
3. **D-01 CLI-path lines** — `src/cli/index.ts:1616-1622` (io.repo branch) and `:1632-1636` (env-endpoint branch) both call `runCrossLayerManifest` with no cassette session and no `liveClient` → the cassette-less live path is reachable exactly as D-01 claims; `rule-survival.ts`'s configuration guard is the residual refuser there. CONFIRMED.
4. **L4 design claims** — no orchestrator pass was available this round; this lens re-anchored every L4-sourced claim instead (D-03, D-04, D-05, F-06, F-07 below) and all held.

---

## DECISION verdicts

### D-01 (sev4, rule-survival third-key-guard scope) — **STAND**
Re-anchored: `src/crosslayer/rule-survival.ts:358` (`@throws` doc), `:366` (`"baseline" in endpoint` branch), `:367-374` (key env undefined/empty → throw "API key environment variable … is not set. … charter directive 5, NFR-005"), `:582-587` (`runBaseline` call in `runRuleSurvival`). Reachability: `manifest-runner.ts:406` (`session?.clients ?? liveBehavioralSource(...)`), `:419-420` (bare endpoint → `runRuleSurvival`), per-case catch `:622-641`. Pinned test `tests/crosslayer/unit/rule-survival.test.ts:833-861` ("credentials check" describe; `rejects.toThrow(/MUSTER_TEST_API_KEY.*not set/i)`; fetch never called). After dropping `manifest-runner.ts:384`, keyless live behavioral cases still refuse — differently worded — so SC-001/done-when-line-2 is satisfied only literally; baseline row 25's residual-risk claim false on this path (E-8 rides with it). The presence-vs-source tension (orch-verify-R1-L1 #1 NOTE) is decision content, correctly framed. Nothing to refute.

### D-02 (sev2, refusal set includes suite index?) — **STAND**
Re-anchored: `memory-cassette.ts:186` (`names = [...ids.map(fileName), indexName]`, every name stat'ed at `:193-195`), `skill-heartbeat-cassette.ts:302` (`checkTargets(this.directory, [...inputs.map(item => fileName(item.id)), indexName])`), `docs/guides/skills-heartbeat-cassettes.md:17` ("If a target case file **or suite index** is already present, use a fresh destination"), ownership loop skip at `memory-cassette.ts:203-204` (add-a-case workflow today). Both existing target sets include the index; docs agree. The decision content (i vs ii) is exactly as recorded.

### D-03 (sev3, helper placement / API / gate order) — **STAND**
Re-anchored: `src/cli/index.ts:177`/`:180` import both cassette modules (helper in index.ts → circular); `src/core/cassette/index.ts:1-4` barrel charter "Spec-agnostic core — imports no adapter code"; `src/core/cassette/errors.ts` exists (M43 WP1 surface, rides D-05); `sop-crosslayer-cassette.ts:7` imports `./memory-cassette.js` (precedent for a `src/cli/` module); caller-forced API: `filesystemOperation` (`memory-cassette.ts:240-246`, code-bearing errors → "Cannot inspect cassette targets") and the `SkillHeartbeatCassette` constructor rewrite (`skill-heartbeat-cassette.ts:303-306`, plain Errors propagate via `:304`) mean the helper must throw a plain Error containing "already exists" (pin `tests/cassette/skills.test.ts:272`); `fileName`/`indexName` duplicated (`memory-cassette.ts:45-46`, `skill-heartbeat-cassette.ts:45-46`). Trap 1: early return `memory-cassette.ts:201` precedes ownership `:203-207`; capped path `prepareCappedBehaveRecording` `:416-418` → `recordTargets(…, undefined, …)` bypasses both → gate must precede `:201` or SC-004 is false for capped behave. Trap 2: legacy uncapped path `index.ts:951`/`:964`/`:969` calls no `recordTargets`; `doBehaveRun`'s only `try` in `:855-975` (`:933-941`) wraps per-case execution (InterruptedBehavioralCase handling), not the cassette writes, so a pre-flight gate in `doBehaveRun` before the case loop is the only safe placement. Trap 3 confirmed against BD-002. Sub-decision ambiguity (uncapped path never had unsafe-directory/aliasing checks) correctly flagged.

### D-04 (sev2, firing-scope asymmetry) — **STAND**
Re-anchored: `skill-heartbeat-cassette.ts:302` — `checkTargets` under `if (!this.replayed)` in the constructor (`:291-307`; `replayed` at `:294` requires `opts.replay === true`) → heartbeat/skills refuse any existing target on **any non-replay** construction, `--record` or not. `memory-cassette.ts:489-497` — `recordTargets` only inside `if (opts.record)` (`:490`, call `:493`) → memory family never refuses on live-non-record. Only refusal pin is `tests/cassette/skills.test.ts:272` (a record run; `:262`'s "Cannot publish" run has a fresh target set — see New Evidence NE-2 — so it pins nothing about live-non-record). FR-003/FR-004/BD-002 are recording-centric; the asymmetry is real and unaddressed by the spec.

### D-05 (sev2, FR-005 wrap convention + M43 collision) — **STAND**
Re-anchored inventory: bare `muster: unexpected error:` — memory construction `index.ts:1046` (outside the try at `:1056-1063`), memory-utilization `:1396-1399` (outside `:1404-1409`), behave capped `:887-889` (no try; uncapped writes `:951`/`:969` even earlier). Wrapped `<layer> manifest run failed:` — crosslayer `:1613`, sop `:2551`, heartbeat/skills `:1701-1703`; second prefix `<layer> adapter run failed:` at `:1060-1062`/`:1408`. `runCli` catch `:3446-3451` (ExecutionError → `muster: <msg>`, else `muster: unexpected error: <msg>`, exit 2 both). M43 collision re-verified from issue #211 WP1 verbatim: "Handle `Invalid cassette JSON` as a proper cassette error … do this **regardless of OQ-6**"; throw site `memory-cassette.ts:56` ("Invalid cassette JSON") re-anchored; issue #211 acceptance line 1 confirms "lands regardless of OQ-6". Spec-text ride-alongs (FR-005 site list must add behave; phrase-level refusal definition; FR-003/FR-004/FR-005 sequenced in one WP) all re-confirmed against the spec text (FR-005 names only memory/memory-utilization; FR-003 says "consistent across layers" undefined at phrase level). The candidate fourth bare site this lens hunted (crosslayer construction `index.ts:1601` outside the try) is **refuted** — see NE-1.

---

## FIND verdicts

### F-01 (sev3, FR-002 test-update scope) — **STAND**
All R3-remainder sites re-anchored (above). Full re-anchored inventory after this lens's sweep of every `--record` site in `tests/cassette/*.test.ts` + `tests/integration/capped-record.test.ts`:
- **Hard breaks**: `crosslayer.test.ts:88` (`forbidden` assertion inverts once FR-001 lets the record proceed), `:93` (re-record exit 0 → refusal), `memory.test.ts:273-274` (double record, both exit 0), `:323-341`, `:373-388`, `:390-408`, `:410-420`; `memory-utilization.test.ts:135-136` (second record → refusal → empty stdout → `JSON.parse("")` throws); `capped-record.test.ts:141` (`expect((await cap(5)).code).toBe(0)` on a re-record → refusal exit 2).
- **Silent coverage** (assertions still pass; named mechanism displaced): `memory.test.ts:159-171`, `:223-248`, `:289-301`; `sop.test.ts:147-156`; `capped-record.test.ts:99-100`, `:135-136` (budget-exhaustion exit-2 coincides with refusal exit-2, inventory unchanged — passes, mechanism swapped).
- **Survivors verified** (no churn): `memory.test.ts:89-151` single-record tests, `:173-185` (symlinks — exit 2 either way), `:250-259` (folding-alias), `:278-287` (late-file), `:344-351` (lock), `:353-371` (validations precede the gate); `heartbeat.test.ts` has **no** re-record site (`:89`, `:139`, `:195` are all first records in fresh directories); `sop.test.ts` single-record tests; `skills.test.ts:247-255` (fresh per iteration), `:236-245` (fails before publication).
- **Pin that must survive**: `skills.test.ts:272` `{exit:2, stdout:"", stderr: stringContaining("already exists")}` + provider uncalled + files unchanged — the helper's refusal message must contain "already exists" and fire before client creation.
Count sanity: ~15 assertions across 5 test files (crosslayer, memory, memory-utilization, skills, capped-record) — matches the ledger's "~15 across 5". Fix (enumerate inventory + `--force` threading in FR-002/plan) stands.

### F-02 (sev3, FR-004 omits `registerSkillHeartbeatCassette`) — **STAND**
Re-anchored: three surfaces — `registerMemoryCassette` (`memory-cassette.ts:26-35`, no `--force` option today) used at `index.ts:2973` (memory), `:2998` (memory-utilization), `:3038` (crosslayer), `:3196` (sop); `registerSkillHeartbeatCassette` (`skill-heartbeat-cassette.ts:24-33`, no `--force`) used at `:3107` (heartbeat), `:3133` (skills); behave inline options `index.ts:2941-2955`. Spec FR-004 (line 46) names only `registerMemoryCassette` + behave inline → heartbeat/skills get no `--force` → their re-record permanently impossible → FR-003/SC-003 violated, NFR-002 unmet for 2 of 7 commands. Omission is in issue #212 WP2's own text (re-read: "with `--force` added to `registerMemoryCassette` and behave's inline options"); spec copies it.

### F-03 (sev3, behave uncapped path has no preflight) — **STAND**
Re-anchored: capped gate `index.ts:887-889` (`opts.record && opts.cassette && budget`); `requestBudget` (`src/cli/request-options.ts:20-22`) returns `undefined` without `--max-requests`/repo budget → default `behave run --record` takes the legacy path: `writeCassetteCase` per case mid-run (`:951`), suite index `suiteId: toAbsolute(manifestPath)` (`:964`) vs `recordSuiteId`'s `layer:sha256` (`memory-cassette.ts:140-147`), `writeCassetteSuiteIndex` (`:969`); no `recordTargets` → no aliasing/unsafe-directory/ownership/transactional publication; `doBehaveRun`'s only `try` in `:855-975` is unrelated to the writes. `tests/integration/capped-record.test.ts:104-145` exercises the capped path exclusively. Fix (row 22 cites both paths; FR-004/SC-004 covers uncapped; new offline test) stands.
### F-04 (sev2, ownership machinery dead after subsumption, no disposition) — **STAND**
Re-anchored: `recordTargets` `memory-cassette.ts:184-209`; early return `:201`; ownership block `:202-207` (`recordedCounts(directory, suiteId)` `:202`, loop `:203-207`, throw `:205`, `loadExchanges(directory, id, false)` `:206`); `"Cassette belongs to another suite"` throw `:76`; alive-on-replay: `recordedCounts` fn `:71-86` via `readMemoryReplay:433`, `loadExchanges` fn `:110-124` via `:441`, `recordSuiteId` `:140-147`; `optionalFile`'s non-replay `readFileSync` branch `:48-50` (after subsumption only the `readReportInputSync` branch at `:433` survives). Grep this round: both dead strings match **only** in `src/` — zero test references. `tsconfig.json` has no unused-parameter/locals flags (see remainder 2). Fix stands.

### F-05 (sev3, unset-key warning placement/channel/gating) — **STAND**
Re-anchored: harness captures stderr only via the io callback (`tests/cassette/crosslayer.test.ts:20-23`); `console.warn` precedent `rule-survival.ts:451` never lands there; warn threading exists (`memory-cassette.ts:532` `finish(warn?)`, `sop-crosslayer-cassette.ts:56`/`:112`, invoked with `io.errLine` at `index.ts:1610`); recording closure `sop-crosslayer-cassette.ts:88-93` (guard `:89`) fires on every non-replay `MemoryCassette` construction (`memory-cassette.ts:485-497`, `source()` at `:495`) — for crosslayer/sop that construction happens inside `enroll`, which runs for live-non-record too, so an ungated warning fires there; conformance grep `tests/behavioral/runner.test.ts:755-768` bans `process.env` outside `client.ts` (exempt at `:763-767`); `client.ts:8-13` doc comment confirms empty-key behavior. Fix stands.

### F-06 (sev2, `--force` surface discipline/help/stale wording) — **STAND**
Re-anchored: validators `memory-cassette.ts:37-43`, `skill-heartbeat-cassette.ts:35-43`, `index.ts:741-751` (`validateCassetteFlags`, ExecutionError messages); pinned assertions `tests/unit/cli.test.ts:504-544` (`toContain("--cassette")` `:508`/`:515`, "mutually exclusive" `:530`, "--record or --replay" `:543`); help tests containment-only: `tests/heartbeat/cli.test.ts:178-182`, `tests/memory-utilization/cli.test.ts:626-635` (`not.toMatch(/--api[-_]?key/i)` — `--force` does not match), `tests/skills/cli.test.ts:295-308`; stale wording `skill-heartbeat-cassette.ts:26` ("record behavioral exchanges to **fresh** cassette targets"); `grep -- "--force" src/` → zero hits. Fix stands.

### F-07 (sev2, user docs describe pre-mission policy) — **STAND**
Re-anchored verbatim: `docs/guides/skills-heartbeat-cassettes.md:17` ("New recordings use exclusive publication. If a target case file or suite index is already present, use a fresh destination."); `docs/guides/cassette-format.md:95-99` (`writeCassetteCase`/`writeCassetteSuiteIndex` overwrite-one-file semantics — true post-mission for the store layer, but reads as CLI policy and goes stale once refusal gates the CLI, incl. the uncapped behave path F-03 targets). Fix stands.

### F-08 (sev2, guard message lies + dead `apiKey` thread) — **STAND**
Re-anchored: `sop-crosslayer-cassette.ts:89` message "Crosslayer recording requires a configured endpoint and API key"; grep: zero test matches (wording free; the `!config` throw pinned by `crosslayer.test.ts:85` still needs one); `resolveApiKey` `manifest-runner.ts:268-275` with stale doc `:263-267` ("Throws if the key is missing…"), sole call `:590`, sole consumer `liveBehavioralSource` `:406`. Fix stands.

### F-09 (sev1, dropped decision provenance) — **STAND**
Issue #212 body re-read: carries verbatim "The alternative grouping (folding the credential finding into M41's OQ-4 docs treatment) was considered and **rejected**: OQ-4 decides endpoint *source* precedence; this decides credential *presence* — different decisions, different homes." and WP1's "keep-and-document leaves the in[consistency]". Spec searched: no OQ-4 mention anywhere; C-001 carries only the first two options' verdicts. Provenance-only sev1 stands.

---

## ERATUM verdicts (tracked — not re-reported as findings)

| ID | Verdict | This lens's re-anchor |
|---|---|---|
| E-1 | STAND | Spec row 19 names five ("behave, skills, sop, memory and heartbeat"); memory-utilization is the omitted sixth non-crosslayer recording command; issue WP1 repeats the five. |
| E-2 | STAND | `recordTargets` spans `memory-cassette.ts:184-209`; `:210` blank; spec row 21 cites "184-210". |
| E-3 | STAND | it-boundaries `:38/:59/:80/:98/:110/:123` confirmed; L60 sits in the it at `:59`, L88 in the it at `:80` — different tests; issue's own mis-map inherited by spec row 23. |
| E-4 | STAND | Spec row 22 maps behave's overwrite to the capped `suiteId=undefined` mechanism only; uncapped path differs (rides F-03). |
| E-5 | STAND (count drift noted) | `git rev-list --count 6ac978a..HEAD` = **15** now vs R2's 14 — the +1 is the mission's own planning commit `45e0a15` (HEAD), which landed after R2 anchored; `git diff --stat 6ac978a..HEAD -- src/` = empty (zero src changes). "…#218 (the only commit since)" remains false; re-verification conclusion survives. |
| E-6 | STAND | Spec line 3 claims "disjoint files" with M42; both edit `src/cli/index.ts` (M44 regions `:887-889/:951/:964/:969/:1046/:1397-1399/:2941-2955` etc. re-anchored; M42 regions `:1341-1351` resolveMemoryUtilizationEndpoint docblock and `:2219-2228` memory behavioral assembly exist as cited) — disjoint **regions**, not files. |
| E-7 | STAND | Issue WP2 verbatim (re-read via pipe): "Uniform refusal *without* a flag is **not recommended** — it breaks the re-record workflow and the tests, **and discards the suite-ownership design outright**." Spec FR-004 (line 46): "is **not an option** — it breaks the re-record workflow and the tests (issue)" — hardened modal + dropped third clause, misquoted. |
| E-8 | STAND | Rides D-01; row 25's residual-risk claim false on the cassette-less live path while `rule-survival.ts:367-374` remains (chain re-anchored under D-01). |

---

## New evidence (both R1 and R2 missed) — none fatal; one candidate refuted, two strengthening

- **NE-1 (candidate REFUTED — does not amend D-05)**: this lens suspected a **fourth** bare `unexpected error:` site — the `CrossLayerCassette` construction at `index.ts:1601` sits outside the try at `:1606-1614`. Refuted by direct evidence: `CrossLayerCassette`'s constructor is thin (`sop-crosslayer-cassette.ts:72-75`); the recording guard fires inside `enroll` (`:88-93`), and `enroll` runs inside `runCrossLayerManifest` (`index.ts:1609`), i.e. **inside** the try → crosslayer recording errors wrap as `crosslayer manifest run failed:`. D-05's "exactly three bare sites" and spec row 24's premise both stand. (Sop likewise lazy-constructs inside `enroll` → wrapped at `:2551`; heartbeat/skills construct inside the try at `:1684` → wrapped at `:1701-1703`.)
- **NE-2 (strengthens F-01/F-04)**: `tests/cassette/skills.test.ts:257-275` — the "Cannot publish" mid-publication rollback at `:262` runs against a directory whose only file is `unrelated.json` (not a target); the target set is fresh, so the post-mission refusal gate does **not** pre-empt it; `:268` (post-`rmSync` record, exit 0) and `:272` (refusal pin) likewise hold with the "already exists" phrasing preserved. The test survives the mission intact; `:272` remains the sole refusal pin, exactly as the ledger claims.
- **NE-3 (strengthens F-01 completeness)**: `tests/cassette/heartbeat.test.ts` contains no re-record site (`:89`, `:139`, `:195` are first records into fresh directories; `:194`'s replay precedes `:195`'s record) → zero churn there; F-01's five-file inventory is complete, not over- or under-scoped. `tests/cassette/memory-utilization.test.ts:135-136` hard break and `tests/integration/capped-record.test.ts:141` hard break fall inside the ledger's already-cited ranges (`:122-137`, `:135-142`).

No evidence found that makes any FR/SC unsatisfiable or that contradicts BD-001/BD-002.

---

## Final count

| Verdict | Count | Entries |
|---|---|---|
| STAND | 22 | D-01…D-05, F-01…F-09, E-1…E-8 |
| DOWNGRADE | 0 | — |
| REFUTE | 0 | — |
| LABEL-CHANGE | 0 | — |

## DECISION list as it stands after refutation

- **D-01** (sev4) — scope of the rule-survival third-key-guard: STAND.
- **D-02** (sev2) — refusal set includes the suite index: STAND.
- **D-03** (sev3) — helper placement/API/gate order: STAND.
- **D-04** (sev2) — firing-scope asymmetry (heartbeat/skills non-replay vs memory record-only): STAND.
- **D-05** (sev2) — FR-005 wrap convention + M43 WP1 collision surface: STAND (inventory unamended; NE-1 refutes the only challenge to it).
