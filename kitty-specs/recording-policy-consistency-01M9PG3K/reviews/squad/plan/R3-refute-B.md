# R3-refute-B — M44 post-plan squad, refutation round (Refuter B)

Mission: recording-policy-consistency-01M9PG3K (Ocelle-HQ/muster#212). Branch `feat/recording-policy-consistency` @ `82d761f` (verified: `git rev-parse HEAD` = `82d761f3ac1e97ba3c65877d026073007c779c31`, branch confirmed).
Scope: all sev3-and-below rows of R2-merged.md — R2-02…R2-15 (14 rows). Excluded per tasking: R2-01 (sev4, Refuter A) and the 2 REJ-candidate rows R2-16/R2-17 (Refuter A).
Method: every anchor cited by each row was re-opened on the branch this round (read-only); mechanisms re-derived independently (chat-call counts, gate ordering, grep scope, call-site counts). Default-refuted rule applied: a row survives only if its evidence re-anchors. Repo untouched: `git status --porcelain` md5 `b851be925c0cb5ab0c024f9c21c6c765` identical before/after.

## Verdict table

| Row | Sev | Verdict | Anchors re-anchored | Note |
|---|---|---|---|---|
| R2-02 | sev3 | **STAND** | all 11 confirmed | `:101`/`:139` hard breaks absent from plan.md:104 lists; `:142` transitive; remedy caution (`:144`) valid |
| R2-03 | sev3 | **STAND** | all 7 confirmed | refusal gate precedes `source()`; secret check in `finish` displaced; silent site missing from IC-05 |
| R2-04 | sev3 | **STAND** | all 6 confirmed | SC-001/done-when-line-1 warning test assigned to no IC; P2 probe is spike evidence only |
| R2-05 | sev3 | **STAND** | all 3 confirmed | both verbatim sentences at `docs/sop-crosslayer-cassettes.md:17`; absent from plan surfaces |
| R2-06 | sev2 | **STAND** | all 5 confirmed | grep scans `src/core/behavioral/` only; plan.md:74 claim false + self-contradictory with plan.md:72 |
| R2-07 | sev2 | **STAND** | all 8 confirmed | intermediate param thread `:616/:664/:675/:400` unnamed by plan.md:72; no `noUnused*` flags |
| R2-08 | sev2 | **STAND** | all 9 confirmed | guard shadowed on live paths; reachable only via direct unit call; provenance-only amendment |
| R2-09 | sev2 | **STAND** | all 7 confirmed | `recordTargets` `suiteId` param becomes unused; plan.md:88 silent on it |
| R2-10 | sev3 | **STAND** | all 4 confirmed | ctor has no warn channel; `:1601` outside try; mechanism unpinned; region map omits IC-01 |
| R2-11 | sev3 | **STAND** | all 8 confirmed | placement pinned, error class not; exactly 2 call sites (grep-verified); capped-exclusion unpinned |
| R2-12 | sev3 | **STAND** | all 6 confirmed | identical-line vs `behave run: ` prefix tension real; validator pins green either way |
| R2-13 | sev2 | **STAND** | all 5 confirmed | no "skills manifest run failed" in file (grep = 0); skills wraps at `:2328-2329`/`:2309-2310`/`:2378-2379` |
| R2-14 | sev2 | **STAND** | all 4 confirmed | `optionalFile` `:48-57` spans both edits; `:56` verbatim M43 site; Pins silent on adjacency |
| R2-15 | sev3 | **STAND** | all 3 confirmed | `docs/memory-cassettes.md:17` has no add-a-case/ownership text; absent from IC-06 surfaces |

**Counts: 14 adjudicated — 14 STAND, 0 DOWNGRADE, 0 REFUTE. New findings (R3-Nn): 0.**

## Per-row notes

### R2-02 — capped-record inventory (`:101`, `:139` hard breaks; `:142` transitive) — STAND, sev3
Re-anchored `tests/integration/capped-record.test.ts`: `:11-21` hoisted `fault` mock clears `fault.destination` **only** inside the intercepted `renameSync` (`:15-16`); `:80-102` test — `cmd` (`:82`) = `memory run … --behavioral --record --cassette <dir>`; `:89` invoke(3) → exit 2 (budget); `:92` invoke(5) commits the tape; `:99-100` re-record (exit 2 + inventory unchanged); `:101` `toHaveBeenCalledTimes(11)`; `:135-142` — `:135` cap(3) exit 2, `:137` fault set, `:138` cap(5), `:139` `expect(fault.destination).toBe("")`, `:141` cap(5) exit 0, `:142` case-0 changed, `:144` `--replay` invoke through the shared `run` helper. `memory-cassette.ts:416-418` confirmed (capped path → `recordTargets`, `:418` passes `undefined`).
Re-derivation: under the BD-002 refusal the re-record at `:99` is refused before client creation → chat stays at 8 ≠ 11 → `:101` fails; at `:138` the refusal pre-empts `renameSync` so `fault.destination` is never cleared → `:139` fails; `:141` already listed; `:142` fails transitively. plan.md:104 lists only `capped-record.test.ts:141` as a hard break and `:99-100`/`:135-136` as silent-coverage for this file — `:101`/`:139`/`:142` are in no list. The `--force` threading caution holds: threading into the shared `run` helper would put `--force` on the `:144` `--replay` invoke, where the new discipline line (F-06) would throw.

### R2-03 — crosslayer.test.ts:131-132 silent-coverage site missing — STAND, sev3
Re-anchored `tests/cassette/crosslayer.test.ts:20-23` (the `cli()` helper captures stderr **only** through `runCli`'s `err` callback), `:123-132` (`:127` first record exit 0 into a fresh tape; `:129-130` snapshot; `:131` re-record with the key value as response content; `:132` exit 2 / stdout "" / no-sentinel / snapshot-equal assertions), `src/cli/sop-crosslayer-cassette.ts:88-93` (source closure; `:89` key guard; `:91` `process.env` read), `src/cli/memory-cassette.ts:493` (`recordTargets` call precedes `:495` `source()`), `:532-540` (`:538` forbidden list includes `process.env[apiKeyEnv]`; `:539` `containsSecret` throw lives in `finish`).
Re-derivation: post-mission without `--force` the refusal gate inside `recordTargets` fires before `source()` and before `finish`'s secret check → all `:132` assertions pass while the secret-echo mechanism is displaced; with `--force` threaded on `:131` the run proceeds and `finish` throws → mechanism stays covered. plan.md:104's silent-coverage list (memory `:159-171`/`:223-248`/`:289-301`, sop `:147-156`, capped `:99-100`/`:135-136`) omits this site.

### R2-04 — SC-001 unset-key warning test assigned to no IC — STAND, sev3
Re-anchored plan.md:70-74 (IC-01's pins are `crosslayer.test.ts:85` (`!config` throw survives), `:85-96` sequence, `rule-survival.test.ts:833-861` — all deliberate updates; no new test assigned), plan.md:106 (IC-05's only new test = uncapped-behave refusal red-first), `crosslayer.test.ts:20-23` (io-callback capture; `console.warn` uncapturable), `:85-96` (deliberate-update sequence), spec.md:77 (SC-001: warning "covered by a test (via the threaded io.errLine callback — console.warn is not capturable)"), spec.md:89 (done-when line 1: "the unset-key stderr warning is covered by a test").
Re-derivation: the P2 probe yields spike evidence recorded in research.md, not a durable suite test; no IC bullet assigns the warning test; the tasks phase builds test work from IC-05 → done-when line 1 can drop silently. The proposed fix (one bullet in IC-01 or IC-05: offline crosslayer `--record` with key env unset → exit 0 + warning in `io.errLine` capture) is NFR-004-compatible and rides IC-01's warn thread.

### R2-05 — IC-06 misses docs/sop-crosslayer-cassettes.md:17 — STAND, sev3
Re-anchored `docs/sop-crosslayer-cassettes.md:15-18`: verbatim "Use a fresh destination for each suite." and "Crosslayer requires the selected API-key variable during recording."; plan.md:58-59 and :112 (surfaces = `docs/guides/skills-heartbeat-cassettes.md:17` + optional `docs/guides/cassette-format.md:95-99` + `--force` help constant — the SOP doc is absent).
Re-derivation: the key-requirement sentence goes false under FR-001/BD-003 (endpoint-only + warning); the fresh-destination sentence goes stale under BD-004 refusal + `--force`. Both are operator-facing policy statements stated as fact.

### R2-06 — plan.md:74 conformance-grep claim false + self-contradictory — STAND, sev2
Re-anchored plan.md:74 (claim verbatim: "`process.env` outside `client.ts` is banned by the conformance grep (`tests/behavioral/runner.test.ts:755-768`, exempt `:763-767`) — the CLI-seam read must comply"), plan.md:72 (IC-01 itself: "the warning reads `process.env` directly in the closure, independent"), `tests/behavioral/runner.test.ts:755-769` (`:756` `behavioralDir` = `src/core/behavioral/`; `:757` readdirSync filter over that dir only; `:763-767` `client.ts` exemption; `:766` the assertion), CLI precedents `sop-crosslayer-cassette.ts:89`/`:91`, `memory-cassette.ts:538`, `index.ts:3166-3167`.
Re-derivation: the grep never scans `src/cli/` → the ban cannot reach the CLI-seam read; the claim is false as stated and contradicts IC-01's own design. Wording fix only; design unaffected.

### R2-07 — IC-01 deletion list under-enumerates the apiKey param thread — STAND, sev2
Re-anchored `src/crosslayer/manifest-runner.ts`: `:590` (sole `resolveApiKey` call), `:616` (`dispatchCase(c, manifest, apiKey, …)`), `:664` (`dispatchCase` param), `:675` (`runBehavioralCase(c, manifest, apiKey, …)`), `:400` (`runBehavioralCase` param), `:406` (consumer `liveBehavioralSource(manifest.endpoint, apiKey)`), `:263-267` (stale docstring), `:268-275` (`resolveApiKey`); plan.md:72 names only the ends (`:590`, `:406`, doc `:263-267`); `tsconfig.json` grep for `noUnused` = 0 matches (missed intermediates compile; residual dead-parameter risk).
Fix as stated: extend IC-01's deletion list to `:616`/`:664`/`:675` (and the `:400` param).

### R2-08 — research.md D-01 reachability overstatement — STAND, sev2 (provenance only)
Re-anchored research.md:23 (claim verbatim), `index.ts:1616-1622` (cassette-less `io.repo` path; `:1619` passes `liveClient`), `:1632-1636` (env path; `:1622` `budget ? {budget, liveClient} : {}`), `manifest-runner.ts:382-385` (`:384` `!apiKey` pre-filter), `:406-407`, `:419-421` (`:419` `!("baseline" in execution)` gates `liveClient`; `:420` `runRuleSurvival`), `rule-survival.ts:366` (`"baseline" in endpoint` early return), `:368-374` (guard), `rule-survival.test.ts:833-861` (direct-call pin, `:855` calls `runRuleSurvival` with the endpoint object).
Re-derivation: on the live paths the guard is shadowed — apiKey unset is pre-filtered at `:384` before `runRuleSurvival`; apiKey set passes the guard; when `liveClient` is present the `{baseline,treatment}` wrapper takes the `:366` early return. Reachable only via direct unit calls — exactly what the deliberate BD-003 update covers. **Reinforcing new evidence** (see New-evidence §): research.md:23's "no `liveClient`" clause is also inaccurate (`:1619` always passes it; `:1622` passes it under budget) — strengthens, not weakens, the amendment. BD-003's drop-list action and the deliberate test update stand untouched.

### R2-09 — IC-03 silent on recordTargets' now-unused suiteId param — STAND, sev2
Re-anchored `memory-cassette.ts:184` (signature `recordTargets(directory, ids, suiteId, manifest)`), `:201` (early return), `:202-207` (ownership block — `suiteId` is referenced **only** at `:201-202`), `:418` (passes `undefined`), `:493` (passes `suiteId`); plan.md:88 deletes `expectedSuite` param + `:76` throw (the `recordedCounts` param) and is silent on `recordTargets`' own `suiteId` param; `tsconfig.json` carries no unused-parameter/locals flags. After the deletions the param is dead at both call sites — one-line pin in IC-03's list (or deliberate keep).

### R2-10 — warn-callback thread mechanism unpinned; index.ts:1601 omitted — STAND, sev3
Re-anchored `sop-crosslayer-cassette.ts:72-75` (ctor params `(opts, manifest, clientFactory)`; body `:74` trivial — no warn channel), `index.ts:1601` (grep: **sole** `new CrossLayerCassette` site; sits outside the `:1606-1614` try; ctor trivial → NE-1 unaffected), plan.md:70-74 (channel `io.errLine` pinned, mechanism not; precedent `finish(warn?)` `memory-cassette.ts:532` invoked `index.ts:1610` — both confirmed), plan.md:44 (region map lists `index.ts` under IC-03/IC-04 only — no IC-01 entry for `:1601`).
Re-derivation: the enroll closure can receive the callback only via the constructor; pinning the ctor-param thread keeps IC-01/IC-03 file overlap nil (the `MemoryCassetteOptions` alternative would put IC-01 inside IC-03's rewritten file). Fix as stated: pin the thread + add `:1601` to IC-01's surfaces and the region map.

### R2-11 — IC-03 pre-flight error type unpinned — STAND, sev3
Re-anchored `index.ts:741-751` (`validateCassetteFlags` — all three messages `ExecutionError("behave run: …")`), `:857` + `:3309` (grep-verified: **exactly** two call sites), `:884-888` (placement window after `budget`), `:919` (case loop), `:3446-3451` (`runCli` catch; `:3449` `muster: unexpected error:`), plan.md:88 (pre-flight placement pinned — "before the case loop … the only safe placement" — error class absent; capped-excluded-vs-double-gated choice absent: the line names both the capped `prepareCappedBehaveRecording :416-418` surface and the uncapped pre-flight without saying whether the pre-flight excludes capped), plan IC-04 (wrap inventory exactly `:1046`/`:1396-1399`/`:887-889` — new pre-flight code not covered).
Re-derivation: a plain Error from the pre-flight lands at `:3449` as a fresh bare `unexpected error:` site — an FR-005 regression on the mission's own new path. Fix as stated: pin `ExecutionError("behave run: …")` per the `validateCassetteFlags` convention + pick capped-excluded or double-gated explicitly.

### R2-12 — F-06 "identical discipline line" ambiguous vs behave prefix — STAND, sev3
Re-anchored `index.ts:741-751` (prefixed `behave run: `), `memory-cassette.ts:37-43` + `skill-heartbeat-cassette.ts:35-43` (unprefixed plain Errors), spec.md:49 (FR-003: refusal phrase "not one identical full line"; discipline choice "is a plan decision"), plan.md:80 (discipline line "as a NEW identical line across all three validators"), `tests/unit/cli.test.ts:504-544` (`toContain` on existing phrases; grep `--force` in the file = 0 matches → pinned messages stay green either way).
Re-derivation: a literally identical line breaks behave's in-function prefix convention; a prefixed behave variant is not "identical". The plan must choose and pin exact text — the fix's example pair (`--force is meaningful only with --record` vs `behave run: --force is meaningful only with --record`) is the minimal disambiguation. Severity stands at sev3: the choice changes user-visible message text and future test pins, not just wording.

### R2-13 — IC-04 wrap anchor heartbeat-only — STAND, sev2
Re-anchored `index.ts:1701-1703` (`heartbeat manifest run failed:`); grep `skills manifest run failed` = 0 matches in the file; skills wraps at `:2328-2329` (unprefixed `ExecutionError(errorMessage(error))` around the ctor block `:2324-2330`), validator `:2309-2310`, finish `:2378-2379`. The claim (skills already wrapped, stays as-is) is true; only IC-04's anchor is wrong. Fix as stated: cite skills `:2328-2329` (+ `:2309-2310`) separately.

### R2-14 — optionalFile / M43 WP1 adjacency unstated — STAND, sev2
Re-anchored `memory-cassette.ts:48-57` (`optionalFile` spans both edits; `:56` `catch { throw new Error("Invalid cassette JSON"); }` verbatim — M43 WP1's site), plan.md:88 (delete list includes `optionalFile`'s `:48-50` `readFileSync` branch), plan.md:148 (Pins: "M43 #211 not started (C-003: no coordination today)").
Re-derivation: no present collision; future hunk-level conflict when M43 lands is unstated. One-line Pins/risk note is the proportionate fix.

### R2-15 — BD-004 add-a-case doc clause has no memory-family surface — STAND, sev3
Re-anchored plan.md:111-112 (IC-06 cites BD-004; surfaces = `docs/guides/skills-heartbeat-cassettes.md:17` + optional `docs/guides/cassette-format.md:95-99` + help constant), `docs/memory-cassettes.md:17` (only "choose a separate output directory and your provider's model" — no ownership/add-a-case text), `docs/guides/cassette-format.md:95-99` (store-level overwrite semantics; remains true post-mission, consistent with the plan's optional-note treatment).
Re-derivation: BD-004's refusal-set-includes-index + add-a-case-needs-`--force` operator rule has no named memory-family surface in IC-06. Fix as stated: extend `docs/memory-cassettes.md:17`'s paragraph (or promote the cassette-format note) with the rule sentence, written with the refusal message per F-07.

## New evidence (this round)

1. **research.md:23 "no liveClient" clause is inaccurate** (observed while re-anchoring R2-08): `index.ts:1619` passes `liveClient` unconditionally on the `io.repo` cassette-less path, and `:1622` passes it under budget on the env path. This does not change any verdict — it reinforces R2-08's amendment (the amended line should describe the live paths by their actual call shape: guard shadowed by the `:384` pre-filter / `:366` early return, reachable only via direct unit calls). Folded into R2-08's fix, not raised as a separate finding (same line, same claim, same amendment).
2. **`validateCassetteFlags` call-site count confirmed** (R2-11): grep shows exactly two call sites (`:857`, `:3309`) plus the definition — the row's "both call sites" anchor is exact.
3. **No R3-Nn findings**: the re-anchoring pass surfaced no new defect beyond the folded note above.

## Final counts

- Rows adjudicated: **14** (R2-02…R2-15)
- STAND: **14** | DOWNGRADE: **0** | REFUTE: **0**
- New findings (R3-Nn): **0**
- Repo state: unchanged — `git status --porcelain` md5 `b851be925c0cb5ab0c024f9c21c6c765` before and after; HEAD `82d761f`; no edits, no commits, no git state mutation.
