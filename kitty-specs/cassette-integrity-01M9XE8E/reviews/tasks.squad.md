# Post-tasks squad record — cassette-integrity (M43, muster#211)

Point-cut: post-tasks. Target: `tasks.md` + `tasks/WP01-typed-cassette-errors.md` + `tasks/WP02-exchange-digests.md` (+ spec/plan/data-model edits the rounds forced). Date: 2026-12-16.

## Lens roster (R1)

| Lens | Seat | Model | Source |
|---|---|---|---|
| Feasibility (reviewer-renata) | HuskyCondor | spark/Qwen4-35B-A3B:high | `m43-tasks-squad/R1-feas.md` (scratch backup: `~/ocelle-hq/m43-squad-scratch/`) |
| Security/integrity (architect-alphonso) | InstantMarten | spark/Qwen4-35B-A3B:high | `R1-sec.md` |
| Traceability (lexical-larry) | CreepyHorse | spark/Qwen4-35B-A3B:high | `R1-trace.md` |

Routing note: Sonnet/Opus seat routing unavailable in the current harness pool; all seats ran on the pool default at high effort (departure recorded, as in the spec/plan squads).

## Rounds

| Round | Seat | Summary |
|---|---|---|
| R1 | 3 lenses | 19 findings; convergent sev1/sev2: WP01's literal `!== "2"` version gate breaks every store-seam test at WP01 head (all 23 fixtures are v1 until WP02's bump); convergent sev3: spec.md digest formula still "minus durationMs" only; sev2: T013 tamper test under-pinned; sev2: WP02 owned_files misses store/client test literals (`typecheck:tests` is a CI gate) |
| R2 | DampGecko (synthesizer) | 15 merged rows re-verified at `ebb3857`: 15 FIX, 0 DECISION, 0 REJ; version-gate rework judged non-controversial tasks-level design (no operator decision) |
| R3 | LevelMoth (high bar) + SpareChinchilla (low sweep) | KEPT 12, WEAKENED 3 (R2-1 fix incomplete → replay-client re-point + FR-005 to WP02; R2-8 barrel fix contradicted the pinned public-API convention → own the barrel in WP01+WP02; R2-11 stall risk refuted by running the real gate surfaces → hygiene-only, sentinel markers), REFUTED 0; R2-15 closed no-action (`validate-workflow` passes); NEW-1 (sev4, spec "three writer seams" predates the choke-point design), NEW-2 (sev5, IC-04(b) diff unscoped) |
| R4 | orchestrator (tasks author) | all 17 rows applied across spec.md / plan.md / data-model.md / tasks.md / both WP prompts; sentinel markers added for the 3 deferred plan-flow DM stubs (`decision verify` → clean); errata: spec formula amended to exclude both keys (mechanical plan-phase refinement, BD-5 coverage choice untouched), "four writer choke points" wording synced into FR-002/Edge |
| R5 | DrivingWasp (reviewer-renata) | 16/16 disposition rows anchored-verified in place; 1 partial (FS-1: "cancel not permitted" overstated — dry-run disagrees with the live refusal) + 3 cosmetic one-liners (FS-1/FS-2/FS-3) — all folded before sign-off; fresh sweep clean (no broken cross-refs, YAML valid, `validate-workflow` re-passes) |
| R6 | orchestrator (gate) | **PASS** — no residual above sev3; version gate self-consistent (`!== SCHEMA_VERSION` at WP01, rejection message lands with WP02's bump), formula identical across all artifacts, tamper test fully pinned, barrel owned, decision ledger clean |

## Orchestrator rulings

- WP01's store version check is self-consistency (`schemaVersion !== SCHEMA_VERSION`); the typed "predates digest support" v1 rejection lands with WP02 (bump + migration in one commit) — FR-005 mapped to both WPs.
- `replay-client.test.ts`'s schema-version and duplicate-ordinal cases re-point at the typed errors; expectations must stay stable at WP02 head.
- The barrel `src/core/cassette/index.ts` is owned (WP01: error API; WP02: digest API) — new tests import via the barrel, matching `public-api.test.ts`.
- Converted messages keep pinned substrings verbatim ("Ambiguous" — `memory.test.ts:155`, `sop.test.ts:121`).
- WP02 keeps 8 subtasks (band 3–7, hard max 10): departure recorded in tasks.md rather than merging T007+T008 (would blur the red-first boundary).
- The 3 deferred plan-flow DM stubs stay `deferred` (terminal); sentinel markers satisfy `decision verify`; plan.md wording aligned.

## Carried to next phase (implement)

Version-gate ordering (WP01 green on v1 fixtures → WP02 bump+migrate together), tamper-test pinning (field/reason/seams/positive control), in-place stamping mutation, IC-04 scoped diff check, and the shared-file protocol (WP01 owner → WP02 editor on the seam files + barrel).