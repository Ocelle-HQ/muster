# Pre-merge squad record — a2a-card-parse-validation-01MA38JW (issue #233)

Point-cut: pre-merge, over the integrated implementation diff
(`kitty/mission-a2a-card-parse-validation-01MA38JW` vs `origin/dev` @ `2208901`,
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

Severity counts after R3 refutation: R1-L1 0 sev1 · 1 sev2 · 1 sev3 · 4 info;
R1-L2 0 sev1 · 0 sev2 · 3 sev3 · 2 info; R1-L3 0 sev1 · 0 sev2 · 1 sev3 · 2 info.
Scratch copies: `/tmp/ocelle-wave1-233-234-237/m51-pr-squad/`.

## R2 — merge seat

reviewer-renata (built-in; charter names no separate merge profile). Verdict
**MERGEABLE**: 0 sev1 · 0 sev2 · 1 sev3 · 4 info. Fast-forward-able today;
re-verify at PR-open.

## R3 — refuter

18 claim groups attacked: **12 survived, 5 refuted-as-stated, 1 partial**; no
sev1; nothing overturns mergeability; R-9 and all rulings untouched. Refuted
report-level statements (record-only, corrected here): citation instances are
21 canonical (19 distinct) + 4 non-canonical, not "16"/"17" (R3-02); the
fold does NOT naturally drop the lockfile — `9cebe24` carries spec.md/
research.md and must stay in the keep-set (R3-01); "40 kitty-specs files" →
33 (R3-04); dbcf885 has six sections against T019's five (R3-05); L3's 32/32
sourcing wrong (R3-06); tools-selection.md also lacks a trailing newline,
pre-existing (R3-03). Nine minor off-by-one citation nits in the seat reports
themselves: report-level, not repo.

## Fixes outside the squad (orchestrator, re-verified)

- `b228aec` docs: canonicalised the four drifted citations (`AgentCardParseReason`
  union, `failed` count, `erroredResult` path, `RG-006`) so the checker covers
  them, and reworded the Gap-status tail (recorded-gaps.md IS touched on this
  branch — the re-pin). checker OK + 20/20 after.
- `098f26c` chore: R-9 ruling committed (R3-01b: the ruling was worktree-only).

## Orchestrator rulings at this cut

- **R-9** (tasks.md:250): the WP03 `afcb9c1` five-anchor recorded-gaps re-pin is
  an accepted deviation — necessary for check-rubric-citations.mjs:182-193, all
  anchors verified at HEAD by R1-L1 and R3.
- **Fold keep-set pinned before folding** (disposes R3-01): keep the planning-
  phase commits (including `9cebe24`, which carries spec.md/research.md and
  rides the `decisions/index.json.lock` blemish), the five WP feature commits
  (afcb9c1's re-pin included), and `098f26c` (R-9, cited by the PR body); drop
  only pure claim/status/kitty-ops chore commits.

## Operator decisions

None new at this cut (BD-1 three-mission split unchanged; no DM opened here).

## Carried to next phase

Nothing above sev3. Known nits ride to the PR body: `docs/` is not in the
package.json `files` whitelist so the rubric path is dangling for npm consumers
(pre-existing pattern, F-03); the lockfile rides the keep-set (R3-01); the
`card.ts:3-5` header mixes two FR namespaces unqualified (comment-only,
SEV3-3).