# Post-plan squad record — cassette-integrity (M43, muster#211)

Point-cut: post-plan. Target: `plan.md` + `research.md` + `data-model.md` + `quickstart.md` + `contracts/cassette-v2.md`. Date: 2026-12-16.

## Lens roster (R1)

| Lens | Seat | Model | Source |
|---|---|---|---|
| Feasibility/architecture (reviewer-renata) | JuniorKangaroo | spark/Qwen4-35B-A3B:high | `m43-plan-squad/R1-feas.md` (scratch backup: `~/ocelle-hq/m43-squad-scratch/`) |
| Security/integrity (architect-alphonso) | CurvedCobra | spark/Qwen4-35B-A3B:high | `R1-sec.md` |
| Traceability (lexical-larry) | TenderBaboon | spark/Qwen4-35B-A3B:high | `R1-trace.md` |

Routing note: Sonnet/Opus seat routing unavailable in the current harness pool; all seats ran on the pool default at high effort (departure recorded, as in the spec squad).

## Rounds

| Round | Seat | Summary |
|---|---|---|
| R1 | 3 lenses | 19 findings; convergent sev2: digest formula self-referenced `exchangeDigest`; sev2: "strict-key validators" premise false + store seam missing shape check |
| R2 | UnwillingChipmunk (synthesizer) | 17 merged rows re-verified at HEAD `8d55dca`: 17 FIX, 0 DECISION, 0 REJ; leak count corrected to 18; spec.md untouched (R6-PASS binding) |
| R3 | MutualSnail (sev4-5) + ShockedHippopotamus (sev2-3) | all 17 rows SURVIVE (zero refutations); NEW-1A (sev5, `git diff --stat` claim), NEW-1B (sev2, duplicate check is on `requestHash:ordinal` pairs — a literal ordinal check would fail 7 of 16 suites), NEW-2 (sev3, fourth writer choke point: `publishEntry`) |
| R4 | orchestrator (plan author) | all 20 rows applied; errata P-E1..P-E9 (`R4-dispositions.md`); spec.md deliberately untouched — FR-002's phrase is the requirements-level summary, the normative definition (with the `exchangeDigest` exclusion) lives in the contract |
| R5 | AnnoyedRhinoceros (reviewer-renata) | 19/20 anchored rows verified; 1 partial (R2-6, sev3: heartbeat parse-failure reason routing contradicted between contract `io` and data-model `corrupt`) + N-2 (sev3, quickstart restore step), N-3 (sev5, "added schemaVersion" wording) — all folded before sign-off |
| R6 | orchestrator (gate) | **PASS** — no residual above sev3; the sev3 partial and both nits folded; digest formula, choke-point list, reason union and pair wording now identical across contract/data-model/plan |

## Orchestrator rulings

- Digest input defined once, identically for stamp and verify: `sha256(canonicalJson(exchange \ {durationMs, exchangeDigest}))`.
- Stamping at the four writer choke points (`writeCassetteCase`, `MemoryCassette.finish()`, `publishEntry`, heartbeat stamp site), not at callers.
- Reason union extended with `io`; heartbeat swallowed-parse → `corrupt`; ambiguous identity / inconsistent provenance / malformed digest → `shape`.
- Quickstart recipes operate on /tmp copies only; restore = re-copy (untracked copy), never `git checkout` of an untouched fixture.

## Carried to next phase (tasks)

Writer-choke-point placement (shapes task slicing), the `io`/`shape`/`corrupt` reason mapping, the IC-04 3-step byte-check checklist as WP acceptance, and the SC-001 red-first test list.