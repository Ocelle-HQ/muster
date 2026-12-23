# Post-spec squad record — cassette-integrity (M43, muster#211)

Point-cut: post-spec. Target: `spec.md` (R4-revised, R5 folds applied). Date: 2026-12-15.

## Lens roster (R1)

| Lens | Seat | Model | Source |
|---|---|---|---|
| Feasibility (reviewer-renata profile) | UptightTortoise | spark/Qwen4-35B-A3B:high | `/tmp/m43-spec-squad/R1-feas.md` |
| Security/integrity (architect-alphonso profile) | HissingChickadee | spark/Qwen4-35B-A3B:high | `/tmp/m43-spec-squad/R1-sec.md` |
| Traceability/lexical (lexical-larry profile) | ArtisticHyena | spark/Qwen4-35B-A3B:high | `/tmp/m43-spec-squad/R1-trace.md` |

Routing note: the standing Sonnet/Opus seat routing is not available in the current
harness model pool; every seat ran on the pool default at high effort. Recorded as a
departure from the ground rules for this run.

## Rounds

| Round | Seat | Summary |
|---|---|---|
| R1 | 3 lenses | 22 findings total; convergent sev4: three independent cassette seam families vs the spec's store.ts-only anchoring; sev4: "suite continues" routing unachievable at the cited seam |
| R2 | MiddleHalibut (synthesizer) | 18 merged rows, all re-verified against HEAD `ac496a3`: 16 FIX, 2 DECISION, 0 REJ; fixture count corrected 30→23 cassettes; seven surfaces (not eight) |
| — | operator | BD-4 = all three seam families (`DM-01M9XJBPGPYWHXRV3H3843850M`); BD-5 = whole-exchange-minus-`durationMs` digest (`DM-01M9XJBQW9S2KH0SPZ0HQ8X09K`) |
| R4 | orchestrator (spec author) | 16 FIX + 2 decisions applied; errata E-1..E-9 (`/tmp/m43-spec-squad/R4-dispositions.md`) |
| R5 | FascinatingMole (reviewer-renata profile) | 17/18 anchored rows verified; 1 partial (NEW-2, sev2) + fresh N-1 (sev2, `skill-heartbeat-cassette.ts:82` + "Ambiguous cassette case identity" pair), N-2 (sev1, `readCassetteSuiteIndex` swallow-catch) — both folded into the spec before sign-off |
| R6 | orchestrator (gate) | **PASS** — no residual above sev3; no anchored item partial/regressed at sev4+ |

## Orchestrator rulings

- Fail-fast typed abort chosen over per-case integrity routing: the issue's acceptance explicitly allows "clean exit-2 message", and per-case routing would need new machinery (`describeRunError` stale-labels only `CassetteMissError`; the load sites sit outside per-case containment).
- OQ-6 decision posted to issue #211 **before** any integrity work (acceptance sequencing): `#issuecomment-7746525937`.

## Carried to next phase (plan)

Nothing above sev3 survives. The plan must carry: the three-seam design (shared digest helper vs per-seam duplication), migration-script mechanics (canonicalJson re-serialization; all 23 fixtures verified already canonical-form, 0 re-serialization diffs; all 243 exchanges carry `durationMs` so the exclusion is well-defined), the typed-error class shape, and the SC-001 red-first test list.