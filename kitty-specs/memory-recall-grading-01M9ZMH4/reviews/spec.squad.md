# spec.squad — memory-recall-grading-01M9ZMH4 (issue #226)

Committed squad record for the spec review of mission memory-recall-grading-01M9ZMH4 (Ocelle-HQ/muster#226), spec at `kitty-specs/memory-recall-grading-01M9ZMH4/spec.md`. R6 gate verdict: **PASS** (orchestrator ruling).

## Lens roster

| Round | Seats | How run |
|---|---|---|
| R1 | feasibility reviewer (renata-style), blast radius (paula-patterns-style), traceability (lexical-larry-style) | all run as harness scouts on spark/Qwen4-35B-A3B:high |
| R2 | orchestrator merge (Opus seat unavailable in this harness — recorded as routing deviation) | merged R1 findings into rows M-01..M-15 |
| R3 | refuters A and B | A: sev4–5 + DECISION/REJ rows; B: sev3 and below |
| R4 | spec author (this agent) | applied surviving rows + operator decision bd-004; errata ER-1..ER-15 |
| R5 | verifier | fresh sweep; recommended PASS |
| R6 | orchestrator | relabel ruling + PASS verdict |

**Model-routing deviation (recorded):** Opus/Sonnet seats were unavailable in this harness; every seat ran spark/Qwen4-35B-A3B (R1 scouts at :high).

## Round summary

- **R1:** 15 findings across 3 lenses (feasibility, blast radius, traceability).
- **R2:** 15 merged rows M-01..M-15 (severity 1–5; M-15 REJ pending orchestrator verification).
- **R3 refuter A:** 8 survive, 2 refuted-as-decision (M-02 → survives as FIX; M-03 → refuted), 1 closed (M-15), plus N-1/N-2 notes.
- **R3 refuter B:** 6 survive, plus 2 nit notes (N-1 corpus range, N-2 E1 range drift).
- **R4:** 16 dispositions, all APPLIED except M-15 (NO CHANGE — closed by orchestrator as verified-true); errata ER-1..ER-15 recorded inline.
- **R5:** 17/17 rows VERIFIED; 5 new sev1 findings (NF-1..NF-5) from a fresh sweep; recommendation PASS.

## Operator decisions

- **BD-001** — three-mission split (#226/#227/#228), Decision Moment `01M9ZMMHSXZF74Y7AG2BFJPJZE`.
- **BD-002** — all missions base on `dev`; wave 1 resolves before PR #203 merges, Decision Moment `01M9ZMMK5A3M7QV20CDDG6X18T`.
- **BD-004** — M-01 resolved option (b): opt-in conjunctive expectation `requiredFactIds: string[]` (all literal substrings), 4 lift probes kept, pinned McNemar verdict stays green, no probe split, no verdict re-pin; manifest-schema extension documented with compatibility impact per BD-003/OQ-9. Decision Moment `01M9ZPTGBDHVKHTSFZD8KECCT3`, resolved.

## Orchestrator rulings

- **M-15** closed: header claim "PR #225 merged" verified TRUE (pr://225 MERGED base dev; FETCH_HEAD 95a84f4; digest.ts present). No spec change.
- **R6 relabel ruling:** NF-1..NF-5 carried sev5 labels that contradicted their editorial substance and R5's own PASS recommendation → relabeled sev1; no residual finding above sev3.

## R6 verdict

**PASS.** Final errata ER-16..ER-20 applied to spec.md (marker rename E-n→ER-n; crosslayer rows :145-164; fixture.ts buildContextBlock :150-153; RECALL_RUBRIC_CITATION const :25-26 with banner :22-24 and E1 method range :75-80 signature :75; FR-002 clause on fact-id ordinal re-sequencing when MEMORY.md paragraphs split, with manifest.json pins updating in the same change).

## Carried to plan

- NF-5/ER-20 clause lands in the plan's data-model work (fact-id derivation `<source>-<section>-<ordinal>` and pin-update coupling).
- Nothing above sev1 remains; DQ-2 (recall-side grader semantics) is the only open discovery question, gated by FR-001's contract-pinning step.