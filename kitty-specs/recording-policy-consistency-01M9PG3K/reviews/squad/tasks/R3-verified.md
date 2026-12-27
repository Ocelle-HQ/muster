# R3-verified — M44 post-tasks squad, R2-fix verification round

Mission: recording-policy-consistency-01M9PG3K (Ocelle-HQ/muster#212, M44 of #204).
Repo: ~/ocelle-hq/muster-recording-policy-consistency, branch feat/recording-policy-consistency,
HEAD f78c073 ("docs(recording-policy): apply tasks-squad R2 fixes") verified via `git rev-parse`.
Read-only round: no repo edits, no commits. Working tree dirty with pre-existing entries only
(meta.json, status.events.jsonl, .bak) inside the mission dir; all four files touched by f78c073
are tracked-clean, so worktree == HEAD for the verified content. f78c073 touches exactly
issue-matrix.md (new), tasks.md, tasks/WP02…md, tasks/WP03…md — plan.md/spec.md/WP01/WP04
untouched, as the ledger fixes scope them. The commit message notes the fixer agent was cancelled
mid-round and the orchestrator completed + committed; verification below is against file content,
not the message. Ledger line anchors cite 8aed416; post-fix line numbers shifted — cited below.

## Per-entry verification

### R2-01 — P1 gating attribution — VERIFIED
tasks.md:26 now "P1 (gate order, gates WP01+WP03)"; stop condition tasks.md:32-33 "before
WP01/WP03 dispatch"; tasks.md:118 "P1 pre-step gates WP01+WP03". All three match the Fix text
substantively. No stale "gates WP03's mechanism" remains. Cross-refs: tasks.md:22-23 "before any
lane dispatch" intact and consistent; plan.md:143 "P1 (IC-02/IC-03, gate order)" makes no WP-gating
claim → no contradiction; WP01:38-40 reads "Phase 0 probes P1" with no stale gating claim; P2 line
untouched ("gates WP02's mechanism"). Ids WP01/T001, WP03/T009, IC-02/IC-03, D-03 unaffected.

### R2-02 — NFR-003 dispositioned — VERIFIED
Both Fix parts landed verbatim: WP02:76-77 hard rule "Credential source unchanged (NFR-003): the
warning names the unset env var, never its value; the repo's secret-shape test stays green." and
tasks.md:89-90 appended to the byte-unchanged-surface block. NFR-003 now appears in spec.md:61,
plan.md:19, tasks.md:89, WP02:76 — the ID is no longer dropped between spec and tasks. No
neighbouring hard rule disturbed (guard-drop / resolveApiKey / env-read rules intact).

### R2-03 — flip shape pinned (merged L4-F1+L2-1) — VERIFIED
Plan-shape branch taken (not the conditional succeeds branch): WP02:95-97 T003 "invert ONLY the
forbidden assertion at crosslayer.test.ts:88 (factory stays forbidden, exit stays 2) + add the
keyless-warning test…"; WP02 hard rules:82-84 "Flip shape pinned per plan IC-05: the forbidden
factory stays, only the forbidden assertion inverts, exit stays 2 (the throw travels the
:1606-1614 wrap path); the exit-0 evidence rides the new keyless-warning test."; tasks.md:127 T003
line carries the same pin. "(keyless record now succeeds)" removed everywhere (grep: zero hits).
Conditional branch correctly NOT taken: no `:90-91` added to WP03's hard-break inventory or region
table. Cross-refs consistent: plan.md:104 IC-05 unchanged (binding shape), WP03:96 churn list
starts at `:93-94` (excludes `:88`, matching tasks.md:7/17 split per R2-15), region-table WP02 row
":93 stays untouched by WP02" still true. R2-03+R2-04 jointly landed as required.

### R2-04 — warning-test target strategy — VERIFIED
One sentence pinned in three places, all matching the Fix text: tasks.md:127 ("recording into a
fresh target directory (or a separate it block — fresh root per beforeEach, churn-free)"),
WP02:80-81 ("recording into a fresh target directory or a separate it block"), WP02 T003 subtask
and WP03 note "Any WP02-added record site in crosslayer.test.ts (the keyless-warning test) is
threaded per the per-invoke principle" (hard rules) + tasks.md:139 T011 "(incl. capped-record
per-invoke; WP02-added crosslayer record sites)". Consistent with R2-03's plan shape (`:90` stays
the first record on the shared tape → green under WP03); no IC-05 inventory contradiction.

### R2-05 — `:93`/`:94` orphan + region pin — VERIFIED
Option (i) taken, matching the Fix: tasks.md:48 region row now "`:93-94`, `:131-132`" with the
split description ("refusal-without-`--force` + threaded-`--force` re-record, keeping the `:94`
coordinates assertion green"); WP03:102-104 hard break updated from "`:93` (re-record exit 0 →
refusal…)" to "`:93-94` (split per the R2-01 pattern: …)". Option (ii) (silent-coverage
reclassification) correctly not taken. Consistent with R2-03's flip pin and the R2-04 fresh-target
strategy (no `:90` churn). Region table WP02 row still cites ":93" while WP03's row says ":93-94"
— cosmetic asymmetry in a pre-existing row, not a contradiction (WP02's region is :85-96 with the
untouched-note; WP03 owns :93-94 after merge).

### R2-06 — P1 probe over-promise — VERIFIED
tasks.md:29-31 reworded verbatim per the Fix: "confirm the memory-family hard breaks appear as
listed and the `:272` pin stays green; remaining inventories are mechanism-derived." Stop condition
retained (now "before WP01/WP03 dispatch" per R2-01). Observation (not a defect): plan.md:143
still carries the older "confirm the hard-break inventory matches R3's list exactly" — pre-existing
plan text; the ledger cited plan.md:143 as a confirmed anchor and scoped R2-06's fix to the tasks
side, and the plan is R6-PASS'd (untouched this round). Not introduced by f78c073; do-not-propagate
class.

### R2-07 — BD-005 record-only gating — VERIFIED
Both sites appended verbatim per the Fix: WP03:85-87 "Gated to record mode (BD-005: fires on the
record path only, never under `--replay` — the target exists by definition on replay)." and
tasks.md:138 T010 with the same qualifier. Consistent with plan.md:87 IC-03 Relevant requirements
and spec.md BD-005/FR-003 (both untouched). WP03's capped-exclusion clause intact.

