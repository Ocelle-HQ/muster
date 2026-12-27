# R3-refute-b — M44 post-tasks squad, refutation round (refuter B)

Mission: recording-policy-consistency-01M9PG3K (Ocelle-HQ/muster#212, M44 of #204).
Repo: ~/ocelle-hq/muster-recording-policy-consistency, branch feat/recording-policy-consistency.
States: pre-fix 8aed416 (via `git show`), post-fix f78c073 = HEAD (working tree; mission files tracked-clean,
meta.json/status.events.jsonl dirty = migration noise, ignored). Read-only round: no edits, no commits.
Scope: R2-03…R2-11, R2-13, R2-14, R2-15 of /tmp/ocelle-m44-tasks-squad/R2-merged.md (12 rows, all sev3-and-below).
Ordering note: the R2 fixes were already applied at f78c073 before this refutation round, so each row is judged
on (a) whether the cited defect was real at 8aed416 and (b) whether the f78c073 fix addresses it.

## Verdicts

| Row | Sev | Verdict | Pre-fix anchor (8aed416, re-opened) | Post-fix evidence (f78c073, re-opened) |
|-----|-----|---------|--------------------------------------|----------------------------------------|
| R2-03 | sev3 | **SURVIVES** | WP02:88-89 "(keyless record now succeeds)" contradicts plan.md:104 IC-05 (plan.md untouched by fix commit; `:88` forbidden-assertion-inverts, no `:90` in any IC-05 list) | WP02 hard rules + T003 pin the flip shape ("factory stays `forbidden`, exit stays 2 — only the `:88` forbidden assertion inverts"); tasks.md T003 carries the same; "now succeeds" phrase gone from the mission dir (grep: zero hits) |
| R2-04 | sev3 | **SURVIVES** | WP02:80-82 "natural home is the `:85-96` sequence" — no target strategy; test would publish into the shared per-test tape | WP02: "recording into a fresh target directory or a separate `it` block" (hard rules + T003); tasks.md T003 same; WP03 hard rules: "Any WP02-added record site in `crosslayer.test.ts` (the keyless-warning test) is threaded per the per-invoke principle"; tasks.md T011 "incl. … WP02-added crosslayer record sites" |
| R2-05 | sev3 | **SURVIVES** | tasks.md:46 region ":93, :131-132" (no `:94`); WP03:96 pin ":93 (re-record exit 0 → refusal)" — `:94` coordinates assertion orphaned by the refusal flip, no shape mandated | Region row now "`:93-94`, `:131-132`" with the split ("`:93` refusal-without-`--force` + threaded-`--force` re-record, keeping the `:94` `coordinates` assertion green") in both tasks.md and WP03's hard-break list — ledger fix option (i), verbatim |
| R2-06 | sev3 | **SURVIVES** | tasks.md:26-32 "confirm the hard-break inventory matches IC-05's list exactly" from a probe that runs only skills.test.ts + memory.test.ts | tasks.md P1 reworded: "confirm the memory-family hard breaks appear as listed and the `:272` pin stays green; remaining inventories are mechanism-derived" (residual noted below, below threshold) |
| R2-07 | sev3 | **SURVIVES** | WP03:74-80 pre-flight bullet + tasks.md:129 T010 — placement/convention/capped-exclusion, no record-mode qualifier; `doBehaveRun` serves replay, so an ungated pre-flight fires under `--replay` | Both sites now carry "Gated to record mode (BD-005: fires on the record path only, never under `--replay` — the target exists by definition on replay)" — verbatim |
| R2-08 | sev3 | **SURVIVES** | `git ls-tree 8aed416:<mission-dir>` — no issue-matrix.md (decisions, meta.json, plan.md, research.md, reviews, spec.md, status.events.jsonl, tasks.md, tasks/); tasks.md:94-95 gates on it | issue-matrix.md added at f78c073 (17 lines): #212 row `in-mission` ("verdict flips to `fixed` at merge") + 8 sibling rows (#204/#203/#210/#211/#213/#206/#218/#98) + verdict vocabulary; the tasks.md gate now resolves |
| R2-09 | sev3 | **SURVIVES** | WP03:56-58 Read-first (IC-03/IC-04/IC-05/P1 — IC-02 absent); WP03:64 "Consume WP01's helper" never mentions replacing the duplicates; duplicate definitions at memory-cassette.ts:45-46 / skill-heartbeat-cassette.ts:45-46 (src untouched by the fix commit — anchors hold) | WP03 Read-first now "IC-02 (helper shape + fileName/indexName canonical)"; hard-rule line "Replace the duplicate `fileName`/`indexName` definitions at `memory-cassette.ts:45-46` / `skill-heartbeat-cassette.ts:45-46` with imports from the helper (D-03 authority, R2-16)" — verbatim |
| R2-10 | sev3 | **SURVIVES** | WP03:116-117 test scope "memory-family refusal + uncapped-behave refusal" — no add-a-case shape; memory.test.ts re-record tests all have case files present (src untouched) | WP03 + T008 now "memory-family refusal (incl. the add-a-case shape — existing suite dir, new case id, no `--force` → exit 2, index unchanged)" / "memory family re-record + add-a-case shape" |
| R2-11 | sev2 | **SURVIVES** | WP03:70 F-04 bullet cites the `optionalFile` `:48-50` branch with no adjacency note; the R2-14 note lives only in plan.md:148 (Pins), not in WP03's Read-first | WP03 F-04 bullet now carries "`optionalFile` `:48-57` is hunk-adjacent to M43 #211 WP1's throw `:56` in the same function (R2-14) — keep the deletion minimal; the orchestrator holds the coordination note." — verbatim; issue-matrix.md #211 row carries the same coordination note at the orchestration level |
| R2-13 | sev2 | **SURVIVES** | WP03:96 only `:93` carries "(region after WP02)"; no drift note on ":131-132" (WP03:104-106) or ":2941-2955" (WP03:83); WP02 T003/T005 edits shift the lines | tasks.md region table: "Line anchors in this table are pre-WP02 line numbers — WP02's T003/T005 edits shift them; locate regions by content/it-block name after the WP02 merge."; WP03 carries the same file-level note |
| R2-14 | sev2 | **SURVIVES** | tasks.md:85-87 History-fold bullet — byte-identical-tree check + backup ref, no force-push gate; tasks.md:97-99 "None required for this mission's PR" unscoped | tasks.md:95-97 "Force-push of the folded branch needs the operator's go-ahead (ocelle-implement SKILL.md / ground rules) unless already authorized."; Operator steps now "None required for this mission's PR (no secrets/settings/approvals)" |
| R2-15 | sev1 | **SURVIVES** | tasks.md:17 "full test churn (IC-03/IC-04/IC-05)" contradicts tasks.md:7 ("IC-05's churn rides its behavior WPs") and plan.md:104 (`:88` flip is WP02's) | tasks.md:17 now "WP03's share of test churn (IC-05 minus WP02's crosslayer flip)" — matches the ledger fix text |

**12/12 SURVIVES; 0 REFUTED.** Every cited anchor re-opened in both states this round; every fix landed at
f78c073 verbatim or near-verbatim per its ledger fix text. R2-03's conditional branch (the "succeeds" shape +
`:90-91` inventory extension) was correctly NOT taken — the plan's binding shape was pinned instead.
R2-12's DECISION was folded into the region-table note ("Region enforcement is reviewer-level: `scopecheck.py`
is file-level only…") — not my row, recorded for completeness.

## Notes (below sev2 threshold — not N findings)

1. **plan.md:143 residual (R2-06):** the P1 reword landed only in tasks.md; plan.md:143 still says "confirm the
   hard-break inventory matches R3's list exactly". plan.md is the frozen R6-PASS artifact and tasks.md P1 is
   the executed spec — label-level only, same severity class as the row itself.
2. **"R2-16" citation (R2-09 fix text):** resolves — `reviews/squad/plan/R2-merged.md` (plan-round ledger, in
   repo) defines R2-16 (REJ upheld, D-03 delegated authority) and WP01:58 cites it consistently. Not dangling.
3. **plan.md:104 vs the `:93-94` split (R2-05):** the plan's IC-05 list still names `:93` alone; the split
   keeps `:93` a hard break and leaves `:94` green, so the plan inventory remains literally correct — no
   drift.
4. The repo also contains a *planning-round* `reviews/squad/plan/R3-refute-B.md` (different ledger, different
   round) — no collision with this file.

## N-findings sweep

Swept the four touched files (tasks.md, WP02, WP03, issue-matrix.md) at f78c073 for anything the rows missed
at sev2+: **none.** Cross-checks run: region-table consistency with WP02/WP03 hard rules (flip shape, split,
fresh-target strategy, drift notes all agree); residual-phrase grep ("now succeeds", "matches IC-05's list
exactly", "full test churn") — zero hits in the mission dir; issue-matrix rows consistent with spec C-003/C-004
sibling facts and the tasks.md gate; WP03 T010/T011 lines consistent with the WP03 hard rules.

## Summary

12/12 rows SURVIVE (R2-03…R2-11, R2-13, R2-14, R2-15): all defects real at 8aed416, all fixes applied and
verified at f78c073. 0 new sev2+ findings in the touched files. Repo untouched (read-only).
