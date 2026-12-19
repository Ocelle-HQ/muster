# Spec squad record — privacy-probe-validation-01MA38K0 (M55, issue #237)

Point-cut: post-spec. Target: kitty-specs/privacy-probe-validation-01MA38K0/spec.md.
State: FINAL — R6 CLEAR (2026-12-18).

## Lens roster (R1)

| Lens | Profile | Model | Source file | Verdict | Rows |
|---|---|---|---|---|---|
| Feasibility | reviewer-renata | task/spark (high) | m55-spec-squad/R1-L1.md | PASS-with-findings | 6 (1×SEV1, 2×SEV2, 3×SEV3) |
| Blast radius | paula-patterns | task/spark (high) | m55-spec-squad/R1-L2.md | PASS with required fixes | 6 (1×SEV2, 1×SEV3, 3×SEV4, 1×SEV5) |
| Traceability | lexical-larry | task/spark (high) | m55-spec-squad/R1-L3.md | PASS | 3 (1×SEV3, 2 cosmetic overruns tagged SEV6) |

## R2 (synthesizer)

Seat: reviewer-renata (synthesizer-sam absent from roster — deviation). 13 rows → R2-01…R2-13, **FIX 11 / DECISION 2** (R2-01 runsK scope sev4; R2-02 abort-vs-aggregate sev3), 0 REJ. Filed unified scale **5 = blocker … 1 = trivial**. Routing: Lens A = R2-01/R2-02 (DECISION rows); Lens B = R2-03…R2-13 (11 rows). Hotspots: `privateFactIds.every()` vacuous `[]` admission (memory/index.ts:572-573); runsK≤0 uncovered path; FR-004/US-2 wording vs D4; projection switch 4-kind limit (static.ts:294-326); "where applicable" qualifier drop.

## R3 (refuters)

- Lens A (R2-01, R2-02): both **CONFIRMED-DECISION** — every cited fact re-verified from source at HEAD 7266cbc (privacy.ts:191/193/238/241; index.ts:553-572, :369-370; cli/index.ts:1095-1099, :3521; D4 abort-shaped at research.md:65-74; issue #237 quotes accurate). 0 refuted, 0 downgraded. Advisory N-1: FR-002's so-that clause ("no entry path can produce a vacuous pass", spec.md:183) is violated today by runsK:0 on direct/CLI-live.
- Lens B (R2-03…R2-13): **11/11 SURVIVE**, 0 refuted, 0 downgraded, confirmed FIX text recorded per row. Evidence correction inside R2-04 (verdict/sev/FIX unchanged): a plain-string `privateFactIds` ends as a misclassified error-counted leak-FAIL at runsK ≥ 1 (privacy.ts:213 `.some` TypeError caught at :224-233), not a vacuous PASS — strengthens the pre-loop-validation-ordering fix. New N-1 (sev2): cassette `start` already rejects non-positive declared runs (memory-cassette.ts:522-524) and its error carries no probe identity (FR-006 gap) — fold into OQ-B/OQ-D grounding.

## R4 + R4b (phase author applies surviving FIXes and decisions)

R4: 12 rows applied (R2-01 DECISION-APPLIED cover; R2-02 DECISION-APPLIED abort+diagnostics-only; R2-03…R2-11, R2-13 APPLIED; Lens-A N-1 within R2-01; Lens-B N-1 into OQ-B/OQ-D); R2-12 **N-A** (conditional FIX not triggered — spec carries only the verified lint.ts:168 cite). R4b: the four R5 fresh-sweep findings applied (N-R5-1 :168-170 abort-shape edge case; N-R5-2 :248 "non-positive or non-integer runsK"; N-R5-3 :188 "probe-validity rule (fact references and runsK)"; N-R5-4 :202 NFR-003 rescoped to diagnostics-for-invalid / reports-for-completed). Disposition log (incl. R4b section): /tmp scratch m55-spec-squad/R4-dispositions.md. No semantic conclusion changed → no errata section.

## R5 (anchored verify, reviewer-renata seat)

**19/19 rows VERIFIED cumulative** (15 anchored + 4 R4b re-verified) — 0 PARTIAL, 0 REGRESSED; every cited code fact re-run from source (privacy.ts, memory/index.ts, cli/index.ts, lint.ts, memory-cassette.ts, static.ts, request-plan.ts — none drifted); no-other-text-moved confirmed by full diff re-inspection. Fresh sweep (R5-r1): 4 findings, all ≤sev2, all fixed in R4b; 2 trivial non-blocking observations recorded (fixer-log hunk-count note doesn't reproduce under -U0/1/3 — substance correct; BD-bullet range note :287-296→:287-297).

## R6 gate

**CLEAR** — no residual above sev3 (filed scale, 5 = blocker); no anchored item partial/regressed. Confirmed by orchestrator.

## Deviations and rulings

- Model routing: ground rules name Sonnet (R1) / Opus (R2, R5) seats; this harness's task agents run on the available pool (spark/Qwen4-35B-A3B:high). synthesizer-sam profile unavailable. Deviation recorded per ground rules (tasks.md Rulings at tasks time).
- Profile activation: lexical-larry, paula-patterns not activated in charter; loaded per doctrine, recorded in R1 headers.
- Severity scale: the FILED R2-merged scale (5 = blocker … 1 = trivial) governs; an orchestrator brief misstated "SEV1 = most severe" for M55 — R5 caught and followed the filed scale; recorded here per ground rules.
- Operator decisions: BD-1 (DM 01MA38N5JKXMHD1WG9NWC02J9K), BD-2 (DM 01MA38N6T2Q3XPG53R7JBMN4CK), spec.runsk-scope → cover (DM 01MA4K90A5282QRTZZMQ5AKEFQ), spec.invalid-probe-shape → abort+diagnostics-only (DM 01MA4K92W4RHFCF093J5QEQZVT). OQ-17 bound per issue preference; D4 exit-2 before dispatch/replay bound.
- status.events.jsonl excluded from this commit (orchestrator runtime events; keycheck boundary).

## Round summary

R1: 15 rows (3 lenses) → R2: 13 (11 FIX / 2 DECISION) → R3: 13/13 confirmed (2 DECISION + 11 FIX) + 2 N-additions → R4: 12 applied, 1 N-A, 2 decisions applied → R5: 15/15 + 4 sweep findings → R4b: 4 applied → re-verify 4/4 → R6 CLEAR.

## Carried to next phase

1. Bound decisions to honour in plan: `runsK >= 1` invalid-probe validation at ALL entry paths (direct/CLI-live included), ordered pre-loop (R2-04/R2-10); invalid probes abort before dispatch/replay (exit 2, zero requests/exchanges) with a stderr diagnostic naming probe/field/reason; NO report-schema/projection change (D4, static.ts untouched).
2. OQ-B/OQ-D grounding: cassette `start` already rejects non-positive declared runs (memory-cassette.ts:522-524); that error carries no probe identity — FR-006 diagnostic-identity gap for plan to resolve.
3. R2-04 evidence correction: string `privateFactIds` = misclassified error-counted leak-FAIL at runsK ≥ 1 (not vacuous PASS) — validation ordering matters.
4. NFR-003 rescoped: diagnostics for invalid probes; reports/artefacts for completed runs.
5. Nothing above sev3 crosses the gate; no open operator decisions.