### R2-08 — issue-matrix.md — VERIFIED
kitty-specs/recording-policy-consistency-01M9PG3K/issue-matrix.md exists at HEAD (new in f78c073).
#212 row present with verdict `in-mission` ("the mission PR will carry Closes #212; verdict flips
to `fixed` at merge"). Row-completeness checked against spec.md issue references: spec.md references
exactly #98, #203, #204, #206, #210, #211, #212, #213, #218 (uniq -c) and the matrix has exactly
one row per each — 9/9, no extras, no missing. tasks.md:104 issue-matrix gate unchanged and now
resolves to a real file. Cosmetic: file lacks a trailing newline.

### R2-09 — fileName/indexName dedup in WP03 — VERIFIED
Both Fix parts landed: WP03 Read-first now "IC-02 (helper shape + fileName/indexName canonical),
IC-03 (…)" (WP03:56-57); hard-rule bullet "Replace the duplicate `fileName`/`indexName` definitions
at `memory-cassette.ts:45-46` / `skill-heartbeat-cassette.ts:45-46` with imports from the helper
(D-03 authority, R2-16)" (WP03:68-69). WP01 unchanged (its dedup-responsibility statement at
WP01:56-58 remains true and is now mirrored). No contradiction with WP03's other hard rules.

### R2-10 — BD-004 add-a-case shape — VERIFIED
WP03:127-128 new-offline-tests bullet extended verbatim: "memory-family refusal (incl. the
add-a-case shape — existing suite dir, new case id, no `--force` → exit 2, index unchanged) +
uncapped-behave refusal (F-03), red-first (T008)"; T008 subtask likewise ("memory family re-record
+ add-a-case shape"). tasks.md:136 T008 summary line unchanged — consistent with the ledger's fix
scope (the test-shape detail lives in the WP doc). No conflict with IC-05 survivor lists.

