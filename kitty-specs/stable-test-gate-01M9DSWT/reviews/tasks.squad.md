# Post-tasks squad record — stable-test-gate-01M9DSWT (tasks phase)

**Point-cut**: tasks.md + every WP prompt (tasks/WP01..WP11*.md) + lanes.json.
**Artifacts reviewed at**: HEAD `fa1696c`, branch `feat/stable-test-gate`, plus the uncommitted
post-tasks errata — this commit carries both the errata and this record (plan-squad co-commit
precedent `5391b67`): the record cites the errata'd tree state, so the two share a tree state.
spec.md (revised post-spec squad `e76e961`; plan-squad errata `5391b67`), plan.md + research.md
(errata'd), and every cited source/test file.
**Mission**: Ocelle-HQ/muster#205 (M37 stable-test-gate, release programme #204 wave 1).

## Lens roster (R1)

| Lens | Seat question | Seat | Output (scratch) | Findings |
|---|---|---|---|---|
| L1 | Task executability & anchor accuracy: can each of the 11 WPs execute as written at HEAD? Every anchor verified against the real tree | scout (read-only; session pool model — per-seat model selection unavailable in this harness; departure from the squad.md Sonnet row recorded, per plan-squad ruling 5) | `/tmp/oc-m37-tasks-squad/R1-L1.md` | 5 (F1-F5) |
| L2 | Coverage & traceability: spec IDs, plan-squad carried items 1–7, site-table ownership, issue #205 acceptance, decision traceability, subtask coverage | scout (read-only; same note) | `R1-L2.md` | 2 (F1-F2) |
| L3 | Orchestration soundness & execution hazards: will the implement phase run without deadlock, lane conflict, or ordering hazard? | scout (read-only; same note) | `R1-L3.md` | 7 (F1-F7) |

All three lenses ran read-only and returned inline; the orchestrator persisted their outputs
verbatim to the scratch paths above. R2/R3 seats are `reviewer` agents (same model note); R5 is
a fresh `reviewer` seat — dispatched twice, see Round summary.

## Round summary

- **R1** (3 lenses, parallel): **14 findings** — L1: 5, L2: 2, L3: 7. No sev3+ from any lens.
- **R2** (merge/dedupe/label, reviewer, HEAD-verified every anchor itself): **13 merged items**
  from the 14 lens findings (1 corroborating pair merged: L1-F2 ≡ L3-F5, the dotted site-6
  prefix). Severity: 7×SEV2 (R2-01 parser-invisible dependency declarations, R2-02 dotted prefix,
  R2-03 WP10 range labels, R2-06 SC-003 unanchored, R2-08 WP03 staging race, R2-09 fallback
  ownership, R2-10 expected-red window), 6×SEV1 (R2-04 RunCliOptions range, R2-05 `pnpm vitest`
  [REJ], R2-07 decision-ID traceability, R2-11 cleanup unevenness, R2-12 merge-order waves,
  R2-13 unnamed mission merge). Labels: **12 FIX, 0 DECISION, 1 REJ**. One evidence-based
  re-grade (R2-07 sev2→sev1, stated in-item). Record: `/tmp/oc-m37-tasks-squad/R2-merged.md`.
- **R3** (refutation, reviewer, two seats): seat B (fix items) **7 SURVIVES / 3 WEAKENED /
  3 REFUTED** of 13. Seat A (labels & meta-claims) confirmed the severity recount (7×sev2 +
  6×sev1, 0×sev3+), upheld the REJ (R2-05, empirically: pnpm 10.27.0 resolves non-script commands
  via `node_modules/.bin`) and the 0-DECISION label (five nearest candidates stress-tested), and
  added three fresh-sweep findings: **N-1** (R2-01's proposed fix shape is unparseable — the
  bold-inside colon leaks into the value capture; the colon must sit outside the bold), **N-2**
  (WP03's unpinned staging mechanism can add a hit to the SC-002 end-state grep), **N-3**
  (R2-04's fix would leave research.md:72's identical `:207-221` citation stale). Adjudications
  1–6: two DISAGREED on evidence details — the sev1↔sev2 inter-lens paperover (merged sev2
  independently defensible), and the research.md:128 "slip" which is itself a false correction
  (the P1 row *is* :128; L3's cite was correct). Records: `R3-refute-fixes.md`,
  `R3-refute-labels.md`.
- **R4** (fixer = phase author/orchestrator): **16/16 dispositions applied** (13 R2 items +
  N-1..N-3) to tasks.md, the WP03/04/05/08/09/10 prompts, and research.md — 8 files, +74/−35.
  Key shapes: the 11 dependency lines split with the colon OUTSIDE the bold (N-1); the WP03 T012
  constraints bullet carries both the citation-shape basename constraint (R2-08) and the
  `mkdtemp(join(process.cwd(), …))` mechanism prohibition (N-2); cleanup verification added to
  the four deficient prompts and mirrored in the tasks.md rows/checklists (R2-11 amended form per
  R3-B); merge-order restated to lanes.json semantics plus the expected-red-window and
  mission-merge bullets (R2-10/12/13); SC-003 anchored (R2-06); hand-back point 1 carries the
  fallback ownership plan (R2-09). Parser re-run (3.2.5): `{'WP02': ['WP01'], <rest>: []}` —
  exact. Log: `/tmp/oc-m37-tasks-squad/R4-dispositions.md` — its R2-01 "Where" line numbers and
  one R2-08 prose clause were corrected post-R5 per obs-1/obs-2 below.
- **R5** (verification, fresh reviewer seat): **16/16 rows verified, 0 partial, 0 regressed**;
  mandatory checks all PASS — parser exact; T001–T043 three-way agreement (index ↔ checklists ↔
  frontmatter); all 11 site rows owned by exactly one WP; every spec ID traceable to a WP prompt
  or named operator step; markdown integrity clean across the full diff; fresh source-anchor
  sweep clean — the errata's own factual claims verified empirically against the real tree
  (including the `trigger.ts` citation-shape claim, `:207-222`, and zero source drift since
  `0909a6b`), **zero new findings**. Two record-level observations, both in the R4 scratch prose
  and not in the artifacts: **obs-1** R2-01's "Where" line numbers stale by a uniform +5;
  **obs-2** R2-08's disposition prose one explanatory clause wider than the applied bullet (its
  spec.md:59 cite pointed at the C-004 premise paragraph, not the gate premise). Both corrected
  in the scratch log before the co-commit. The first R5 seat parked mid-run at 42 records without
  publishing a verdict (transcript `history://R5Verify`); this seat re-ran every check itself and
  wrote its verdict incrementally. Record: `/tmp/oc-m37-tasks-squad/R5-verification.md`.
- **R6 gate** (orchestrator): **PASS**. 14 lens findings → 13 merged + 3 new → 16 dispositions
  applied → 16/16 verified → zero new findings → no residual above sev3, no anchored row
  partial/regressed. No open operator decisions; the one deferred decision point (P1 fallback
  activation) is recorded with its ownership plan (tasks hand-back point 1). Carried to analyze:
  nothing above sev3 (see below).

## Operator decisions

**None this round.** 0 DECISION items from R2; R3-A's stress test of the five nearest candidates
(R2-08 staging constraint, R2-09 fallback ownership, R2-13 mission-merge naming, R2-01 parser
fix, R2-10 red-window note) confirms all are technical/authorial inside settled decisions — the
one genuine operator judgment (P1-fallback activation) was already recorded as a deferred
decision point at plan time (plan.squad.md) and carries an ownership plan after R2-09. No
Decision Moments opened; no DM ULIDs to record.

## Orchestrator rulings

1. **R2-04** (refuted by R3-B): the range extension was applied to WP09:44 + research.md:72
   anyway — inert, factually exact (`RunCliOptions` closes at `src/cli/index.ts:222`), and it
   pre-empts N-3's WP09↔research divergence.
2. **R2-07** (refuted by R3-B): the `Binding decisions honored` note (tasks.md:12-14) + WP03
   `(OD-001 superseded)` were applied anyway — inert traceability insurance under the broad
   reading of carried item 6 (R3-A adjudication 3a); no semantic change.
3. **R2-05**: REJ upheld; no action.
4. **R5 seat**: fresh reviewer seat dispatched twice — the first parked mid-run at 42 records
   without publishing; the second re-ran every check itself. Both within the operator's
   4-subagent cap (none running at dispatch).
5. **Co-commit**: errata + this record ship in one commit (plan-squad precedent `5391b67`).

## Carried to next phase (analyze)

Nothing above sev3. All 16 dispositions verified; zero new findings; markdown integrity and
cross-artifact consistency confirmed. The analyze step's freshness inputs (spec.md, plan.md,
tasks.md, charter) are final at this commit.

## Files

- Errata (this commit): tasks.md, tasks/WP03-invariants-walk-and-read-tolerance.md,
  tasks/WP04-binding-cli-site-migration.md, tasks/WP05-binding-privacy-site-migration.md,
  tasks/WP08-privacy-site-5-6-migration.md, tasks/WP09-rule-pack-cli-verdict-comment.md,
  tasks/WP10-static-projections-site-migration.md, research.md.
- Squad working files (scratch, not committed): `/tmp/oc-m37-tasks-squad/` — brief-L1/L2/L3,
  brief-R2, brief-R3A/R3B, R1-L1/L2/L3, R2-merged, R3-refute-fixes, R3-refute-labels,
  R4-dispositions, R5-verification.
- This record: `kitty-specs/stable-test-gate-01M9DSWT/reviews/tasks.squad.md`.