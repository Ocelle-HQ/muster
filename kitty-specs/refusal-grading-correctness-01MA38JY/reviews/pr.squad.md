# Pre-merge squad record — refusal-grading-correctness-01MA38JY (issue #234)

Point-cut: pre-merge, over the integrated implementation diff
(`kitty/mission-refusal-grading-correctness-01MA38JY` vs `origin/dev` @ `2208901`,
merge-base == origin/dev tip, zero conflict surface). R1-R3 report-only per
`references/squad.md`; no fix round inside the squad.

Model routing deviation (all seats): ground rules name Sonnet (R1 lenses) /
Opus (R2, R3); the harness pool runs spark/Qwen4-35B-A3B:high. Recorded in
every seat header.

## R1 — lenses (parallel, report-only)

| Lens | Profile | Question | Source |
|---|---|---|---|
| R1-L1 | paula-patterns (charter-activated) | blast radius / owned-files fidelity | `R1-L1.md` |
| R1-L2 | lexical-larry (built-in, not charter-activated — noted) | spec→code traceability | `R1-L2.md` |
| R1-L3 | architect-alphonso | CI / supply chain / release surface | `R1-L3.md` |

Severity counts: R1-L1 0 sev1 · 0 sev2 · 1 sev3 · 4 info; R1-L2 0 sev1 ·
0 sev2 · 1 sev3 · 4 info; R1-L3 0 sev1 · 0 sev2 · 1 sev3 · 2 info.
Scratch copies: `/tmp/ocelle-wave1-233-234-237/m52-pr-squad/`.

## R2 — merge seat

reviewer-renata (built-in; charter names no separate merge profile). Verdict
**MERGEABLE**: 0 sev1 · 0 sev2 · 3 sev3 (carried from R1, re-verified) · 3
info. Fast-forward-mergeable today; re-verify at PR-open. Fold warning:
`f4d6c6a` is typed `fix:` but carries the merged-golden sha256 pins — the
fold keep-set keys on file scope, not commit-type prefix, or golden tests
desync. New info: `.kittify/evidence/` is untracked and not gitignored (one
`git add -A` from leaking; housekeeping gitignore PR suggested separately).

## R3 — refuter

12 claim groups attacked with independent commands: **12 survived in
substance, 0 refuted-as-stated**; 0 sev1/sev2/sev3 against the code; 5 info,
all report-accuracy or citation-qualification: the trailing-newline claim's
sweep overstatement (15 files carry no-newline markers, incl. both goldens
pre-existing on dev), R1-L1's bookkeeping counts (kitty-specs 32 A, kitty-ops
29 A), R2's "append-only" kitty-ops file is actually created by `8b7ff36`,
R1-L2's "+307/-91" is `--stat` total-changed-lines not numstat (+218/−89),
and the unqualified cross-mission "(FR-010)" in `qa/refusal-evidence/README.md`
and `memory-utilization/evidence.json` (real referent:
memory-utilization-conformance-01KX1W65 spec FR-010).

## Fixes outside the squad (orchestrator, re-verified)

- `ef5a1ca` docs: trailing newline on refusal-grading.md; index cited-by row
  corrected to the real citation sites (rule-survival.ts:165/:183/:391 +
  manifest-runner.ts:68); issue-matrix.md verdict vocab reconciled with
  issue-matrix.json (`not-applicable` added; context-only citations explained).
- The FR-010 qualification nit is record-only: both string sites feed the
  committed records' byte-identity, so qualifying them in place would break
  the replay determinism the records bind.

## Orchestrator rulings at this cut

- **Fold keep-set pinned before folding, keyed on file scope**: planning-phase
  commits, the five WP feature commits (incl. `f4d6c6a`'s golden pins), the
  squad-fix commit and this record; drop only the spec-kitty status/claim/
  review-cycle chores; a final flatten commit restores the mission state files
  so the folded tree equals the pre-fold tree.

## Operator decisions

None new at this cut (BD-1 three-mission split unchanged).

## Carried to next phase

Nothing above sev3. Known nits ride to the PR body: the FR-010 qualification
(record-only, determinism-bound); `.kittify/evidence/` untracked and not
gitignored; the 15 no-newline files are house style incl. pre-existing
goldens.