### R2-11 — R2-14 adjacency pointer in WP03 — VERIFIED
WP03:78-79, inside the F-04 dead-code bullet, carries verbatim: "`optionalFile` `:48-57` is
hunk-adjacent to M43 #211 WP1's throw `:56` in the same function (R2-14) — keep the deletion
minimal; the orchestrator holds the coordination note." Placement matches the Fix (hard rules at
the F-04 bullet). Orchestration-level notes (tasks.md:108-110, plan Pins) untouched per the
do-not-propagate item 7.

### R2-12 — DECISION recorded — VERIFIED
tasks.md:50-54 records the decision as reviewer-level region enforcement with the exact reject rule
("the reviewer brief diffs the two shared files against this table — any edit outside the declared
region = reject") and explicitly disclaims mechanical support: "`scopecheck.py` is file-level only
(no mechanical region support)". Ordering guard preserved ("Strict WP02-before-WP03 ordering
remains the clobbering guard"). Grep confirms the only other scopecheck mention (tasks.md:85) is
the file-level owned_files refusal — consistent, no file anywhere claims mechanical region support.
(The ocelle-implement skill carries no reviewer-brief file; the decision is recorded at the protocol
level in tasks.md, which the commit message states was the orchestrator's recording point.)

### R2-13 — pre-WP02 anchor drift note — VERIFIED
Fix text landed in both required places: region-table note tasks.md:50-51 ("Line anchors in this
table are pre-WP02 line numbers — WP02's T003/T005 edits shift them; locate regions by content/it-
block name after the WP02 merge.") and WP03 hard rules:130-131 ("Anchors in this file are pre-WP02
line numbers…"), plus WP03 T011 subtask. Consistent with R2-12's reviewer-level enforcement
(stale anchors no longer weaken the enforcement mechanism silently).

### R2-14 — force-push gate in History fold — VERIFIED
tasks.md:95-97 History-fold bullet appended verbatim per the Fix: "Force-push of the folded branch
needs the operator's go-ahead (ocelle-implement SKILL.md / ground rules) unless already
authorized." Operator-steps line scoped per the Fix: tasks.md:109 "None required for this mission's
PR (no secrets/settings/approvals)." Byte-identical-tree + backup-ref clauses intact.

### R2-15 — tasks.md:17 churn share — VERIFIED
tasks.md:17 now reads "…WP03's share of test churn (IC-05 minus WP02's crosslayer flip)" — exact
match to the Fix. No longer contradicts tasks.md:7 ("IC-05's churn rides its behavior WPs"),
plan.md:104 (`:88` among IC-05 hard breaks, performed by WP02 T003) or WP03:96 (churn starts at
`:93`).

## Verdict

**All verified.** R2-01…R2-15 (15/15): 15 VERIFIED, 0 DEFECT, 0 PARTIAL. issue-matrix.md present
with the #212 in-mission row and exactly one row per each of the 9 issues referenced in spec.md.
No new contradictions between tasks.md / tasks/WP0*.md / plan.md / spec.md; plan.md and spec.md
were correctly left untouched (ledger scoped all fixes to tasks artifacts + the new matrix).
Non-defect observations: plan.md:143 retains the pre-R2 "matches R3's list exactly" probe wording
(ledger-scoped out, pre-existing); region-table WP02 row cites ":93" vs WP03's ":93-94" (cosmetic);
issue-matrix.md lacks a trailing newline; commit 8aed416's subject carries the wrong mission handle
01M9PG3J (known wart, history-fold scope — f78c073's own message uses 01M9PG3K correctly).
