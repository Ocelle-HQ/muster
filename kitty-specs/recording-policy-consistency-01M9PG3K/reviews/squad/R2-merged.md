# R2 — merged findings ledger — recording-policy-consistency-01M9PG3K

Merge lens (M44R2), post-spec squad R2 round, 2026-12-13.
Inputs: brief.md; spec.md; R1-L1.md (F-01…F-06), R1-L2.md (F-L2-01…F-L2-10), R1-L3.md (F-L3-01…F-L3-04), R1-L4.md (F-L4-01…F-L4-05); orchestrator-verify-R1-L1/-L2/-L3.md. Issue #212 and #211 bodies read in full this round.
Repo: `/home/jeroennouws/ocelle-hq/muster-recording-policy-consistency` @ `45e0a15` (branch `feat/recording-policy-consistency`), read-only. Every anchor marked ANCHORED below was re-opened on the branch this round by the merge lens.

Anchor status legend:
- **CONFIRMED** — orchestrator verification note confirms the claim.
- **ANCHORED** — lens quoted file:line that the merge lens re-checked itself this round.
- **UNVERIFIED** — not re-checked; what R3 must do is stated.

## Counts

| Label | Count | IDs |
|---|---|---|
| DECISION | 5 | D-01 … D-05 |
| FIND | 9 | F-01 … F-09 |
| REJ-candidate | 0 | — |
| ERATUM-ALREADY-TRacked | 8 | E-1 … E-8 |

No REJ candidates: FR-001…FR-005 are implementable as written for the mission's primary goal (keyless recording + uniform refusal); D-01 exists because the live-run "lockstep" line is only literally — not behaviorally — satisfiable at the cited sites, which is a wording/scope decision, not an unsatisfiable spec.
Contradictions: **none** (see §Contradictions).
Factually wrong R1 findings: **none** — every anchor re-checked this round held.

---

## DECISIONS

### D-01 — sev4 — scope of the rule-survival third key guard — sources: L1-F-01
Anchor: **CONFIRMED** (orch-verify-R1-L1 #1) + **ANCHORED** (re-checked this round).
Spec text: FR-001, SC-001, done-when line 2, baseline rows 17 & 25.

Evidence (re-verified): `src/crosslayer/rule-survival.ts:367-374` — `runBaseline` throws `API key environment variable "…" is not set. Configure credentials before running behavioral checks (charter directive 5, NFR-005).` when the key env var is undefined/empty; `@throws` doc at `:358`; call at `:582-587`. Reachability on the cassette-less live path: `src/crosslayer/manifest-runner.ts:406` (`session?.clients ?? liveBehavioralSource(...)`) → `:419-420` (bare endpoint object → `runRuleSurvival`) → `rule-survival.ts:366` (`"baseline" in endpoint` false branch) → `:368-374` throws; per-case catch (`manifest-runner.ts:622-641`) turns it into a failed case. Pinned test: `tests/crosslayer/unit/rule-survival.test.ts:833-861` ("throws a configuration error before any runs when apiKeyEnv is unset", rejects `/MUSTER_TEST_API_KEY.*not set/i`). After dropping `manifest-runner.ts:384`, keyless live runs still refuse behavioral cases, just with differently-worded errors — SC-001/done-when line 2 satisfied only literally. Baseline row 25's residual-risk claim is false on this path (erratum E-8). (L1's CLI-path lines `index.ts:1622`, `:1632-1635` not re-checked this round — UNVERIFIED, minor; the decision hinges on the manifest-runner/rule-survival chain above, which is anchored.)

Options:
- **(a)** Add `rule-survival.ts:368-374` to FR-001's drop list; update `rule-survival.test.ts:833-861` as a deliberate contract change (same treatment as FR-002); correct baseline row 25.
- **(b)** Re-scope FR-001/SC-001/done-when line 2 to the two named guards ("pre-check relaxed; rule-survival's configuration guard stays on the cassette-less live path"); correct baseline row 25's residual-risk claim to the record path.

Lens recommendation (L1): either is fine; (a) matches the issue's alignment intent, (b) matches the issue's literal two-guard scope. "Silence is not."
Decision content (orchestrator note): the guard's comment reads NFR-005 as requiring credential *presence* for behavioral checks; issue #212 reads NFR-005 as governing credential *source* only. That tension is the DECISION content, not a lens error.

