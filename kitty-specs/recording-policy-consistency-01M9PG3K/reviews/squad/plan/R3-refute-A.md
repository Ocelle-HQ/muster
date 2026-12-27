# R3 Refuter A — M44 post-plan squad, round A

Mission: recording-policy-consistency-01M9PG3K (Ocelle-HQ/muster#212). Branch `feat/recording-policy-consistency` @ `82d761f`.
Scope: the sev4-5 rows plus the REJ-candidate rows of R2-merged.md — per R2: **R2-01** (sev4 FIND) + **R2-16** / **R2-17** (REJ-candidates). No sev5 rows exist. Method: every cited anchor re-opened on the branch this round; mechanisms independently re-derived; repo read-only (status md5 `b851be925c0cb5ab0c024f9c21c6c765` identical before/after, HEAD `82d761f`, stash empty).

## Verdict table

| Entry | Sev | R2 label | Verdict | One-line rationale |
|---|---|---|---|---|
| R2-01 | sev4 | FIND | **STAND** (sev4 confirmed) | Plan's thread-`--force`-at-all-silent-sites remedy reds `memory.test.ts:244` (5 variants) and `:298` on re-derivation; anchors all hold |
| R2-16 | sev1 | REJ-candidate | **STAND** (REJ upheld) | Single-sourcing is inside D-03's delegated helper-shape authority; zero behavior change; core byte-unchanged untouched |
| R2-17 | sev1 | REJ-candidate | **STAND** (REJ upheld) | BD-001 is program sequencing with no implementation surface; DM file re-opened and confirmed this round |

**Final counts: 3 adjudicated — 3 STAND, 0 DOWNGRADE, 0 REFUTE; new findings R3-Nn: 0; REJ-candidates upheld: 2.**

## Per-entry notes

### R2-01 — IC-05's `--force`-threading remedy breaks `memory.test.ts:223-248` and `:289-301` — STAND, sev4

Anchors re-opened on HEAD `82d761f` (all CONFIRMED):
- `plan.md:104` — IC-05 "Affected surfaces" silent-coverage line lists `memory.test.ts:159-171`, `:223-248`, `:289-301`, `sop.test.ts:147-156`, `capped-record.test.ts:99-100`, `:135-136` as "thread `--force`" sites, verbatim.
- `tests/cassette/memory.test.ts:223` — `it.each(["source","hardlink","unrelated","malformed","other-suite","wrong-case","orphan"])` = 7 variants, block runs to `:248`; assertions `:244-246` (exit 2 / factory not called / snapshot unchanged) carry no message pins.
- `memory.test.ts:289-301` — "refuses another external source with the same basename and different suite contents"; assertions `:298-300` (exit 2 / factory not called / index byte-equal), no message pins.
- `memory.test.ts:159-171` ("protects a previously valid suite on privacy or mid-publication failure"), `tests/cassette/sop.test.ts:147-156` ("aborts an unsafe SOP recording…") — mechanism-surviving sites, line numbers grep-confirmed.
- `src/cli/memory-cassette.ts:184` (`recordTargets(directory, ids, suiteId, manifest)`), `:187-200` (folding + aliasing checks that stay; alias throw at `:198`), `:201` (`if (suiteId === undefined) return targets;`), `:202-207` (ownership block; "Existing file is not owned" at `:205`), `:493` (`recordTargets` call inside `filesystemOperation`) / `:495` (`const live = source()`) — gate-before-source ordering holds.
- Dead-string grep re-run: `not owned by this cassette suite` / `aliases another input` → **0 matches** under `tests/` — no message pins anywhere, confirming R2-01's parenthetical.

Mechanism independently re-derived: with `--force` threaded, the ownership block is gone, so the five ownership variants (`unrelated`, `malformed`, `other-suite`, `wrong-case`, `orphan` — each exits 2 pre-mission via `:202-207`) proceed to completion → exit 0 → `:244` fails; the `source`/`hardlink` variants still exit 2 via the surviving alias check (`:198`) with or without `--force`, so R2-01's split (thread `--force` only for `source`/`hardlink`, optional; leave the five ownership variants untouched) is coherent. At `:289-301` with `--force` the run proceeds and overwrites the index → `:298` fails; without `--force` the new gate refuses (targets exist) → the test passes verbatim as a refusal pin. At the mechanism-surviving sites (`:159-171`, `sop:147-156`, capped `:99-100`/`:135-136`) `--force` threading keeps each test green while the named mechanism (privacy/secret throw, budget-exhaustion rollback) still fires. The plan as written (thread at every listed silent site) reds tests → sev4 is the correct band; the fix (reclassify `:289-301` as survivor/refusal pin; split `:223-248`) stands unchanged.

### R2-16 — scope-exceedance flag on `fileName`/`indexName` single-sourcing should be REJECTED — STAND (REJ upheld)

Anchors re-opened: `plan.md:80` (IC-02 Affected surfaces — single-source item, verbatim) CONFIRMED; `memory-cassette.ts:45-46` and `skill-heartbeat-cassette.ts:45-46` byte-identical (`indexName` + `fileName`) CONFIRMED.
**Anchor correction (citation only, no verdict change):** R2-16 cites `spec.md:50` for the D-03 delegation; `:50` is the FR-004 row (the shared-helper requirement itself). The delegation wording lives at `spec.md:80` (SC-004: "D-03: helper shape/gate order is a plan decision per the lens recommendation"). Propagate the corrected citation.
Substance verified: single-sourcing the two constants into the new `src/cli/cassette-publication.ts` is a design detail of the helper whose shape D-03 delegates to the plan; it changes no behavior, and both source files are in `src/cli/` so NFR-001/C-002 (`src/core/cassette/` byte-unchanged) is untouched. The scope-exceedance flag is correctly rejected; no plan action.

### R2-17 — "BD-001 not carried into the plan" flag should be REJECTED — STAND (REJ upheld)

Anchors re-opened: `plan.md:116-137` — Carried-to-plan section + table, remit is the spec-squad items D-01…D-05 / F-01…F-09 / E-1…E-8 / NE-1…NE-3, no BD rows CONFIRMED; `plan.md:7` Summary references "wave 2 of programme #204" CONFIRMED.
**Upgraded evidence this round (was ANCHORED-R1 in R2):** `decisions/DM-01M9PGH25ZRGMVCF41GHFR73HT.md` re-opened — slot key `bd-001`, status `resolved`, question verbatim "M44 is wave 2 of programme #204 - the issue brief says post-release and not gating PR #203. Start the mission now so the recording-policy fixes can ship in 2.0.0?" — a program-sequencing decision with no implementation surface in this mission. The REJ is correct: not a plan gap; at most a one-line acknowledgment would silence the flag.

## New evidence / corrections

1. **R2-17's DM file re-opened** (R2 carried it ANCHORED-R1): confirmed present, resolved, `bd-001` slot key — strengthens the upheld REJ.
2. **R2-16 citation correction**: D-03 delegation text is `spec.md:80` (SC-004 row), not `spec.md:50` (FR-004 row). Citation-only; verdict unchanged.
3. **Dead-string grep re-run** for R2-01's "no message pins": 0 matches under `tests/` — confirmed.
4. **Path note (not a discrepancy)**: `memory.test.ts` / `sop.test.ts` / `crosslayer.test.ts` live under `tests/cassette/`, `capped-record.test.ts` under `tests/integration/`; both R2 and the plan cite bare filenames throughout. No action; recorded so the tasks phase resolves paths correctly.
5. No new findings: every mechanism re-derivation reproduced R2's analysis; nothing observed this round contradicts any of the three rows.

## Repo state

`git status --porcelain` md5 `b851be925c0cb5ab0c024f9c21c6c765` identical before/after; HEAD `82d761f`; stash empty; no edits, no commits, no state mutation.
