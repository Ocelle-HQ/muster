# R2-merged — M44 post-tasks squad, merge round (synthesizer)

Mission: recording-policy-consistency-01M9PG3K (Ocelle-HQ/muster#212, M44 of #204).
Repo: ~/ocelle-hq/muster-recording-policy-consistency, branch feat/recording-policy-consistency, HEAD 8aed416.
Sources: R1-L1.md (F-L1-1, F-L1-2), R1-L2.md (L2-1, L2-2), R1-L3.md (F1–F5), R1-L4.md (F1–F7) — 16 findings.
Result: **15 ledger entries** (one merge: L4-F1 + L2-1). Labels: 14 FIX, 1 DECISION. Severity: sev4×2, sev3×8, sev2×4, sev1×1.
Repo untouched this round: git status 202 pre-existing entries before and after; HEAD unchanged (read-only).
Note: the brief and the L1/L4 headers carry the mission handle as `…-01M9PG3J`; the mission directory on the branch is
`recording-policy-consistency-01M9PG3K` (L3's header is correct). Use **01M9PG3K**.

## Adjudications (the brief's two explicit questions)

**Contradiction — L1's self-heal vs L4-F1's `:90` refusal site. Both hold; different sites, different triggers, same seam.**

- The `:88` flip shape is genuinely unpinned/contradictory: tasks/WP02…:88-89 (T003) says "keyless record
  now succeeds"; plan.md:104 (IC-05, R6-PASS) and WP02's own hard rules (:79-80) pin "forbidden assertion
  inverts" (factory stays `forbidden`, exit stays 2, exit-0 evidence rides the new R2-04 warning test). The
  plan's shape is the binding one (plan-resolved decisions are binding; WP02's hard rules already carry it),
  so T003's parenthetical is the wrong statement — a tasks-fidelity defect, not a relitigation. Under the
  plan's shape `:90` remains the FIRST record (crosslayer.test.ts:85/:88 both fail before `enroll`, no tape
  exists) → green under WP03. Under T003's reading `:88` exits 0, publishes the tape (index.ts:1610
  `if (!summary.errored) cassette.finish(...)`), and `:90` becomes a re-record → refusal → `:91` red at
  WP03 T012, outside WP03's declared region (tasks.md:46 grants ":93, :131-132" only).
- L1's self-heal claim holds for the NEW warning test's own record: R2-04 requires exit 0, the tape is
  shared per-test (crosslayer.test.ts:26 `tape=join(root,"recording")` inside the per-test beforeEach), so
  after WP03 the warning test's record is (or causes) an un-inventoried re-record — self-healing via WP03's
  per-invoke `--force` principle (WP03:99-106) + T012's full gate, but IC-05's "R3-complete"/"matches
  exactly" claims are overstated across the WP02→WP03 seam (IC-05 is complete over the PRE-EXISTING tree;
  it cannot list a test WP02 adds).
