---
mission: crosslayer-record-diagnostic-gap-01MA8ENK
model: sonnet
review_model: opus
---
# Tasks — Crosslayer record diagnostic gap (issue #232)

Mission `crosslayer-record-diagnostic-gap-01MA8ENK`, branch `dev` (planning base = merge target; `single_branch` topology; code base `f27e4b7` = `origin/dev`). Plan R6 PASS (`reviews/plan.squad.md`); carried plan-squad items honoured (C-001 coverage mapping → IC-03; legacy byte-golden corpus in the untouched-pin set). Single WP, sliced 1:1 from the plan's IC map (IC-01 + IC-02 are regions of one logical change; IC-03 is cross-cutting verification inside WP01's T005); prompt under [`tasks/`](tasks/). Dependency graph: WP01 alone. Owned-files set: `src/cli/index.ts` + `tests/cassette/crosslayer.test.ts` only — single WP, so trivially disjoint; no shared-file protocol needed. 1 lane ≤ the 26-lane cap.

**Authoring deviation**: the ground-rules standing table names Opus for the plan author; this harness's agent pool runs spark — same deviation class as the spec/plan phase records (`reviews/spec.squad.md`, `reviews/plan.squad.md`); see TD-2.

## WP01 — Static-only record diagnostic (FR-001, FR-002, FR-003)

**Dependencies**: none
**Requirement Refs**: FR-001, FR-002, FR-003
**Model**: sonnet (implementation — well-specified: BD-001 resolved to option (a), placement and typing ruled in plan PD-001/PD-002); independent WP review **opus** (every WP review, ground rules). **Profile**: implementer-ivan. **Prompt**: [tasks/WP01-static-only-record-diagnostic.md](tasks/WP01-static-only-record-diagnostic.md)
**Owned files**: `src/cli/index.ts`; `tests/cassette/crosslayer.test.ts`

- [ ] T001 Red phase: pre-fix capture (empty stderr for `--static-only --record`) + failing pin.
- [ ] T002 Gate: widen `doCrossLayerStaticOnly` opts (PD-001) + `noteNoRecordedExchanges` after successful execution, record-only.
- [ ] T003 Pin tests: static-only `--record` (with/without `--force`) — exit 0, verdict unchanged, full diagnostic string, no cassette; `:82-83`/`:107-117`-equivalent pins untouched.
- [ ] T004 Help/behaviour consistency check (test-level, PD-002) + plant evidence (reworded help → red; removed gate → red; restored).
- [ ] T005 Scoped green + untouched-pin verification + full offline suite (`pnpm test`, `pnpm typecheck`, `pnpm typecheck:tests`) — single-WP mission gate runs here (NFR-001/SC-004).

NFR/C/SC references are cited in the WP body, not in the refs list (FR-only `requirement_refs`, per the #228 Ruling-4 convention).

## Implement-phase orchestration rules

Single lane. Claim via `spec-kitty agent action implement WP01 --mission crosslayer-record-diagnostic-gap-01MA8ENK --agent omp`. Implement from `origin/dev` (`f27e4b7`), never the stale local dev checkout (spec squad operational note 5). TDD red-first per NFR-002: capture pre-fix output, write the failing pin, then the fix, then green. Independent Opus reviewer re-runs the proofs itself (red captures, plant outputs, gates); a rejection returns to the same implementer with the feedback. Regenerate derived state from authoritative Spec Kitty events; fold to one planning commit plus one green commit per WP. Orchestrator owns all Git and GitHub writes.

## Hand-back points

The implementer hands evidence (changed paths, red/green output, both typecheck results, gate counts) to the orchestrator before any commit; the orchestrator runs the write-scope check (only `owned_files` plus recorded allowances) and the key-confinement check (`ocelle-implement/scripts/keycheck.sh`: no `/home/<user>` paths, no personal emails, no `PRIVATE KEY`) on the staged diff, then commits. Agents never commit, merge, rebase, check out, stash, reset or push. PR opening/merging are outward actions needing operator authorization; not requested for this mission beyond the standing plan (merge to `dev` by PR per meta.json `target_branch`).

## Operator steps

None required — no settings, secrets, runners or credentials change; no dependencies added (supply-chain check N/A); no pending editorial decision blocks delivery. The `--static-only --replay` silence and the "found no eligible cases" wording wrinkle stay recorded as observations (PD-003 record-only disposition); a follow-up issue/mission owns any RG entry.

## TD-1 · Model routing

Recorded per the ground-rules standing table and plan §Work Packages: implementation **sonnet** (well-specified WP — BD-001 resolved, PD-001 typing and gate placement ruled), independent WP review **opus** (every WP review). Carried in this file's frontmatter (`model` / `review_model`) and in the WP frontmatter (`model: sonnet`), and honoured at dispatch. Decided at the tasks stage per the standing table, outside the CLI Decision-Moment flow.

## TD-2 · Authoring-model deviation

Ground rules name Opus for the plan author; the tasks author (and the spec/plan phase authors) ran on this harness's agent pool (spark/Qwen4-35B-A3B). Recorded as a deviation of the same class in `reviews/spec.squad.md` / `reviews/plan.squad.md` and in the a2a-card tasks precedent; it changes no routing decision — TD-1 stands.

## TD-3 · BD-001 Decision Moment resolved retroactively

The operator's option-(a) answer for BD-001 was recorded in `spec.md` ("resolved by the operator 2026-12-20, DM `01MA8F37CRFTWSBFHEJRVZDWYX`") and consumed by the plan (PD-001/PD-002, resolved DMs `01MA8H8T*`), but the CLI ledger still showed the DM `open` — the resolve event was never recorded. At the tasks stage the orchestrator resolved the DM via `spec-kitty agent decision resolve` with the verbatim option-(a) answer so the ledger matches the spec before the analyze gate. No re-ask; the decision was already taken by the operator.

## TD-4 · WP review-model deviation

Ground rules (and TD-1) name Opus for every independent WP review; the WP01 review was executed on this harness's agent pool as `reviewer:spark:reviewer` (`tasks/WP01-static-only-record-diagnostic/review-cycle-1.md`), not the opus-named review model — an authoring/review-model deviation of the same class as TD-2, extending to the review side: routing not honoured. Recorded post-hoc by the pre-merge squad fix; the review verdict stands as recorded.