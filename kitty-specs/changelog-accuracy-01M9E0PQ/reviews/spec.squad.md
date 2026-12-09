# Post-spec squad record: changelog-accuracy (muster#207)

Result: **R6 PASS** on 2026-12-09. Artifact: `spec.md`.

## Roster

| Seat | Profile | Model | Output |
| --- | --- | --- | --- |
| R1 L1 factual evidence | researcher-robbie | Sonnet | 5 findings |
| R1 L2 feasibility and traceability | reviewer-renata | Sonnet | 9 findings |
| R1 L3 blast radius and release interaction | paula-patterns | Sonnet | 7 findings |
| R2 merge and dedupe | general-purpose | Opus | 21 merged items |
| R3 refuter A (sev4-5, DECISION, REJ rows) | general-purpose | Sonnet | all rows survive |
| R3 refuter B (sev3 and below, default-refuted) | general-purpose | Sonnet | none refuted, 11 reduced |
| R4 fixer | general-purpose | Opus | spec edited |
| R5 anchored verify and sweep | reviewer-renata | Opus | PASS |

## Rounds

- **R1:** 21 lens findings. Two sev5 (the Unreleased section is not all inside tag v1.4.0: 13 entries are in no tag, and 4 shipped in published 1.3.0), two sev4, the rest sev3 or lower.
- **R2:** 21 merged items. By severity: 2 sev5, 1 sev4, 9 sev3, 7 sev2, 2 sev1. By label: 17 FIX, 1 DECISION, 3 REJ. Corrected L1's count to 38 Unreleased entries (21 first in v1.4.0, 4 in v1.3.0, 13 in no tag).
- **R3:** every row survived; M-03 downgraded to sev3; eleven sev3-and-below rows reduced in scope. Refuter B judged the proposed edit set over-engineered for a one-file mission.
- **R4:** applied M-01 to M-18 in the reduced form (no extra operator-gate constraint, no separate heading constraint, no command list in FR-005, no M40 contract form).
- **R5:** 21 rows verified, 3 partial (sev3 or lower), 0 regressed; 7 new findings, none above sev3. N-1 to N-4 and the trivial N-6 and N-7 were folded into the spec by the orchestrator after R5.
- **R6:** PASS (no residual above sev3; no anchored item partial or regressed at sev4 or higher).

## Operator decisions (Decision Moments)

| DM | Question | Answer |
| --- | --- | --- |
| 01M9E0REN6CAKP9N92CMYM0Q8P | How to state the version range | True range: 1.0.1-1.3.0 published, only v1.4.0 unpublished (BD-1) |
| 01M9E0XNZ4AM6WPVZ65ZN4T745 | Relation to PR #215 | Supersede it (BD-2); the operator then closed it unmerged |
| 01M9E1JVY5Y82674Y6SXA5H41B | Where the 4 entries first shipped in 1.3.0 go | Minimal partial 1.3.0 section (BD-4) |
| 01M9E1JZQVCZN5JTN85FHJACEB | Entries for #173, #200, #202 | Add all three (BD-5) |

## Orchestrator rulings

- BD-4 is a one-section backfill and a small deviation from OQ-1 option (b); it is stated as such in the spec.
- No separate constraint for the heading string (folded into FR-002) and none for the correction post (FR-007 is a hand-off item).
- C-007's grep covers the `CHANGELOG.md` diff only, because the spec names the banned terms in order to forbid them.
- SC-004 is hygiene: `dev` never releases; the real release decision is PR #203.

## Carried to plan

Nothing above sev3. Items the plan must carry:
1. The classification evidence file `research/classification.md` (FR-005): table of the 38 entries plus the added ones, the `<base>` SHA of `origin/dev` at branch time, and the registry, tag and release command output.
2. Map commits to entries by closing issue or commit, never by grepping PR numbers (FR-009).
3. The correction comment draft `decisions/issue-207-correction.md` (FR-007), handed to the operator.
4. SC-004 runs after the history fold.
5. Hand-off notes: date the 2.0.0 heading after publication (operator follow-up); README, `site/` and `blog/` still cite the old scope; the 2.0.0 GitHub Release will list only post-v1.4.0 commits; mark PR #203 ready only after this PR merges.
6. The mission PR title must itself be `docs(no-release): ...` (squash subject).