- Interaction: even under the plan's flip shape, a warning test placed inside the `:85-96` sequence BEFORE
  `:90` publishes the tape and `:90` churns anyway. R2-03 (pin the flip shape) and R2-04 (pin the warning
  test's target strategy) are therefore jointly necessary; neither alone closes the seam. Neither is a
  blocker: both self-heal in-lane at T012, at the cost of an out-of-region edit or an inventory overstatement.

**Duplicate verdicts — L2-1 / L4-F1 / L4-F2 (all tests/cassette/crosslayer.test.ts churn): one defect + one several.**

- L4-F1 + L2-1 = ONE defect (merged → R2-03): same site (`:90`), same trigger (`:88` flip shape), same fix
  region (pin the shape in WP02 T003; conditional inventory extension). L2-1's evidence chain re-verified
  end-to-end this round, including that plan.md:104's IC-05 hard-break list contains no `:90`.
- L4-F2 = SEVERAL (kept → R2-05): different site (`:93`/`:94`), different mechanism (refusal flip orphans
  the `coordinates` assertion because the gate fires before `source()`), different fix (pin the churn shape
  / extend the region to `:93-94`). Not merged with R2-03/R2-04.
- L1-1 (kept → R2-04, cross-referenced): same seam, different site (the new warning test) and trigger (its
  own record), different fix (target-strategy sentence + WP03 T011 note).

## Ledger

### R2-01 — P1's gating attribution is narrower than the plan's (WP03 only vs IC-02/IC-03)
- **Source**: L3-F3 (sev4, FIND). **Label**: FIX. **Severity**: sev4 (source rating; the lens's own impact
  text calls it label-level — probes run before any lane dispatch — kept per the merge rule, no re-rating).
- **Anchors (re-opened at 8aed416, CONFIRMED)**: plan.md:143 "P1 (IC-02/IC-03, gate order)" ✓; tasks.md:26
  "P1 (gate order, gates WP03's mechanism)" ✓; tasks.md:31-32 stop condition "before WP03 dispatch" ✓;
  tasks.md:108 "P1 pre-step gates WP03's consumption" ✓; tasks.md:22-23 probes run before any lane dispatch ✓;
  WP01:48-51 plain-Error `assertCassetteTargets` (the pinned deliverable the stop condition remediates) ✓.
- **Fix**: re-label P1 "gates WP01+WP03" (or "before any lane dispatch", matching tasks.md:22) and change the
  stop condition to "before WP01/WP03 dispatch".
- **Ids**: WP01/T001, WP03/T009; IC-02/IC-03; D-03.

### R2-02 — NFR-003 is dispositioned in no task artifact
- **Source**: L3-F4 (sev4, FIND). **Label**: FIX. **Severity**: sev4.
- **Anchors (CONFIRMED)**: spec.md:61 (NFR-003: credential source unchanged; secret-shape test stays green) ✓;
  plan.md:19 (constraint "credential *source* unchanged (NFR-003/codebase NFR-005)") ✓; grep `NFR-003|NFR-005`
  over tasks.md + tasks/*.md → **zero hits** (re-run this round) ✓; WP02:57-75 (the credential-adjacent hard
  rules: guard drops, `resolveApiKey` thread deletion, warning reads `process.env`) ✓; tasks.md:81-82
  (byte-unchanged-surface rule block) ✓; plan.md:27 (Charter Check: mission relaxes a presence requirement only) ✓.
- **Impact**: WP02's hard rules pin nothing about "credential *source* unchanged / the warning never echoes a
  key value / the secret-shape test stays green"; the ID is dropped between spec and tasks. Risk low (changes
  relax presence only) — hence sev4, not higher.
- **Fix**: one hard-rule line in WP02 ("Credential source unchanged (NFR-003): the warning names the unset env
  var, never its value; the repo's secret-shape test stays green") + a NFR-003 clause in tasks.md's
  byte-unchanged-surface block (:81-82).
- **Ids**: WP02/T004-T005; IC-01; FR-001; NFR-003.

### R2-03 — [MERGED: L4-F1 + L2-1] The `:88` flip shape is unpinned and T003's wording contradicts the plan's; under the T003 reading `:90` is an un-inventoried re-record site and WP03 cannot reach T012 green as written
- **Sources**: L4-F1 (sev3, FIND) + L2-1 (sev3, FIND) — merged (one defect: same site/trigger/fix region; see
  adjudication above). **Label**: FIX. **Severity**: sev3 (max over sources).
- **Anchors (CONFIRMED, re-opened at 8aed416)**:
  - crosslayer.test.ts:85-96 re-opened: `:85` record exit 2 (`!config` — `:81` stubs `MUSTER_ENDPOINT=""`, suite
    has no endpoint until `:86`); `:87` `SYNTHETIC_CROSS_KEY=""`; `:88` exit 2 + `forbidden` not-called (default
    factory `forbidden` at :15/:20); `:90` first successful record (COMPLY factory; `:91` exit 1
    baseline-failure); `:92` index read; `:93` re-record exit 0; `:94` `coordinates` assertion; `:95` unsafe index.
  - WP02:88-89 T003 "(keyless record now succeeds)" ✓; WP02:79-80 hard rules "(`:88` forbidden assertion inverts;
    the `!config` throw at `:85` survives)" ✓; tasks.md:117 T003 "contract flip + keyless-warning test (R2-04)" ✓;
    plan.md:104 IC-05 hard breaks "`crosslayer.test.ts:88` (forbidden assertion inverts), `:93` (re-record exit 0
    → refusal)" — **no `:90` anywhere in the IC-05 lists** ✓; plan.md:106 R2-04 warning test ✓.
  - index.ts:1503 (`summary.errored ? 2 : summary.failed > 0 ? 1 : 0`) ✓; :1601 sole `new CrossLayerCassette` ✓;
    :1610 publish gate ✓; memory-cassette.ts:493 `recordTargets` call / :495 `const live = source()` ✓.
  - tasks.md:45-46 region table ✓; WP03:96 hard-break list starts at `:93` ✓; WP03 owned_files includes
    crosslayer.test.ts (WP03:38) ✓.
  - R1 citation correction: L4-F1 attributed the "now succeeds" text to "tasks.md:132"; the text sits at
    tasks/WP02-crosslayer-credential-policy.md:88-89 (tasks.md:117 carries the neutral "contract flip" wording;
    tasks.md:132 is blank). Substance unaffected.
- **Mechanism**: exit 0 at `:88` requires a clean run (index.ts:1503) with a real factory (the default
  `forbidden` throws → exit 2); a clean run publishes the tape (index.ts:1610 → memory-cassette.ts:532-548).
  After WP03's gate (memory-cassette.ts:184-209, R5-1, BD-002/BD-004), `:90`'s record → refusal → exit 2 ≠ 1 →
  `:91` RED at WP03's T012. No prescribed treatment: WP03's region pin covers only `:93`/`:131-132`; the file is
  in WP03's owned_files so an in-lane fix is possible, but the implementer must discover `:90` outside the
  declared region or stall.
- **Fix**: pin the flip shape exactly in WP02 T003 + hard rules per the plan — keep the `forbidden` factory,
  invert only the forbidden assertion, exit stays 2 (throw travels the :1606-1614 wrap path), exit-0 evidence =
  the new R2-04 warning test; drop "(keyless record now succeeds)" from T003. Conditional branch (only if the
  operator intends the succeeds shape): add `:90-91` to WP03's hard-break inventory and extend the region-table
  row to `:90`, `:93`, `:131-132` (L2-1's fix text, which assumed that reading). Must land together with R2-04.
- **Ids**: WP02/T003, WP03/T011; IC-01, IC-05; FR-001, FR-002, SC-001; BD-002/BD-004; R2-04, R5-1.

### R2-04 — The keyless-warning test's target strategy is unpinned; it becomes an un-inventoried refusal site under WP03
- **Source**: L1-1 (sev3, FIND). **Label**: FIX. **Severity**: sev3.
- **Anchors (CONFIRMED)**: plan.md:106 ("natural home: the `crosslayer.test.ts:85-96` deliberate-update
  sequence") ✓; WP02:80-82 ("natural home is the `:85-96` sequence") ✓; crosslayer.test.ts:11 (tape decl),
  :26 (`tape=join(root,"recording")` — R1 cited :24, corrected), :81/:87/:89 env setup ✓; memory-cassette.ts:184-209
  (gate site) ✓; WP03:99-106 (per-invoke `--force` threading principle) ✓; WP03:131-132 (T012 full gate) ✓.
- **Mechanism**: R2-04 requires exit 0 → the test publishes into the shared per-test tape. If placed inside the
  sequence before `:90`: `:90` churns (see R2-03). If placed after `:90`/`:93`: the test's own record is a
  re-record → refusal → exit 2 ≠ 0 → red. Self-healing via WP03's threading principle + T012, but the test
  appears in no IC-05 inventory (IC-05 is R3-complete over the pre-existing tree; by construction it cannot list
  a test WP02 adds) — the inventory's "exact/completeness" claims (P1 probe, IC-05 "R3-complete") are overstated
  across the WP02→WP03 seam.
- **Fix**: one sentence in WP02 T003 / tasks.md pinning that the keyless-warning test records into a fresh
  target directory (or is a separate `it` block — fresh root per beforeEach, churn-free), and a matching note in
  WP03 T011 that any WP02-added record site in crosslayer.test.ts is threaded per the per-invoke principle.
- **Ids**: WP02/T003, WP03/T011; IC-01, IC-05; FR-002, SC-001; R2-04, R5-1.

### R2-05 — The `:93` hard break as written orphans the `:94` coordinates assertion; the region pin excludes `:94`
- **Source**: L4-F2 (sev3, FIND). **Label**: FIX. **Severity**: sev3. Kept separate from R2-03/R2-04 (different
  site, different mechanism).
- **Anchors (CONFIRMED)**: crosslayer.test.ts:93-94 (`const record=await cli(flags("--record"),coordinates);
  expect(record.exit).toBe(0);` / `expect(coordinates).toHaveBeenCalledWith({baseUrl:…,model:…,apiKeyEnv:…});`) ✓;
  WP03:96 ("`crosslayer.test.ts:93` (re-record exit 0 → refusal; region after WP02)") ✓; tasks.md:46 (region
  ":93, :131-132" — no `:94`) ✓; memory-cassette.ts:493/:495 ✓; sop-crosslayer-cassette.ts:88-93 (enroll source
  closure calls `this.clientFactory(endpoint)`; guard throw at :89) ✓.
- **Mechanism**: flipping `:93` to expect refusal reddens `:94` — the gate sits at the top of `recordTargets`
  and runs BEFORE the `source()` closure (:495) that calls `clientFactory`, so `coordinates` is never invoked and
  the refusal surfaces wrapped (`crosslayer manifest run failed: …already exists`, index.ts:1613). Threading
  `--force` at `:93` instead keeps `:93-94` green — but that is the silent-coverage pattern, contradicting the
  "hard break / refusal" classification. The document mandates neither; the region pin covers neither completely.
- **Fix**: pin the churn shape — either (i) split `:93` refusal-without-`--force` + threaded-`--force` re-record
  (the R2-01 pattern) and extend the region to `:93-94`, or (ii) reclassify `:93` as silent-coverage `--force`
  threading and correct the parenthetical.
- **Ids**: WP03/T011; IC-05; FR-002, FR-003, SC-003; BD-002; R2-01 pattern.

### R2-06 — P1 probe cannot "confirm the hard-break inventory matches IC-05's list exactly" from the two files it runs
- **Source**: L1-2 (sev3, FIND). **Label**: FIX. **Severity**: sev3.
- **Anchors (CONFIRMED)**: tasks.md:26-32 (P1: spike `recordTargets` gate; run skills.test.ts + memory.test.ts;
  "confirm the hard-break inventory matches IC-05's list exactly"; stop condition) ✓; plan.md:143 ✓;
  skill-heartbeat-cassette.ts:302 (`checkTargets` call — the spike touches `recordTargets` only, so the skills
  run is inert for the stop condition; the `:272` pin is green by inertia, not propagation proof) ✓;
  memory-cassette.ts:240-246 (`filesystemOperation` rewrite — the propagation proof comes from the memory.test.ts
  run through it) ✓; IC-05's hard breaks also span crosslayer.test.ts:88/:93, memory-utilization.test.ts:135-136,
  sop.test.ts:147-156 + capped threading — none execute in the probe ✓.
- **Impact**: none on implementability (the stop condition is correctly gated; the spike is a scratch checkout);
  the wording over-promises what the probe observes.
- **Fix**: reword P1 to "confirm the memory-family hard breaks appear as listed and the `:272` pin stays green;
  remaining inventories are mechanism-derived" — or have the probe run the full offline suite.
- **Ids**: WP03 (pre-step), IC-02, IC-05; D-03, R5-1.

### R2-07 — WP03's uncapped pre-flight hard rule omits BD-005's record-only gating
- **Source**: L3-F1 (sev3, FIND). **Label**: FIX. **Severity**: sev3.
- **Anchors (CONFIRMED)**: WP03:74-80 (pre-flight bullet: placement + `ExecutionError` convention + capped
  exclusion — NO record-mode qualifier) ✓; tasks.md:129 (T010, same omission) ✓; plan.md:87 (IC-03 Relevant
  requirements: "BD-005 (scopes: … uncapped behave record-only pre-flight)") ✓; spec.md:11 (BD-005) + spec.md:49
  (FR-003 line carries "record-only") ✓; index.ts:850 `doBehaveRun` ✓, :886 `budget && !opts.replay` ✓, :919 case
  loop ✓, :934 `opts.replay ? {method:"replay"} : {method:"live",…}` ✓ — `doBehaveRun` serves replay, so an
  ungated pre-flight placed "before the case loop" fires on `--replay` of an existing suite (the target exists by
  definition) → breaks replay (NFR-001 territory) and violates BD-005; memory-cassette.ts:490 `if (opts.record)` ✓
  and skill-heartbeat-cassette.ts:302 `if (!this.replayed)` ✓ (the other two BD-005 scopes are structural — this
  is the one site where the hard rule must say it); WP02:72-75 (the analogous gating hard rule carries its
  qualifier explicitly) ✓.
- **Fix**: append to the WP03 pre-flight bullet and tasks.md T010: "gated to record mode (BD-005: fires on the
  record path only, never under `--replay` — the target exists by definition on replay)".
- **Ids**: WP03/T010; IC-03; FR-003/FR-004; BD-005; NFR-001.

### R2-08 — tasks.md gates on `issue-matrix.md`, which does not exist in the mission directory
- **Source**: L3-F2 (sev3, FIND). **Label**: FIX. **Severity**: sev3.
- **Anchors (CONFIRMED)**: tasks.md:94-95 ("fill `issue-matrix.md` verdicts before the first WP `approved`
  transition") ✓; mission-dir listing at HEAD — no `issue-matrix.md` (checklists, decisions, meta.json, plan.md,
  research, research.md, reviews, spec.md, status.events.jsonl, tasks.md, tasks/) ✓; repo convention precedent
  `kitty-specs/stable-test-gate-01M9DSWT/issue-matrix.md` exists, added in planning commit 6d1598a ✓ (both
  re-verified this round).
- **Impact**: at the first WP approval the orchestrator must improvise (create it? where? what verdicts?) — an
  ambiguity in a binding orchestration rule.
- **Fix**: add `kitty-specs/recording-policy-consistency-01M9PG3K/issue-matrix.md` with the #212 row (`in-mission`
  until merge → `fixed`), or reword tasks.md:94 to state the orchestrator authors it at implement start.
- **Ids**: tasks.md orchestration rules; tracker_refs '#212' (all four WPs).

### R2-09 — The fileName/indexName dedup responsibility lives only in WP01's document; WP03's Read-first and hard rules omit IC-02
- **Source**: L4-F3 (sev3, FIND). **Label**: FIX. **Severity**: sev3.
- **Anchors (CONFIRMED)**: WP01:56-58 ("the rewiring of those duplicates is WP03's edit") ✓; duplicate
  definitions re-opened at memory-cassette.ts:45-46 AND skill-heartbeat-cassette.ts:45-46 ✓; WP03:56-58 Read-first
  (IC-03/IC-04/IC-05/P1 — IC-02 absent) ✓; WP03:64 ("Consume WP01's helper" — never mentions replacing the
  duplicate definitions) ✓.
- **Impact**: no test pins the dedup; if WP03's implementer skips it (plausible — its own prompt never asks),
  IC-02's single-source outcome silently drops and no gate reds.
- **Fix**: add "IC-02 (helper shape + fileName/indexName canonical)" to WP03's Read-first + a hard-rule line:
  "replace the duplicate `fileName`/`indexName` definitions at memory-cassette.ts:45-46 /
  skill-heartbeat-cassette.ts:45-46 with imports from the helper (D-03 authority, R2-16)".
- **Ids**: WP01/T001, WP03/T009; IC-02; D-03.

### R2-10 — BD-004's index-inclusion refusal has no assigned test site; the helper's index membership is unpinned
- **Source**: L4-F7 (sev3, FIND). **Label**: FIX. **Severity**: sev3.
- **Anchors (CONFIRMED)**: WP03:116-117 (new offline tests scoped to "memory-family refusal + uncapped-behave
  refusal") ✓; WP03:122-123 (T008) ✓; memory-cassette.ts:186 `const names = [...ids.map(fileName), indexName];`
  (index membership exists, existence+force gate) ✓; memory.test.ts:273-274/:289-301 re-opened — all memory-family
  re-record tests have case files present; none records into a dir holding ONLY `_suite-index.json` (the
  add-a-case shape) ✓; spec.md:10 (BD-004) ✓.
- **Impact**: the behavior lands but nothing asserts it — a future refactor dropping the index from `names`
  would not red. Same "displaced mechanism stays covered" principle IC-05 exists for.
- **Fix**: extend T008's memory-family refusal test with the add-a-case shape (existing suite dir, new case id,
  no `--force` → exit 2, index unchanged), or add an index-only assertion to an existing hard-break block.
- **Ids**: WP03/T008; IC-03, IC-05; BD-004, FR-003.

### R2-11 — WP03 directs an `optionalFile` edit without the local R2-14 adjacency pointer
- **Source**: L2-2 (sev2, FIND). **Label**: FIX. **Severity**: sev2.
- **Anchors (CONFIRMED)**: WP03:70 (F-04 bullet: "`replay=false` modes incl. `optionalFile`'s `readFileSync`
  branch `:48-50`") ✓; WP03:56-58 Read-first (cites plan IC-03 — the R2-14 note is NOT there; it lives in the
  plan's Pins section, plan.md:148) ✓; memory-cassette.ts:48-57 re-opened — `optionalFile` fn :48, readFileSync
  branch :50, M43 WP1's "Invalid cassette JSON" throw :56, same function ✓; tasks.md:102-103 (orchestration-level
  flag) ✓.
- **Impact**: M43 #211 not started → no collision today, no behavioral risk — a self-containedness gap only (an
  implementer working from the WP file alone gets no warning).
- **Fix**: one sentence in WP03's hard rules at the F-04 bullet: "`optionalFile` `:48-57` is hunk-adjacent to M43
  #211 WP1's throw `:56` in the same function (R2-14) — keep the deletion minimal; the orchestrator holds the
  coordination note."
- **Ids**: WP03/T009; IC-03; F-04; BD-006(ii); C-003; R2-14.

### R2-12 — Shared-file regions are prose-enforced only; scopecheck.py is file-level — DECISION
- **Source**: L4-F4 (sev2, DECISION). **Label**: DECISION. **Severity**: sev2.
- **Anchors (CONFIRMED)**: scopecheck.py:8 (~/.agents/skills/ocelle-implement/scripts/scopecheck.py:8 — allow-list
  built from `owned_files` + `OC_ALLOW` globs, whole-path `fnmatch`) ✓; WP02 owned_files (src/cli/index.ts :29,
  tests/cassette/crosslayer.test.ts :30) ✓; WP03 owned_files (index.ts :32, crosslayer.test.ts :38) ✓ — either
  lane can stage ANY region of those files without a scope-check failure; strict WP02-before-WP03 ordering
  (tasks.md:74-77) prevents concurrent clobbering ✓.
- **Decision to record**: accept reviewer-level region enforcement (add to the reviewer brief: "diff the two
  shared files against the region table; any edit outside the declared region = reject"), or strengthen the
  protocol. No mechanical region support exists in scopecheck.py today; do not pretend otherwise in the briefs.
  (F1/F2-class findings show the inventory, not the ordering, is where region gaps actually appear.)
- **Ids**: tasks.md shared-file protocol; IC-01, IC-03; C-004/E-6.

### R2-13 — WP03's crosslayer.test.ts and index.ts anchors are pre-WP02 line numbers; WP02's edits shift them
- **Source**: L4-F5 (sev2, FIND). **Label**: FIX. **Severity**: sev2.
- **Anchors (CONFIRMED)**: WP02:88-89 T003 (inserts the keyless-warning test → shifts lines) ✓; WP02:92-93 T005
  (edits index.ts:1601 → shifts) ✓; WP03:96 (only `:93` carries "(region after WP02)") ✓; WP03:104-106 (pins
  ":131-132" with no drift note) ✓; WP03:83 (pins ":2941-2955" with no drift note) ✓; tasks.md:44-46 ✓.
- **Impact**: WP03's implementer works in a lane that already contains WP02's merged edits; the pinned numbers no
  longer point at the pinned content. Content-locatable, but the region protocol is the enforcement mechanism and
  stale anchors weaken exactly what R2-12 leaves to judgment.
- **Fix**: add "anchors are pre-WP02 line numbers — locate regions by content/it-block name after the WP02 merge"
  to the region table and WP03's hard rules (or pin the regions by content key).
- **Ids**: WP02/T003, WP02/T005, WP03/T009, WP03/T011; IC-01, IC-03.

### R2-14 — The history-fold bullet omits the force-push go-ahead; "Operator steps: None required" is scoped narrower than the ground rules require
- **Source**: L4-F6 (sev2, FIND). **Label**: FIX. **Severity**: sev2.
- **Anchors (CONFIRMED)**: tasks.md:85-87 (History fold bullet — byte-identical-tree check + backup ref, no
  force-push gate) ✓; tasks.md:97-99 ("None required for this mission's PR") ✓; ocelle-implement/SKILL.md:73-74
  ("Force-pushing the folded branch needs the operator's go-ahead unless the operator already authorized the
  flow") ✓ — R1 citation correction: the sentence lives in SKILL.md's History-fold step, NOT "ground-rules.md,
  Commits section"; ground-rules.md:38-41 carries the separate "Outward actions need confirmation … An
  authorization covers what it names" gate, which L4-F6 cites correctly for the PR-open/push/merge part.
- **Impact**: the orchestrator loads ground rules at implement time (mitigated), but the tasks' own fold
  procedure is the document followed at that moment and should carry the gate.
- **Fix**: append to the History-fold bullet: "force-push of the folded branch needs the operator's go-ahead
  (ocelle-implement SKILL.md / ground rules) unless already authorized"; scope the Operator-steps line to "no
  secrets/settings/approvals".
- **Ids**: tasks.md orchestration rules (history fold, operator steps); ground rules (commits/git); BD-001 (landing gating).

### R2-15 — tasks.md:17 "full test churn (IC-03/IC-04/IC-05)" overstates WP03's churn share
- **Source**: L3-F5 (sev1, FIND). **Label**: FIX. **Severity**: sev1.
- **Anchors (CONFIRMED)**: tasks.md:17 ✓; tasks.md:7 ("IC-05's churn rides its behavior WPs" — plural) ✓;
  plan.md:104 (`:88` listed among IC-05 hard breaks — performed by WP02 T003) ✓; WP03:96 (WP03's churn list
  starts at `:93`, excludes `:88`) ✓.
- **Impact**: none operationally (both files state the split correctly elsewhere); the summary row contradicts
  tasks.md:7 on its face.
- **Fix**: tasks.md:17 → "…+ WP03's share of test churn (IC-05 minus WP02's crosslayer flip)".
- **Ids**: WP02/T003, WP03/T011; IC-05; FR-002.

## Merge-round notes

**Verified vs carried.** All anchors the 15 entries rely on were re-opened directly this round at 8aed416
(tasks.md, WP01–WP04, plan.md, spec.md, research.md, crosslayer/memory/skills/sop/memory-utilization/capped-record/
rule-survival/heartbeat tests, unit/cli.test.ts, request-plan.test.ts, per-surface cli tests, 7 src files, 4 docs,
scopecheck.py, ocelle SKILL.md + ground-rules.md, stable-test-gate precedent + commit 6d1598a). **Zero findings
refuted; zero anchors missing.** Carried without re-verification (out of this clone): L2's cross-mission checks
(M42 #210 region disjointness at ~/ocelle-hq/muster-cli-output-accuracy HEAD 7324d94; #218 landed with zero
src/tests/docs changes; M43 not started), L2's exhaustive test-universe grep sweep, L1's full anchor table beyond
the finding anchors.

**Duplicate verdicts.** L2-1 + L4-F1 merged (R2-03) — verified one defect, not several: same site (`:90`), same
trigger (`:88` flip shape), same fix region; L2-1's chain re-verified end-to-end including the IC-05 list's
`:90` omission. L4-F2 kept separate (R2-05). L1-1 kept separate from the merged entry (R2-04) — same seam,
different site/trigger/fix, cross-referenced both ways.

**Label adjustments.** None: L4-F4 stays DECISION (its own framing); all other 14 entries are FIX; no
REJ-candidates among the 16 R1 findings (the three L3 REJ-candidates are checked-no-action items → do-not-propagate).

**Severity.** Max over merged sources; single-source entries keep their source severity (no re-rating — note
R2-01's sev4 is the source lens's rating, whose own impact text calls it label-level).

**R1 citation corrections (substance unaffected).** (1) L4-F1 "tasks.md:132" → the "now succeeds" text sits at
tasks/WP02…:88-89. (2) L1-1 "crosslayer.test.ts:24" (tape assignment) → :26 (declaration at :11). (3) L4-F6
"ground-rules.md, Commits section" (force-push sentence) → ocelle-implement/SKILL.md:73-74; ground-rules.md:38-41
is the Outward-actions gate (cited correctly for that part).

**New checks this round.** `--force` absent from src/ (grep: zero matches — L2's no-option-collision claim holds);
the only `--force` in tests/ is tests/unit/invariants.test.ts:551 (`git add --force`, unrelated);
src/cli/cassette-publication.ts absent from src/cli/ (no collision — L1 non-finding holds); git status 202 entries
and HEAD 8aed416 unchanged before/after.

## Do-not-propagate items

1. **spec.md:48 (FR-002) stale inventory** (skills:272 as hard break, memory-utilization:122-137,
   capped-record:95-102/:135-142, memory:289-301) — superseded by the plan's R3/R5 reclassification (plan.md:104);
   tasks follow the plan faithfully; the spec itself delegates the inventory to FR-002/plan. Not a tasks defect
   (L3 REJ-1). Do not re-flag.
2. **Frontmatter requirement_refs nits** — WP01 omits SC-003; WP03 omits FR-002/SC-005/NFR-004. Substance carried
   (WP03:92-93 + WP04; WP03:95/:116/T012). No action (L3 REJ-2/3).
3. **`src/cli/cassette-publication.ts` collision** — none: file absent, no src//tests references; only plan/tasks
   cite it as NEW (L1 non-finding, re-verified).
4. **plan IC-02's index.ts:177/:180 import anchors** — defensible (:177 is a continuation of the :176-179
   skill-heartbeat import block; :180 memory-cassette); the circular-import placement argument holds.
5. **heartbeat.test.ts unowned-survivor (NE-3)** — re-verified: :89/:139 first records; :190-196 records a
   static-only manifest (`cases.slice(3)`) in a json loop, publishing nothing → gate inert; file correctly NOT
   owned by any WP. Do not re-flag as a coverage gap.
6. **Unlisted memory.test.ts sites** (:187-194, :196-211, :213-221, :303-321) — genuinely unaffected (first-record
   or replay-side; fresh root per test, beforeEach :68-70).
7. **Cross-mission items** — M42 #210 regions disjoint (L2-verified); #154 WP3 coordination note present
   (tasks.md:104); #218 landed (zero src/tests/docs changes on the branch since cbdfb18, L2-verified); M43 R2-14
   adjacency IS flagged at tasks.md:102-103 + plan Pins — the only gap is the WP-local pointer (R2-11); do not
   re-flag the orchestration-level note.
8. **Per-surface cli help tests** (tests/skills/cli.test.ts:295-306, tests/heartbeat/cli.test.ts:178-182,
   tests/sop/cli.test.ts:155-160, tests/memory-utilization/cli.test.ts:626-635) — containment-only pins, unaffected
   by adding a `--force` line (re-verified); new `--help` assertions belong in tests/unit/cli.test.ts only
   (WP03-owned).
9. **tests/unit/cli.test.ts:504-544 "stays green" pin vs new assertions** — no conflict: all four pins are
   containment checks on invocations that carry no `--force`; the discipline line only fires with `--force`; new
   assertions are additive `it` blocks in the same WP03-owned file (L4 answer, re-verified).
10. **tests/unit/invariants.test.ts:551** — `git add --force` is a git invocation, not a cassette-option pin; no
    collision with the new flag (new check this round).
11. **L4's sound-area answers** (no findings): lane mechanics/claim order (acyclic, claim.sh merges dependency
    lanes), model routing (ground-rule compliant, Never Fable), WP01 red-first = build-green only (acceptable —
    pure new module, unwired), cli.test.ts as --help-assertion home, WP03's 10 owned_files lane size (no lane-size
    limit exists), hand-back points (declared per ground rules). Do not re-raise.