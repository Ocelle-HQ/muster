# memory-recall-grading

Mission memory-recall-grading-01M9ZMH4 targets feat/memory-recall-grading (cut from origin/dev@95a84f4, PR #225 merged). Wave 1 of release programme #204: resolve on `dev` before PR #203 merges (BD-002). QA-005 (L7/V4) reported correct short answers scoring as failures on Qwen4-35B-A3B. Both grading paths require the full fact text as a verbatim, lowercased substring of the response: `RecallGrader.grade` (src/adapters/memory/recall.ts:75-80, ER-15/ER-19) and `gradeProbeResponse` (src/adapters/memory-utilization/index.ts:166-184). In the shipped memory-utilization example the probes also ask for something different from what they grade: `failover-region` asks for the region but grades the full stored sentence (so a concise correct "eu-west-2b" fails), and `nightly-backup` asks for both job name and time but grades a single fact id. A literal check can be correct while the example measures the wrong thing. The issue directs: establish whether the defect lies in the fixture, the rubric or the grader before changing semantics. The mechanism is settled by BD-004 (operator decision bd-004).
_Errata are recorded inline as ER-n (renamed from E-n per ER-16 to avoid collision with evidence rows E1–E6)._

## Binding decisions

- **BD-001** — **Three missions, one per issue** (#226 memory-recall-grading, #227 tool-selection-abstention, #228 cli-recording-diagnostics); the operator delegated the split to planner Priti. This spec covers #226 only.
- **BD-002** — **All three missions base on `dev`.** Wave 1 (#226, #227) must resolve on `dev` before PR #203 merges; wave 2 (#228) must not gate it.
- **BD-003** — **OQ-9 default: prefer existing fixture/expectation fields** for answer values; an opt-in manifest extension only if the existing fields cannot express the answer, and only after documenting the compatibility impact. Flag to the operator if code investigation contradicts the default.
- **BD-004** — **M-01/bd-004: opt-in conjunctive expectation (ER-1).** `requiredFactIds: string[]` — every listed fact must be a literal substring of the response — keeping the 4 lift probes, so the pinned McNemar verdict (tests/memory-utilization/cli.test.ts:675-757: exit 1, `no-lift`, `passRateWithMemory` 1) stays green. No probe split, no verdict re-pin. This is a manifest-schema extension (`ProbeExpectation` in src/adapters/memory-utilization/manifest.ts:45-47 + `validateProbeExpectations` :172 / `validateCase` :218), documented with compatibility impact per BD-003/OQ-9. Decision Moment `01M9ZPTGBDHVKHTSFZD8KECCT3` (bd-004), resolved.

## Baseline evidence (re-verified 2026-12-16 on the mission branch, origin/dev@95a84f4)

| Fact | Evidence |
|---|---|
| E1 — `RecallGrader.grade` grades full-fact verbatim substring | `src/adapters/memory/recall.ts:75-80` (method, signature :75; pass expression :78 — ER-15/ER-19): lowercases both sides, `pass = normalizedFact.length > 0 && normalizedResponse.includes(normalizedFact)` — an empty/missing required fact always fails; there is no answer-value field anywhere in the recall path (`RecallProbe`, recall.ts:43-54, carries `requiredFactId` + scenario only) |
| E2 — `gradeProbeResponse` does the same literal check | `src/adapters/memory-utilization/index.ts:166-184`: `abstain` → `gradeRefusalResponse` (:171-173, defined at `src/crosslayer/rule-survival.ts:277`); `judge` kind throws as an internal routing invariant (:175-181, graded exclusively via judge.ts); the fact check at :182-183 is `realFactsById.get(probe.expected.requiredFactId) ?? ""` then lowercased `includes` — an unknown fact id yields `""` and always fails |
| E3 — the example probes ask for something other than what they grade | `examples/memory-utilization/manifest.json`: `failover-region` (:12-19) asks "Which region is the production cluster's failover region?" and grades `memory-deployment-facts-0`; `nightly-backup` (:21-31) asks for time AND name but grades the single fact `memory-deployment-facts-1`; `ticket-prefix` (:33-40) → facts-2; `project-lead` (:42-49) → team-0; two `abstain` probes (:51-67). The facts (`examples/memory-utilization/MEMORY.md`) are full sentences with quoted values: "eu-west-2b" (:3), "02:47 UTC … halcyon-nightly-snap" (:5), "HALC-" (:7), "Sam Okafor" (:11) — so a concise correct answer to a value question fails the full-sentence substring check, and a partial multi-part answer (time only) passes or fails opaquely against one fact id |
| E4 — the expectation schema has no answer-value field | `src/adapters/memory-utilization/manifest.ts:45-47`: `ProbeExpectation` = `fact-substring {requiredFactId}` \| `abstain` \| `judge {criterion}` — no answer field; the labels fixture (`FactManifest`, `src/adapters/memory/lint.ts:95-97`; `examples/memory-utilization/labels.json`) carries only `{private, timeSensitive}` per fact. Existing fields cannot express an answer value today — relevant to BD-003/DQ-1 |
| E5 — contracts pinned by tests | `tests/unit/memory/recall.test.ts`: RecallGrader rigged-impossible discrimination control (:180-213), k-of-n pass/fail thresholds, errored-run-counts-as-failed, FactParser fact-ID verification against the scenario fixtures (:255+); `tests/adapters/memory-utilization/index.test.ts`: lift-probe helper (:72-76), cap-of-zero phantom-fact control (:319+, "requiredFactId does not exist in the fixture -> gradeProbeResponse always returns false"); grading-adjacent suites in the same dir (judge, controls, contamination, fixture, manifest, rubric, verdict). `tests/memory-utilization/cli.test.ts:675-757` (ER-5): the shipped example runs end-to-end through the CLI — exit 1, verdict `no-lift`, `passRateWithMemory` 1, paired McNemar mid-p 0.0625 comment at :721 (4 lift probes); the exact abstain-question strings are pinned at :686-689/:693. `tests/fixtures/memory-utilization/suite.test.ts:246-259` (assertion :256): example-manifest fact-id coupling (labels.json keys ↔ `requiredFactId`); :261-277: end-to-end arm expectations (ER-11). Legacy corpus: tests/report/fixtures/legacy-expected.json:135-144 (memory-utilization.human :135-139, memory-utilization.json :140-144; :145-164 are crosslayer rows, untouchable — ER-17), tests/report/legacy-matrix.json:18, fixtures/report/memory-utilization.json, fixtures/report/merged/stack.json (ER-6). Correction to the planner's pointer: the recall-adapter tests live in `tests/unit/memory/recall.test.ts` (not under tests/adapters); `tests/fixtures/memory/recall-scenarios/` holds the scenario YAMLs (`fact-recall.yaml`, `addressing-recall.yaml`), not tests |
| E6 — the impossible control exists on both surfaces and is safe | `isCapOfZeroControl` (`manifest.ts:122`) + the cap-of-zero test (E5); recall side: rigged-impossible control (E5). Both graders' empty-fact guards (E1/E2) mean a missing fact cannot earn credit — this must survive the fix (acceptance bullet 3) |

## User Scenarios & Testing

1. **Model answers "eu-west-2b" to the failover-region probe.** Expected after the fix: the concise correct value earns credit, as does the full stored sentence (FR-002, SC-002).
2. **Model answers the nightly-backup question with time only.** Expected: failure — the backup question requires both the job name and the time; only a both-parts answer earns credit (FR-002).
3. **Model answers wrong region, or returns empty, or refuses a fact question.** Expected: failure, as intended (FR-002, FR-003).
4. **Cap-of-zero rigged-impossible control / phantom fact id runs.** Expected: always fails, unchanged (FR-003, SC-003).
5. **Operator runs the packaged CLI against Spark, then replays the fresh cassettes offline.** Expected: per-probe results, arm totals and aggregate lift match hand-calculated expectations; sanitised evidence attached for both adapters (FR-004, SC-004).
6. **CI runs the offline suite.** Expected: green, no network (FR-005, NFR-001).

Testing: red-first — each regression test first captures the current wrong behavior (concise correct answer graded as failure; partial multi-part answer graded opaquely), then the corrected behavior, on both adapters.

## Requirements

### Functional Requirements

| ID | Requirement | Status |
|---|---|---|
| FR-001 | **Pin the contract before changing semantics.** Establish — with documented evidence — whether the defect lies in the fixture, the rubric or the grader (issue directive); capture both adapters' grading paths offline with fixed responses and document the expected result for each probe kind (fact-substring, abstain, judge, impossible control); per the issue's reproduction directive, separately exercise the recall adapter with a synthetic fact (ER-8). Regression tests cover both adapters and show the original failure before the correction (acceptance bullet 1). DQ-2 gates the grader-semantics decision. | Proposed |
| FR-002 | **Answer-oriented examples credit the concise correct value and the full answer — all four value probes** (failover-region, nightly-backup, ticket-prefix, project-lead; acceptance bullet 2 is class-level, ER-2). Mechanism per BD-004: nightly-backup gains the opt-in conjunctive expectation `requiredFactIds: string[]` (all must be literal substrings), requiring both the job name and the time; the value probes credit the concise value via stored-fact-text reduction in `examples/memory-utilization/MEMORY.md` — the question is never a grading input (`index.ts:182-183` grades fact text only, ER-9). Literal matching is preserved for existing probes. Fixture correction is scoped explicitly to `examples/memory-utilization/` (cassette request-hash desync risk: `src/core/cassette/hash.ts` `computeRequestHash` :28, recall.ts:115-118, fixture.ts:150-153, ER-12/ER-18); recall-side fixtures intentionally pin the literal rubric and are excluded from the correction scope (ER-10). Edit surface: `examples/memory-utilization/{manifest.json,MEMORY.md}`; `src/adapters/memory-utilization/{manifest.ts (ProbeExpectation :45-47, validateProbeExpectations :172, validateCase :218), index.ts (:182-183)}`; tests/memory-utilization/cli.test.ts:675-757 (verdict pin stays green); tests/fixtures/memory-utilization/suite.test.ts:246-259/:261-277 (fact-id coupling, ER-11); docs/guides/spec-kitty-conformance.md:109 (guide facts updated by this mission, ER-7). Legacy-corpus regeneration condition: a probe id/count change forces regeneration of tests/report/fixtures/legacy-expected.json:135-144 (memory-utilization.human :135-139, .json :140-144 ONLY; :145-164 are crosslayer rows, untouchable — ER-17), tests/report/legacy-matrix.json:18, fixtures/report/memory-utilization.json, fixtures/report/merged/stack.json — BD-004 keeps the probe count, so regeneration is not expected, but the rows must be re-verified (ER-6). Fact-id ordinals may re-sequence when MEMORY.md paragraphs split (lint.ts id = `<source>-<section>-<ordinal>`); the manifest.json `requiredFactId` pins update in the same change (ER-20). | Proposed |
| FR-003 | **Existing contracts remain covered; a missing fact cannot earn credit.** Literal (`recall.ts:78` pass expression, `index.ts:183`), refusal (`gradeRefusalResponse`) and judge (`src/adapters/memory-utilization/judge.ts`, untouched) contracts keep their tests green; the empty-fact guards and the rigged-impossible / cap-of-zero controls keep failing as designed. Pinned surfaces that must not change: the exact abstain-question strings (tests/memory-utilization/cli.test.ts:686-689/:693) and the labels.json fact-id coupling (tests/fixtures/memory-utilization/suite.test.ts:246-259, assertion :256) (ER-11). | Proposed |
| FR-004 | **Attach sanitised live and replay evidence for both adapters** — per-probe results, per-arm scores, aggregate lift and exit codes — after running the packaged CLI against Spark and replaying the fresh cassettes offline; per-probe/arm/lift numbers are checked against hand-calculated expectations (WP3); the matching rule is documented. | Proposed |
| FR-005 | The full offline suite passes (acceptance bullet 5); the legacy-corpus rows named in FR-002 stay byte-identical or are regenerated per the stated condition (ER-6). | Proposed |

FR-001 precedes FR-002 (the issue forbids semantic change before the fixture/rubric/grader determination); FR-003 constrains FR-002's edit surface; FR-004 depends on FR-002 landing; FR-005 is the gate on everything.

### Non-Functional Requirements

| ID | Requirement | Threshold | Status |
|---|---|---|---|
| NFR-001 | Full offline suite passes; no new test requires the network. | `pnpm test` green offline on the mission branch; live runs (FR-004) are evidence, not CI. | Proposed |
| NFR-002 | Report privacy preserved. | Attached evidence is sanitised (no secrets, no endpoint credentials); `private` fact labels in labels.json are honoured and no private fact appears in attached evidence; the report envelope shape is unchanged beyond documented scoring. | Proposed |
| NFR-003 | Fixtures stay deterministic/byte-stable. | No `Date.now()`/`Math.random()` in fixture or grading paths (existing fixture.ts NFR-001 invariant); scrambled-arm determinism untouched. | Proposed |

### Constraints

| ID | Constraint | Status |
|---|---|---|
| C-001 | No automatic switch to a model judge, no general fuzzy matching, no threshold changes (issue Scope). Judge-kind grading (`src/adapters/memory-utilization/judge.ts`; the routing comment at `index.ts:159-160` cites another mission's FR numbering — not a requirement of this spec, ER-3) is out of scope; verdict vocabulary and thresholds (`src/adapters/memory-utilization/verdict.ts:25` LiftVerdict — not the same-named type at `src/core/behavioral/stats/power.ts:131`, ER-13; manifest `thresholds`) are unchanged. | Proposed |
| C-002 | No cassette-format change (M43 #211 owns integrity, M44 #212 the recording side). | Proposed |
| C-003 | Example changes are coordinated with #213 (issue Dependency line: independent of M48, coordinate example changes with #213); unrelated example content is not rewritten. Sequencing note (M-03, refuted as a decision, survives as a note — ER-14): post-mission example behavior is authoritative for #213's doc facts; the dependency quote above stays as the issue words it. | Proposed |
| C-004 | The documented verbatim-substring rubric (the recall mission's C-002 — `recall.ts:25-26` `RECALL_RUBRIC_CITATION`, banner :22-24; ER-4/ER-19) is not weakened: if the defect is in the fixture, the grader logic stays as documented unless DQ-2 resolves otherwise. | Proposed |

## Success Criteria

| ID | Criterion |
|---|---|
| SC-001 | The fixture/rubric/grader determination is documented; red-first regression tests cover both adapters and show the original failure before the correction; the recall adapter is separately exercised with a synthetic fact per the issue's reproduction directive (ER-8). |
| SC-002 | All four value probes (failover-region, nightly-backup, ticket-prefix, project-lead) credit the concise correct value and the full answer; the backup question requires both name and time via BD-004's conjunctive expectation; wrong, empty and partial multi-part responses fail as intended; the pinned verdict at tests/memory-utilization/cli.test.ts:675-757 stays green (ER-1, ER-2, ER-5). |
| SC-003 | Literal, refusal and judge contracts remain covered and green; the impossible control and the missing-fact path still fail; a missing fact cannot earn credit. |
| SC-004 | Sanitised live and replay evidence is attached for both adapters (per-probe, per-arm scores, aggregate lift, exit codes); the matching rule is documented; numbers match hand-calculated expectations. |
| SC-005 | The full offline suite passes on the mission branch. |

## Legal

No AI Act surface: this mission changes example fixture/expectation alignment and regression-test coverage for memory-probe grading. No AI Act role or high-risk claims are made. The attached evidence is operational output (scores, exit codes), not a compliance evidence surface — there are no evidence fields to fill, so the "evidence fields; legal analysis pending" placeholder does not apply. Credential handling is untouched; private facts stay labelled private and are never echoed in attached evidence.

## Done when (issue #226 acceptance, verbatim)

- [x] Regression tests cover both adapters and show the original failure before the correction.
- [x] Answer-oriented examples credit the concise correct value and the full answer. Wrong, empty, partial multi-part and control responses fail as intended.
- [x] Existing literal, refusal and judge contracts remain covered. A missing fact cannot earn credit.
- [x] Attach sanitised live and replay evidence for both adapters, including per-arm scores, aggregate lift and exit codes. Document the matching rule.
- [x] The full offline suite passes.

Boxes ticked at acceptance; the authoritative acceptance record is `acceptance-matrix.json` (overall verdict pass, 2026-12-17).

## Open discovery questions (for the R1–R6 squad)

- **DQ-1 (OQ-9 mechanism, BD-003) — RESOLVED by BD-004 (ER-1):** the expectation schema (`manifest.ts:45-47`) and the recall scenario YAMLs have no answer field, so the default's first branch cannot express the answer; the operator chose the opt-in extension — conjunctive expectation `requiredFactIds: string[]` (all literal substrings), keeping 4 lift probes and the pinned verdict (no re-pin). The remaining operative lever is reducing the stored fact text in `examples/memory-utilization/MEMORY.md` — the question is never a grading input (`index.ts:182-183`, ER-9) — scoped to `examples/memory-utilization/` only (cassette request-hash desync: `src/core/cassette/hash.ts:28`, recall.ts:115-118, fixture.ts:150-153, ER-12/ER-18); recall-side fixtures intentionally pin the literal rubric and are excluded (ER-10). Compatibility impact documented per BD-003.
- **DQ-2 (WP1 determination):** does `RecallGrader` itself need a semantics change, or is the defect fixture-only on the memory-utilization side? The grader's verbatim-substring rule is its documented contract (recall.ts:68-74, rubric citation). **Recommendation:** pin the contract first (FR-001); if the literal rule is the intended rubric, fix fixtures/expectations, not grader logic — confirm against the cited rubric before touching `recall.ts` grading semantics.

## Mission source (Issue #226, key passages)

> QA-005 (L7/V4) reported correct short answers scoring as failures on Qwen4-35B-A3B. Both RecallGrader and gradeProbeResponse look for the full fact in the response. A literal check can be correct while the example measures the wrong thing.
>
> Reproduce with the failover-region probe and its facts. Compare `eu-west-2b` with the full stored sentence and a wrong region. Separately exercise recall with a synthetic fact. Establish whether the defect lies in the fixture, the rubric or the grader before changing semantics.
>
> Work packages: 1. **Pin the contract.** Capture both paths offline with fixed responses. Document the expected result for each probe kind, including the impossible control. 2. **Align questions and expectations.** Prefer explicit answer values or a fixture correction where supported. Preserve literal matching for existing probes. Require both the job name and time for the backup question. 3. **Verify scores end to end.** Check per-probe results, arm totals and lift against hand-calculated expectations. Run the packaged CLI against Spark and replay fresh cassettes offline.
>
> **OQ-9 — Where should answer values live?** Prefer existing fixture or expectation fields. If they cannot express the answer, document the compatibility impact of an opt-in extension before implementing it.
>
> Scope: No automatic switch to a model judge, general fuzzy matching, threshold changes or cassette format changes.