### D-02 — sev2 — refusal set: does "existing cassette target" include the suite index? — sources: L2-F-L2-05
Anchor: **CONFIRMED** (orch-verify-L2 #4 — there labelled "FIND with recommendation, owner may override"; this assignment lists it as a DECISION — following the assignment) + **ANCHORED**.
Spec text: FR-003, FR-004, SC-004, BD-002 (sub-scope question; does not relitigate BD-002).

Evidence (re-verified): both existing target sets include the index — `recordTargets` builds `names = [...ids.map(fileName), indexName]` (`src/cli/memory-cassette.ts:186`) and stats every name; `checkTargets` is called with `[...ids, indexName]` (`src/cli/skill-heartbeat-cassette.ts:302`). Shipped guide treats the index as part of the target: "If a target case file **or suite index** is already present, use a fresh destination" (`docs/guides/skills-heartbeat-cassettes.md:17`). Today, adding a **new** case id to an existing same-suite directory is allowed (ownership loop skips absent files, `memory-cassette.ts:203-204`). Under strict uniform refusal (index = target), that workflow now requires `--force`; under the other reading it does not.

Options:
- **(i) include the index** (lens recommendation): matches both code sites and the docs; document that adding a case to an existing suite directory now needs `--force`.
- **(ii) exclude the index** (case files only): keeps the add-a-case workflow flag-free, but diverges from `checkTargets`' current behavior and the docs, and needs an explicit spec statement.

### D-03 — sev3 — helper placement, API and gate order for the shared publication policy — sources: L4-F-L4-01
Anchor: **ANCHORED** (L4 claims carry no orchestrator verification; every anchor re-checked by the merge lens this round).
Spec text: FR-004, SC-004, FR-003, NFR-001, C-002.

Evidence (re-verified):
- **Not in `src/cli/index.ts`**: index.ts imports both cassette modules (`src/cli/index.ts:177`, `:180`) and the helper must be callable from their constructors (`recordTargets` call `memory-cassette.ts:493`; `checkTargets` call `skill-heartbeat-cassette.ts:302`) → circular import.
- **Not in `src/core/cassette/`**: barrel charter "Spec-agnostic core — imports no adapter code" (`src/core/cassette/index.ts:1-4`); NFR-001/C-002 place the cassette core in M43 territory (`src/core/cassette/errors.ts` exists — M43 WP1 surface, see D-05).
- **Precedent for a new `src/cli/` module**: `src/cli/sop-crosslayer-cassette.ts:7` imports `MemoryCassette` from `./memory-cassette.js`.
- **API shape the callers force**: `assertCassetteTargets(directory, names, force)` throwing a plain `Error` containing "already exists" (keeps the pin at `tests/cassette/skills.test.ts:272` green). Plain Error is required: `filesystemOperation` (`memory-cassette.ts:240-246`) rewrites code-bearing errors into "Cannot inspect cassette targets", and the `SkillHeartbeatCassette` constructor (`skill-heartbeat-cassette.ts:303-306`) rewrites them into "Cannot prepare cassette" — plain Errors propagate through both unchanged. `fileName`/`indexName` are duplicated in both CLI modules (`memory-cassette.ts:45-46`, `skill-heartbeat-cassette.ts:45-46`); the helper module is the natural single source.
- **Trap 1 — gate order**: the refusal gate must fire **before** the `if (suiteId === undefined) return targets;` early return (`memory-cassette.ts:201`), or that early return must be deleted together with the now-dead ownership block (`:203-207`); placed after it, behave's **capped** path (`prepareCappedBehaveRecording` `memory-cassette.ts:416-418` → `recordTargets(…, undefined, …)`) bypasses refusal entirely and SC-004 is false for the capped path.
- **Trap 2 — uncapped behave needs a pre-flight gate**: the legacy path (`index.ts:951` `writeCassetteCase`, `:964` suiteId, `:969` `writeCassetteSuiteIndex`) calls no `recordTargets`; a pre-flight check in `doBehaveRun` before the case loop is the only safe placement (a per-write gate would refuse mid-run after partial files).
- **Trap 3**: the gate must not consult suiteId or ownership (BD-002 subsumption) — existence check + force only.

Options: single recommended shape — new small `src/cli/` module (e.g. `cassette-publication.ts`) imported by both cassette modules and index.ts; API and gate order as above. Sub-decision for the operator/plan: whether the uncapped path also gains unsafe-directory/aliasing checks (it never had them) — FR-004's "safety checks … stay" is ambiguous for a path where they never existed.

### D-04 — sev2 — firing-scope asymmetry: heartbeat/skills refuse on any non-replay construction; the memory family refuses only in record mode — sources: L4-F-L4-03
Anchor: **ANCHORED** (no orchestrator verification; re-checked this round).
Spec text: FR-003, FR-004, SC-003, SC-004, BD-002.

Evidence (re-verified): `checkTargets` is called under `if (!this.replayed)` (`src/cli/skill-heartbeat-cassette.ts:302`, constructor `:291-306`) — `heartbeat run --cassette <dir>` / `skills run --cassette <dir>` **without** `--record` refuse an existing target today (exit 2). The memory family is the opposite: `recordTargets` runs only inside `if (opts.record)` (`src/cli/memory-cassette.ts:489-497`, call `:493`), so a live `--cassette` run without `--record` never refuses. FR-003/FR-004/BD-002 are recording-centric; nothing says whether the heartbeat/skills live-non-record refusal survives the helper swap. No test pins the live-non-record refusal (the only refusal pin is `tests/cassette/skills.test.ts:272`, a record run).

Options:
- **(i) preserve each call site's current scope** (lens recommendation): heartbeat/skills non-replay; memory family record-only; uncapped behave record-only pre-flight (D-03); note against FR-003 that the uniformity claim is about the recording policy, not about live runs.
- **(ii) unify to record-only**: silently removes an existing guard from two commands' live runs.
- **(iii) unify to non-replay**: adds refusal to memory-family live runs — new behavior nobody mandated.

### D-05 — sev2 — FR-005 wrap convention — sources: L1-F-05, L2-F-L2-08, L4-F-L4-02
Anchor: wrap inventory = **established inventory** (given in the squad contract: four `<layer> manifest run failed:`, three bare) + **ANCHORED** (re-checked this round); M43 collision **ANCHORED** (issue #211 read this round).
Spec text: FR-005, FR-003, SC-003, C-003, NFR-001.

Evidence (re-verified):
- **Bare `muster: unexpected error:` — exactly three sites**: memory construction `src/cli/index.ts:1046` (outside the try at `:1056-1063`), memory-utilization `:1396-1399` (outside the try at `:1404-1409`), behave capped `:887-889` (no try; uncapped writes even earlier).
- **Wrapped `<layer> manifest run failed:` — four commands**: crosslayer `:1613`, sop `:2551`, heartbeat/skills `:1701-1703`.
- memory/MU also wrap adapter failures with a second prefix, `<layer> adapter run failed:` (`:1060-1062`, `:1408`) — the cassette construction sites sit outside those tries.
- `runCli` catch (`:3446-3451`): `ExecutionError` → `muster: <msg>`; anything else → `muster: unexpected error: <msg>`; exit 2 for both.
- **M43 collision**: issue #211 WP1 — "Handle `Invalid cassette JSON` as a proper cassette error … do this **regardless of OQ-6**" (throw site `src/cli/memory-cassette.ts:56`, re-verified). C-003 coordinates with M43 only "if its OQ-6 picks the digest/binding options" — WP1 is an untracked collision surface in the same wave 2.

Options:
- **(i) wrap convention** (lens recommendation): standardise on `ExecutionError` wrapping at the three bare construction sites with per-command prefixes. Minimal diff (three sites vs seven); four of seven commands already wrap; keeps `src/core/cassette/` byte-unchanged (NFR-001/C-002 clean); no M43 collision.
- **(ii) cassette-specific error class**: new class + barrel export + `runCli` mapping + migrate-or-coexist with the four existing wraps — touches the error surface of all seven commands and collides with M43 WP1.

Spec-text fixes that ride with this decision regardless of which convention wins (from L1-F-05 / L4-F-L4-02): FR-005's site list must add behave (`index.ts:887-889`); FR-003's "refusal message … consistent" must be defined at phrase level (refusal phrase + exit 2), not as one identical full line (the per-command prefix is the existing convention); FR-003's consistency is reachable only if FR-005 lands in the same pass as FR-003/FR-004 (sequence them in one WP).

---

## FINDINGS

### F-01 — sev3 — FR-002's test-update commitment is too narrow: BD-002 hard-breaks ~15 assertions across 5 test files; the spec names only `tests/cassette/crosslayer.test.ts` — sources: L1-F-03 (scope half), L2-F-L2-01
Anchor: **CONFIRMED** (orch-verify-L1 #2 mis-map; orch-verify-L2 #3 spot checks) + **ANCHORED** (partial, this round: `crosslayer.test.ts` it-boundaries `:38/:59/:80/:98/:110/:123`, the `:85-96` sequence, the `:123-140` secret-check pair; `skills.test.ts:272`; `memory.test.ts:273-274`; `memory-utilization.test.ts:122-137`; `capped-record.test.ts:95-102/:135-142`). **UNVERIFIED remainder → R3**: `memory.test.ts:323-341`, `:373-388`, `:390-408`, `:410-420` hard breaks; silent-coverage sites `memory.test.ts:159-171/:223-248/:289-301`, `sop.test.ts:147-156` (orch-verify-L2 #3 assigned these to R3).
Evidence highlights (re-verified): `memory.test.ts:273-274` records the same suite twice in one test and asserts both exit 0 — exactly the same-suite re-record BD-002 changes; `skills.test.ts:272` pins `{exit:2, stdout:"", stderr: stringContaining("already exists")}` + provider uncalled + files unchanged; crosslayer `:80-96` sequence (L85 no-endpoint exit 2 — survives FR-001 since the `!config` check stays; L88 empty-key exit 2 + `expect(forbidden).not.toHaveBeenCalled()` — inverts after FR-001; L90 COMPLY record exit 1 **but publishes** — `index.ts:1610` `if (!summary.errored) cassette.finish(io.errLine)`, proven by `:92` reading the case file; L93 re-record — refused without `--force` after FR-004); the `:127/:131` pair exists to pin the record-time secret check (`memory-cassette.ts:538-539`) — refusal fires first and silently re-points that coverage unless `--force` is threaded.
Fix: extend FR-002 (or a plan task) to enumerate the inventory + the `--force` threading each site needs; hard breaks are deliberate contract changes of the same class as FR-002 (SC-002); silent-coverage sites need `--force` where the original mechanism (secret check on overwrite, ownership guard, mid-publication rollback) is to stay covered. Baseline row 23's mis-map is erratum E-3 (tracked, not re-reported). L3's coverage matrix already establishes the issue itself under-scopes the churn — the spec copies the issue faithfully; the gap is against SC-005/NFR-004/done-when line 6.

### F-02 — sev3 — FR-004's registration enumeration omits `registerSkillHeartbeatCassette` (surface 2 of 3, covering 2 of 7 recording commands) — sources: L2-F-L2-02
Anchor: **CONFIRMED** (orch-verify-L2 #1) + **ANCHORED** (re-checked this round).
Evidence: three surfaces — `registerMemoryCassette` (`memory-cassette.ts:26-35` → `index.ts:2973` memory, `:2998` memory-utilization, `:3038` crosslayer, `:3196` sop), `registerSkillHeartbeatCassette` (`skill-heartbeat-cassette.ts:24-33` → `index.ts:3107` heartbeat, `:3133` skills), behave inline (`index.ts:2941-2955`). FR-004 names only surfaces 1+3; without surface 2, `--force` cannot be passed to heartbeat/skills at all → their re-record becomes permanently impossible, violating FR-003/SC-003 and leaving NFR-002 unmet for 2 of 7 commands. The omission is in the issue's own WP2 text; the spec copies it (L3 coverage matrix).
Fix: FR-004/plan.md names all three registration surfaces and all seven commands. No new flag surface beyond `--force` — NFR-002 holds.

### F-03 — sev3 — behave's default (uncapped) recording path has no preflight at all; baseline row 22 maps the wrong mechanism; SC-004's claim is unverifiable on the path most users hit — sources: L2-F-L2-03
Anchor: **CONFIRMED** (orch-verify-L2 #2) + **ANCHORED** (re-checked this round).
Evidence: capped gate `index.ts:887-889` (`opts.record && opts.cassette && budget` → `prepareCappedBehaveRecording`); `requestBudget` returns `undefined` without `--max-requests`/repo budget (`src/cli/request-options.ts:20-22`), so default `behave run --record` takes the legacy per-file path: `writeCassetteCase` per case mid-run (`:951`), suite index with `suiteId: toAbsolute(manifestPath)` (`:964` — a different suiteId format than `recordSuiteId`'s `layer:sha256`, `memory-cassette.ts:140-147`), `writeCassetteSuiteIndex` (`:969`). No `recordTargets`: no aliasing check, no unsafe-directory check, no ownership check, no transactional publication; mid-run failure leaves partial files. The only behave recording test (`capped-record.test.ts:104-145`) exercises the capped path exclusively; no test covers an uncapped re-record.
Fix: baseline row 22 cites both paths (erratum E-4); FR-004/SC-004 states the uncapped path gets the same refuse-or-force gate (placement: D-03); red-first evidence for the uncapped refusal needs a new offline test (NFR-004-compatible).

### F-04 — sev2 — after BD-002 subsumption the ownership machinery becomes unreachable; the spec says "subsumed" without a dead-code disposition — sources: L2-F-L2-04
Anchor: **ANCHORED** (structure re-checked this round; orchestrator had not re-verified — orch-verify-L2 #7).
Evidence (re-verified): `recordTargets` spans `memory-cassette.ts:184-209`; early return `:201` precedes the ownership block `:203-207`. Still alive (replay path, unchanged): `recordedCounts` fn `:71-86` via `readMemoryReplay:433`; `loadExchanges` fn `:110-124` via `:441`; `recordSuiteId` `:140-147` (`finish` writes suiteId; index schema validated on replay). Dead (record path): `recordedCounts(directory, suiteId)` call `:202`, ownership loop `:203-207`, `"Cassette belongs to another suite"` throw `:76`, `"Existing file is not owned by this cassette suite"` throw `:205`, `loadExchanges(dir, id, false)` call `:206`, `optionalFile`'s `readFileSync` branch `:48-50`. **Zero test matches** for both dead strings (grep this round). `tsconfig.json` has no unused-parameter/locals flags (lens claim, both L1/L2 — UNVERIFIED this round; R3 spot-check).
Fix: plan.md decides delete-vs-keep-with-comment for the ownership block (incl. the `:201` early return the D-03 gate supersedes for behave), the `expectedSuite` parameter + `:76` throw, and the `replay=false` modes; decide the helper's refusal message against `skills.test.ts:272`'s pin at the same time.

### F-05 — sev3 (merged from sev3 L1 + sev2 L4) — the unset-key warning: placement, channel and gating are all unspecified; `console.warn` would make SC-001 untestable in the established pattern — sources: L1-F-02, L4-F-L4-05
Anchor: **CONFIRMED** (orch-verify-L1 #3 closure firing, #4 conformance grep) + **ANCHORED** (channel constraint re-checked this round; orchestrator had not verified the L4 extension).
Evidence (re-verified): harness captures stderr only through `runCli`'s io callback (`tests/cassette/crosslayer.test.ts:20-23`, `err: s => {stderr += s;}`) — a `console.warn` (precedent `src/crosslayer/rule-survival.ts:451`) never lands in the captured string. The codebase already threads warn callbacks into the cassette classes: `finish(warn?)` (`memory-cassette.ts:532`; `sop-crosslayer-cassette.ts:56/:112`), invoked with `io.errLine` at `index.ts:1610`. The recording closure (`sop-crosslayer-cassette.ts:88-93`, guard `:89`) fires on **every non-replay** construction (`memory-cassette.ts:485-497`; `source()` at `:495`), including live `--cassette` without `--record` — an ungated warning fires there too. Conformance grep (`tests/behavioral/runner.test.ts:755-768`, `client.ts` exempt) bans `process.env` text anywhere else in `src/core/behavioral/`; the replay Proxy (`crosslayer.test.ts:133-138`) throws if the provider key is read during replay; replay stderr must stay empty (`:51`).
Fix: spec/plan pins — warning emitted from the recording seam (enroll closure or CLI layer), gated to record mode (recommendation: no warning on live `--cassette` non-record runs), env read on the record path only, emitted via a warn callback threaded from `io.errLine`; `console.warn` ruled out by the harness-capture constraint; nothing added to `src/core/behavioral/`.

### F-06 — sev2 — the `--force` surface: discipline unspecified, help-documentation clause untestable, "fresh" wording goes stale, three hand-written registration sites need one shared help string — sources: L2-F-L2-07, L2-F-L2-09, L4-F-L4-04
Anchor: **CONFIRMED** (partial — orch-verify-L2 #6 stale wording; orch-verify-L2 #7 assigned the rest to R3) + **ANCHORED** (validators and help tests re-checked this round at the exact cited lines).
Evidence (re-verified): discipline validators pin exact messages — `validateMemoryCassette` (`memory-cassette.ts:37-43`), `validateSkillHeartbeatCassette` (`skill-heartbeat-cassette.ts:35-43`), `validateCassetteFlags` (`index.ts:741-751`), asserted at `tests/unit/cli.test.ts:504-544` (`toContain("--cassette")` etc.). Help tests are containment-only — `tests/heartbeat/cli.test.ts:178-182`, `tests/memory-utilization/cli.test.ts:626-635` (asserts absence of `/--api[-_]?key/i`; `--force` does not match), `tests/skills/cli.test.ts:295-308`; none snapshots the option list, none breaks when `--force` is added, none verifies it is added. `skill-heartbeat-cassette.ts:26` `--record` help says "record behavioral exchanges to **fresh** cassette targets" — false once `--force` exists. No `--force` in `src/` today (grep this round) — no collision.
Fix: plan.md records — the discipline choice (recommendation: `--force` meaningful only with `--record`; ignore otherwise, or a usage error — either fine, silence is not; if discipline is chosen, the check must be a **new line identical across all three validators**, never a rewording of the pinned messages); a shared `--force` description constant (natural home: the D-03 helper module); the "fresh" reword + NFR-002 threshold reading ("adds exactly one new flag"); one `--help` containment assertion per registration surface (closes SC-003's untestable documentation clause cheaply, NFR-004-compatible).

### F-07 — sev2 — user-facing docs describe the pre-mission policy; the spec commits no doc update although the behavior change is user-visible — sources: L2-F-L2-10
Anchor: **ANCHORED** (both doc surfaces re-checked this round; orchestrator had called them plausible-not-verified).
Evidence (re-verified): `docs/guides/skills-heartbeat-cassettes.md:17` — "New recordings use exclusive publication. If a target case file or suite index is already present, use a fresh destination." That is the pre-mission policy stated to users; post-mission the answer is "pass `--force`" and the message changes. `docs/guides/cassette-format.md:95-99` describes store-level overwrite semantics (still true post-mission — NFR-001 keeps `src/core/cassette/store.ts` untouched) but reads as CLI policy guidance and will mislead once refusal gates the CLI.
Fix: docs task in the FR-003/FR-004 WP (skills-heartbeat-cassettes guide at minimum; cassette-format guide an optional note); the refusal message and the doc sentence must be written together.

### F-08 — sev2 — FR-001 leaves the guard's error message lying and a dead `apiKey` thread behind — sources: L1-F-04
Anchor: **ANCHORED** (re-checked this round; orchestrator had not verified).
Evidence (re-verified): `sop-crosslayer-cassette.ts:89`'s message "Crosslayer recording requires a configured endpoint and API key" becomes false once the key condition drops; **zero test matches** for the string (grep this round) — wording is free, but the endpoint-check-only throw (`!config`, pinned by `crosslayer.test.ts:85`) still needs one. `resolveApiKey` (`manifest-runner.ts:268-275`) is called only at `:590` (`const apiKey = source ? undefined : resolveApiKey(manifest);`); its doc comment `:263-267` ("Throws if the key is missing and behavioral cases exist.") goes stale with the drop; the `apiKey` value's only consumer is `liveBehavioralSource` at `:406`. No compiler flags will catch the dead parameters (lens claim re: tsconfig — see F-04's UNVERIFIED note).
Fix: plan specifies the new endpoint-only error wording and decides: delete the `apiKey` thread (`resolveApiKey` + parameters + call site + stale doc comment) or keep `resolveApiKey` if the unset-key warning reads through it (F-05's warning reads `process.env` directly in the closure — independent either way). Record in plan.md.

### F-09 — sev1 — dropped decision provenance: the issue's considered-and-rejected M41-OQ-4 alternative home and WP1's third option (keep-and-document) are not carried into the spec — sources: L3-F-L3-04
Anchor: **ANCHORED** (issue #212 body read this round; orchestrator grouped this with the R4 errata list).
Evidence (re-verified against the issue): issue carries "The alternative grouping (folding the credential finding into M41's OQ-4 docs treatment) was considered and **rejected**: OQ-4 decides endpoint *source* precedence; this decides credential *presence* — different decisions, different homes." and WP1's three options incl. "keep-and-document leaves the inconsistency." The spec's C-001 carries only the first two options' verdicts; neither provenance item appears anywhere in the spec.
Fix: one sentence in the scope/BD area noting the M41-OQ-4 rejection (different decision homes); extend C-001 with the keep-and-document verdict. Provenance only — no FR/SC affected.

---

## ERATUM-ALREADY-TRacked (established errata — do NOT re-report as new)

| ID | Erratum | Sources / anchor |
|---|---|---|
| E-1 | Baseline row 19 "the other five adapters" → **six** non-crosslayer recording commands (memory-utilization omitted; the issue's own enumeration is the source) | L2-F-L2-06 + L3 §adapter enumeration; CONFIRMED (orch-verify-L2 #5, orch-verify-L3 #4); spec row 19 / FR-001 text re-checked this round |
| E-2 | Baseline row 21 "`memory-cassette.ts:184-210`" → `recordTargets` spans `:184-209` (210 blank); cited contents accurate | L1-F-06; ANCHORED this round |
| E-3 | Baseline row 23 "the same test records twice in one test (L60, L88)" → L60 sits in the `it` at `:59`, L88 in the `it` at `:80` — different tests (the issue's own mis-map, inherited) | L1-F-03 (first half); CONFIRMED (orch-verify-L1 #2); ANCHORED this round (it-boundaries `:38/:59/:80/:98/:110/:123`) |
| E-4 | Baseline row 22 maps behave's overwrite to the capped `suiteId=undefined` mechanism only; the default uncapped path differs (rides with F-03) | L2-F-L2-03 (first half); CONFIRMED (orch-verify-L2 #2) |
| E-5 | Baseline preamble "#218 (the only commit since) touched tests and scripts only" → 14 commits; kitty-specs (42 files) + scripts (1) + tests (10); zero `src/` changes, so the re-verification conclusion survives | L3-F-L3-01; CONFIRMED (orch-verify-L3 #1); ANCHORED this round (`rev-list --count` = 14; `src/` diff count = 0) |
| E-6 | Line 3 + C-004 "no file overlap / disjoint files" with M42 is false — both missions edit `src/cli/index.ts`; the correct statement is disjoint **regions** (M44 ≈ `:887-889/:951/:964/:969/:1046/:1397-1399/:2941-2955`; M42 ≈ `:1341-1351/:2219-2228`). The M38 half is true | L3-F-L3-02; CONFIRMED (orch-verify-L3 #2) |
| E-7 | FR-004 (spec:46) "Uniform refusal *without* a flag is **not an option**" misquotes the issue's "**not recommended**" (and drops the third consequence clause) | L3-F-L3-03; CONFIRMED (orch-verify-L3 #3); ANCHORED this round (spec:46 + issue WP2 text) |
| E-8 | Baseline row 25's residual-risk claim is false on the cassette-less live path while `rule-survival.ts:368-374` remains (rides with D-01) | L1-F-01 (internal contradiction); carried by orch-verify-L3 |

---

## Contradictions & wrong findings

- **Contradictions: none.** No orchestrator verification note contradicts any R1 finding. orch-verify-R1-L1 #1's NOTE adds decision content (the NFR-005 presence-vs-source tension behind D-01) rather than contradicting the lens. orch-verify-R1-L2 #4 labels the refusal-set item "FIND with recommendation, owner may override" while this assignment lists it among the DECISIONs — noted, assignment followed (D-02).
- **Factually wrong R1 findings after re-checking: none.** Every anchor the merge lens re-opened this round held as quoted (memory-cassette.ts, skill-heartbeat-cassette.ts, manifest-runner.ts, rule-survival.ts, index.ts, all cited test files, both doc guides, the core cassette barrel, issues #211/#212).

## R3 handoff (UNVERIFIED items)

1. F-01 remainder: anchor-verify `memory.test.ts:323-341`, `:373-388`, `:390-408`, `:410-420` (hard breaks) and the silent-coverage sites `memory.test.ts:159-171/:223-248/:289-301`, `sop.test.ts:147-156` (assigned to R3 by orch-verify-L2 #3).
2. F-04/F-08: `tsconfig.json` carries no `noUnusedParameters`/`noUnusedLocals` (both lenses claim it; not re-checked this round).
3. D-01: L1's CLI-path lines `index.ts:1622` / `:1632-1635` (env-endpoint path runs without `liveClient`) — spot-check.
4. All L4 findings carry no orchestrator verification; D-03/D-04/D-05 evidence is ANCHORED by this round's re-check, but the orchestrator may still want a pass over L4's design claims.