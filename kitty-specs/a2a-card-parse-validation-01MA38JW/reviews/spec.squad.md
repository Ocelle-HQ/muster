# Spec squad record — a2a-card-parse-validation-01MA38JW (M51, issue #233)

Point-cut: post-spec. Target: kitty-specs/a2a-card-parse-validation-01MA38JW/spec.md.
State: FINAL — R6 PASS (2026-12-18).

## Lens roster (R1)

| Lens | Profile | Model | Source file | Verdict | Rows |
|---|---|---|---|---|---|
| Feasibility | reviewer-renata | task/spark (high) | m51-spec-squad/R1-L1.md | PASS-with-findings | 1×SEV1, 2×SEV2 |
| Blast radius | paula-patterns | task/spark (high) | m51-spec-squad/R1-L2.md | PASS_WITH_FINDINGS | 1×SEV1, 3×SEV2, 3×SEV3 |
| Traceability | lexical-larry | task/spark (high) | m51-spec-squad/R1-L3.md | PASS (minor corrections) | 1×SEV2, 1×SEV3, 2×SEV4 |

## R2 (synthesizer)

Seat: reviewer-renata (synthesizer-sam absent from this build's roster — deviation). 14 R1 rows → 12 unique: **FIX 10 / DECISION 1 (M-07) / REJ 1 (M-02)**. Unified scale as filed: **SEV1 = most severe**, sev4–5 = citation/labeling nits. Routing: Lens A = sev4–5 + DECISION/REJ rows (M-11, M-12, M-02, M-07); Lens B = sev3-and-below (M-01…M-06, M-08…M-10). Routing hint agreed with the unified column row-for-row; no discrepancy.

## R3 (refuters)

- Lens A: M-11 SURVIVES (SEV4, citation-only: lint.ts:135-180 → 134-179); M-12 SURVIVES (SEV4: "(E5 charter)" → charter citation); M-02 **REJECTED** — REJ stands (charter budget verified verbatim at charter.md:17,41); M-07 **confirmed DECISION** with options (a) author new a2a rubric + index entry / (b) re-point FR-005 at the historical contracts/cli.md (not a published rubric) / (c) drop/rescope FR-005 + WP-3 rubric half. Fact-base sharpening: RG-006 (recorded-gaps.md:74-82) lists tools/memory/heartbeat/crosslayer — **a2a is not among them**, status accepted-tradeoff, so option (a) creates a new gap closure rather than closing RG-006.
- Lens B: M-01 SURVIVES (SEV1 — inversion asymmetry is real; OQ-3's wording missing it); M-04 DOWNGRADED to SEV4 (citation-range drift only; FIX still required); remaining Lens B rows survive.

## R4 (phase author applies surviving FIXes)

11 rows APPLIED (M-01, M-03, M-04, M-05, M-06, M-08, M-09, M-10, M-11, M-12, N-1 — incl. 3 extension sites research.md:17/:118, spec.md:146); M-02 DEAD (NFR-002 untouched); M-07 RESOLVED-DECISION mid-task per operator relay: option (a), FR-005 wording unchanged, rubric authoring carried to plan. spec.md 15 lines, research.md 8 lines, all corrected ranges re-verified at HEAD 9cebe24. M-09 connector deviation (trailing WP-3 item folded into leading list) recorded and faithful. Disposition log: /tmp scratch m51-spec-squad/R4-dispositions.md. No semantic conclusion changed → no errata section (citation-only fixes).

## R5 (anchored verify, reviewer-renata seat)

**13/13 rows VERIFIED** — 0 PARTIAL, 0 REGRESSED. M-02 DEAD confirmed (NFR-002 byte-identical); M-07 confirmed (FR-005 byte-identical; DM recorded); M-01+M-06(2) land together at spec.md:179; no `135-180`/`346-360` strings remain; extension sites corrected. Every code fact re-run from source (lint.ts:134-179, index.ts:346-361/:381-391/:580-640/:630, cli/index.ts:1993-2017, static.ts:260/:608-629, behavioral.ts:193-202, card.ts:273-303, test pins); src/tests byte-identical to 2208901. Fresh sweep CLEAN; one cross-file citation nit (R3-B cited N-1's research site as :105, actual :104) cleared — fix landed at the correct content site. R6 statement: no HALT.

## R6 gate

**PASS** — no residual above sev3 (SEV1 = most severe), no anchored item partial/regressed at sev4+. Confirmed by orchestrator.

## Deviations and rulings

- Model routing: ground rules name Sonnet (R1) / Opus (R2, R5) seats; this harness's task agents run on the available pool (spark/Qwen4-35B-A3B:high). synthesizer-sam profile unavailable. Deviation recorded per ground rules (tasks.md Rulings at tasks time).
- Profile activation: paula-patterns and lexical-larry are not activated in this project's charter; loaded via `agent profile show` / `--all` per doctrine, recorded in each R1 file header.
- Operator decisions: BD-1 execution.structure (DM 01MA38N0H2VG1P7WKCHH9P5X7J), BD-2 execution.authoring (DM 01MA38N1V1YPP667YCF4WM6EY4), M-07 spec.fr005-rubric (DM 01MA4K8XSAYR6RP7K87H2S7AWG → a-author-rubric). OQ-13 bound per issue preference (explicit parse result at adapter boundary; mechanism to plan).
- status.events.jsonl excluded from this commit (orchestrator runtime events; keycheck boundary).

## Round summary

R1: 14 rows (3 lenses) → R2: 12 unique (10 FIX / 1 DECISION / 1 REJ) → R3: 10/10 FIX survive (M-04 downgraded, M-01 SEV1), M-02 REJ stands, M-07 confirmed → R4: 11 applied + M-07 resolved by operator → R5: 13/13 verified, sweep clean → R6 PASS.

## Carried to next phase

1. M-07 decision (a): **author a new a2a rubric document + index entry as mission work** (docs-only, sanctioned index mechanism); FR-005 wording stays as written. Plan must NOT assume RG-006 closure — a2a is not one of RG-006's four adapters (accepted-tradeoff); this is a new gap closure.
2. OQ-13 bound: explicit parse result at the adapter boundary; the parse/validation mechanism itself is a plan decision.
3. N-1 lesson for plan/test authors: citation ranges drift — re-verify any line-range citation against HEAD before reusing it.