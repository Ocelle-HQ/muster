# Post-plan squad record — stable-test-gate-01M9DSWT (plan phase)

**Point-cut**: plan.md + research.md (this mission's plan carries the data-model/contracts/
quickstart content inside plan.md's own sections; no separate files exist).
**Artifacts reviewed at**: HEAD `ca4804a`, branch `feat/stable-test-gate` — plan.md +
research.md (`b1ba466`/`ca4804a`), spec.md (`e76e961`, revised after the post-spec squad),
charter (`.kittify/charter/charter.md`), lockfile, and every cited source/test file.
**Mission**: Ocelle-HQ/muster#205 (M37 stable-test-gate, release programme #204 wave 1).

## Lens roster (R1)

| Lens | Seat question | Seat | Output (scratch) | Findings |
|---|---|---|---|---|
| L1 | Plan feasibility: can IC-01..IC-06 execute as written? Mechanism pins verified at HEAD? | scout (read-only; session pool model — per-seat model selection unavailable in this harness; departure from the squad.md Sonnet row recorded) | `/tmp/oc-m37-plan-squad/R1-L1.md` | 4 (F1-F4) |
| L2 | Traceability & ownership: spec↔IC mapping both directions; lane file-ownership disjointness; charter check | scout (read-only; same note) | `R1-L2.md` | 4 (F1-F4) |
| L3 | Verification cost & evidence soundness: probe schedule P1/P2/P3; NFR-002 gate executability; supply-chain claim; anchor sweep | scout (read-only; same note) | `R1-L3.md` | 5 (F1-F5) |

All three lenses ran read-only and returned inline (no write tool in seat); the orchestrator
persisted their outputs verbatim to the scratch paths above. R2/R3/R5 seats are `reviewer`
agents (read-only toolsets, same model note).

## Round summary

- **R1** (3 lenses, parallel): **13 findings** — L1: 4, L2: 4, L3: 5. Anchor sweep across the
  plan's citations: 25 MATCH / 2 DRIFT (both drifts = wrong citation path, content real).
  No SEV4/5 from any lens: the plan is satisfiable as written at HEAD.
- **R2** (merge/dedupe/label, reviewer, HEAD-verified every anchor itself): **10 merged items**
  from the 13 lens findings (3 corroborations merged: site-9 ownership hole L1-F1+L2-F1,
  capped-record citation L1-F3+L3-F1, ajv pin L1-F2+L3-F2; 7 single-lens verified
  independently). Severity: 3×SEV3 (R2-01 site-9 unowned, R2-08 no same-SHA rule, R2-10 P1
  contingency unpinned), 5×SEV2 (R2-02 ajv, R2-03 citation path+span, R2-05 C-002/C-003/SC-004
  unanchored, R2-06 NFR-003 scope declaration, R2-09 wall-duration conflict), 2×SEV1
  (R2-04 bare `index.ts` cite, R2-07 Charter Check gate labeling). Labels: **10 FIX, 0 DECISION,
  0 REJ**. Record: `/tmp/oc-m37-plan-squad/R2-merged.md` (its "11 lens findings" line is an
  arithmetic erratum — corrected to 13 by R3; working file left as written).
- **R3** (refutation, reviewer): **9 SURVIVES, 1 WEAKENED, 0 REFUTED**. R2-05's claim
  overreached ("SC-004's only change-requiring clause" → corrected: "the only clause requiring a
  change no IC lists"); substance intact. Meta-claims attacked: "11 lens findings" REFUTED as an
  arithmetic erratum (**13** = 4+4+5; the record's own 3×2+7 parenthetical implied 13) — every
  lens finding maps to a merged item, nothing dropped; "0 DECISION" HOLDS (three nearest
  candidates stress-tested); "no unsatisfiable requirement" HOLDS (site-9 chain re-traced
  end-to-end; SC-002 grep-verifiability attack dismissed via FR-002's dev@6ac978a anchor); no
  material missed findings. Record: `R3-refutation.md`.
- **R4** (fixer = phase author/orchestrator): errata applied to all three artifacts —
  plan.md (15 edits: Summary site set 1/2/8/9; carried-item 4 amendment with supersession note;
  ajv pin; capped-record citation; gate-5 relabel; Project-Structure line 9; IC-map coverage note;
  IC-02 P1 contingency; IC-04 C-002/C-003 + scope-declaration caveat; IC-05 soul-input-root
  surfaces/ownership + qualified cite; IC-06 same-SHA rule + wall-duration reconciliation),
  spec.md (FR-003 citation, NFR-002 single-SHA rule, NFR-004 + site-5 qualified cites, plan-squad
  errata paragraph), research.md (ajv, site-5/site-8 qualified cites, capped-record citation,
  P1 fallback, P3 site 9, wall-duration roles). Errata and this record are committed **together
  in one commit** (spec-phase precedent `e76e961`), which resolves R5's only finding: spec.md's
  errata paragraph cites this record, so the two must ship in the same tree state.
- **R5** (verification, reviewer, fresh seat): **10/10 errata OK** — every FIX applied where the
  FIX said, all R3 corrections reflected, all new citations re-verified exact at HEAD (`capped-record
  :11-21` span, `src/cli/index.ts:390-396`/`:2866`/`:2895`, lockfile ajv 8.20.0, the three
  `.ts`-only `vi.mock` precedents), markdown integrity and cross-artifact consistency hold,
  falsification attempts found no wrong or overreaching sentence. One P2 finding: spec.md's
  errata paragraph cited `reviews/plan.squad.md` before it existed — resolved by the co-commit
  above (the citation resolves within the same commit; no tree state ever dangles). Record:
  `/tmp/oc-m37-plan-squad/R5-verification.md`.
- **R6 gate** (orchestrator): **PASS**. The plan phase survives adversarial review: 13 lens
  findings → 10 merged items → 0 refuted → errata verified 10/10 → one staging P2 resolved by
  co-commit. No unsatisfiable requirement at HEAD `ca4804a`; no open operator decisions; one
  deferred decision point recorded (P1 contingency, below). Carried to tasks: the 7 items listed
  below.

## Operator decisions

**None this round.** 0 DECISION items from R2; R3's stress test of the three nearest candidates
(R2-06 scope interpretation, R2-08 gate strictness, R2-10 conditional fallback) confirms none is
an operator Decision Moment at plan time. **Deferred decision point (recorded, not opened)**: if
probe P1 shows in-process `vi.mock` interception does not reach the `.mjs` module graph, the
child-process `--import` fallback becomes the pinned FR-003 evidence mechanism and FR-003/SC-001's
"in-process" wording needs a spec erratum — an operator call taken at implementation time with
P1's evidence in hand (plan-squad R2-10; contingency pinned in plan.md IC-02 + research.md P1).

## Orchestrator rulings

1. **R2-06**: keep the keep-verdict comments at sites 5/7 + one-sentence scope declaration in
   IC-04 risks. The lens's deviation/charter-exception framing is refuted (comments sit inside
   NFR-003's staging zones; Exception Policy not triggered); the locative reading is the author's
   judgment and the caveat is recorded in IC-04 so a class-wise reading would route to a
   one-line work-log justification instead of comment removal.
2. **R2-08**: the same-SHA/restart rule is applied on both sides — plan.md IC-06 (execution rule)
   and spec.md NFR-002 (via the plan-squad errata paragraph; spec.md is a locked artifact, so the
   spec-side change is routed through errata exactly as R3 required). A restart re-establishes the
   single-tree condition; it is not a retry (BD-002 intact).
3. **R3 arithmetic erratum accepted**: the squad record states **13** lens findings (the R2
   record's "11" was wrong; corrected here, R2's own working file left as written with the
   correction noted).
4. **Site-set drift supersession**: plan.md's carried-item 4 ("Sites 1/2") came from
   `spec.squad.md:144`; the living plan now aligns with the spec's own NFR-004/site-table row 9
   ("sites 1 and 9") + OD-004 site 8 → redesign set **1/2/8/9**. The historical squad record is
   not rewritten; the amendment supersedes it in the living plan (noted in plan.md carried-item 4).
5. **Model routing**: seats ran on the session's configured subagent pool; per-seat model
   selection is not available in this harness. Recorded as a departure from the squad.md model
   column (R1 Sonnet / R2 Opus / R5 Opus rows); findings quality was preserved by full
   HEAD re-derivation at every seat.
6. **R5 P2 disposition**: co-commit (errata + this record in one commit) rather than re-pointing
   the citation — the record must exist for the errata paragraph's audit reference to resolve, and
   splitting the commits would leave a dangling reference in the interim tree.

## Carried to tasks

1. **Site-9 ownership**: `soul-input-root.test.ts:65` redesign belongs to the soul-input-root
   per-file WP (IC-04+IC-05 merged); the tasks-phase shared-file protocol and WP prompts must
   carry it (R2-01/R3).
2. **Ten-run gate**: single-SHA/restart rule (IC-06 + spec NFR-002); the gate itself remains an
   operator step, not a lane WP.
3. **P1 contingency**: the conditional fallback is pinned (IC-02 risks + research P1 row); the
   deferred operator decision above rides with it.
4. **Wall-duration roles**: probe time = pre-change baseline (research.md); gate run 1 = official
   post-change number (both artifacts) — tasks-phase expectations must not mix them.
5. **Supply chain**: ajv `^8.17.1` → lockfile-resolved **8.20.0**; "no new dependencies" stands.
6. **Requirement traceability**: all 16 spec IDs now anchored (C-002/C-003 in IC-04; SC-004 via
   the IC-map coverage note across IC-04/IC-05/Charter Check); tasks.md must keep every ID
   traceable to a WP or a named operator step.
7. **Keep-verdict comments** at sites 5/7 are in-scope documentation (R2-06 declaration in
   IC-04 risks); NFR-003's scope is unchanged.

## Artifacts and transcripts

- Scratch (working files): `/tmp/oc-m37-plan-squad/R1-L1.md`, `R1-L2.md`, `R1-L3.md`,
  `R2-merged.md`, `R3-refutation.md`, `R5-verification.md`.
- Transcripts: `history://R1PlanFeasibility`, `history://R1PlanTraceability`,
  `history://R1PlanVerification`, `history://R2PlanMerge`, `history://R3PlanRefute`,
  `history://R5PlanVerify`.
- Errata + this record: one commit on `feat/stable-test-gate` (see `git log`; the errata hunks
  are the plan.md/spec.md/research.md changes described in R4 above).
- This record: `kitty-specs/stable-test-gate-01M9DSWT/reviews/plan.squad.md`.