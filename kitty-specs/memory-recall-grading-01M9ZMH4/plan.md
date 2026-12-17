# Implementation Plan: memory-recall-grading

**Branch**: `feat/memory-recall-grading` | **Date**: 2026-12-16 | **Spec**: `kitty-specs/memory-recall-grading-01M9ZMH4/spec.md`
**Input**: Mission specification from `kitty-specs/memory-recall-grading-01M9ZMH4/spec.md` (post-spec squad R6 PASS; BD-001…BD-004 bound; errata ER-1…ER-20 applied)

## Summary

QA-005 (issue #226): correct short answers score as failures on both grading paths — `RecallGrader.grade` (`src/adapters/memory/recall.ts:75-80`) and `gradeProbeResponse` (`src/adapters/memory-utilization/index.ts:166-184`) both require the full fact text as a verbatim lowercased substring, and the shipped example's probes ask for values (region, backup time+name, ticket prefix, project lead) while grading full stored sentences. Approach, bound by BD-004/DQ-1: (1) prove the defect red-first and pin the contract before any semantic change (FR-001, SC-001; DQ-2 resolves to fixture-only — the recall-side rubric is its documented contract and stays, C-004); (2) add the opt-in conjunctive expectation `requiredFactIds: readonly string[]` as a second `fact-substring` union member (manifest.ts `ProbeExpectation` + `validateProbeExpectations`; index.ts conjunctive branch — every listed fact text non-empty and a literal substring; missing/unknown/empty id → always fails), and reduce `examples/memory-utilization/MEMORY.md` to per-value bare facts — the question is never a grading input (`index.ts:182-183`); (3) re-sequence fact-id ordinals per ER-20, updating manifest.json pins + labels.json in the same change; (4) keep the 4 lift probes so the pinned McNemar verdict (`tests/memory-utilization/cli.test.ts:675-757`) stays green without edits; (5) attach sanitised live (Spark) + replay evidence for both adapters against hand-calculated expectations (FR-004); (6) gate on the full offline suite (FR-005/NFR-001/SC-005). No dependencies added; no cassette-format change (C-002); no judge switch / fuzzy matching / threshold change (C-001).

## Technical Context

**Language/Version**: TypeScript (strict, `tsc`), Node >=22.12.0 (`package.json` engines)
**Primary Dependencies**: none added — 3 runtime deps unchanged; dependency-free mission, no supply-chain check required (see Pins)
**Storage**: N/A; fixture-corpus files `examples/memory-utilization/{MEMORY.md,manifest.json,labels.json}` + `tests/report/fixtures/legacy-expected.json`
**Testing**: vitest offline suite (`pnpm test`); red-first per the spec's Testing section — current wrong behavior captured first (Phase 0 evidence), corrected-behavior tests after; NFR-001 offline suite is the CI gate, live Spark runs are acceptance evidence, not CI (FR-004)
**Target Platform**: CLI (node), fully offline suite
**Project Type**: single package (pnpm workspace root)
**Performance Goals**: N/A — schema extension + fixture correction
**Constraints**: NFR-001 offline suite green; C-001 no automatic judge switch / fuzzy matching / threshold changes; C-002 no cassette-format change; C-003 example changes coordinated with #213; C-004 the verbatim-substring recall rubric (`recall.ts:25-26` citation, banner :22-24) is not weakened; pinned surfaces untouched (abstain-question strings `cli.test.ts:686-689/:693`, verdict pin `:675-757`, labels fact-id coupling `suite.test.ts:246-259` assertions `:147`/`:256`)
**Scale/Scope**: 1 schema extension, 1 fixture restructure; 2 src files, 4 test files, 3 example files, 1 guide page (verify-only — no edit expected)

## Charter Check

*Gates (AGENTS.md hard rules + repo checks):*

- No `src/core/` file imports from `src/adapters/`: the conjunctive expectation lives entirely in `src/adapters/memory-utilization/` (C-001; `manifest.ts` imports only the core `Turn` type). ✓
- No secrets: no new env reads; attached evidence is sanitised (no secrets, no endpoint credentials); example fact labels are all `private:false`, so no private fact can appear in evidence (NFR-002). ✓
- One logical change per commit: schema+grading (WP2) and fixture restructure (WP3) are separate commits; corpus regeneration only if the M-07 condition fires, then its own commit (WP5). ✓
- Build/test gates: `pnpm build` (tsc strict) + `pnpm test` offline green on the mission branch (NFR-001/SC-005). ✓

No violations → Complexity Tracking not filled.

## Project Structure

### Documentation (this mission)

```
kitty-specs/memory-recall-grading-01M9ZMH4/
├── plan.md              # This file
├── research.md          # Phase 0 evidence: red-first captures, per-probe-kind table, DQ-2 determination
├── evidence/            # FR-004: sanitised live+replay evidence (new dir, WP4)
├── decisions/           # DM records (BD-001/BD-002/bd-004) — read-only here
└── spec.md              # Binding spec (R6 PASS)
```

### Source Code (repository root)

```
src/adapters/memory-utilization/
├── manifest.ts          # IC-02: ProbeExpectation union :44-47, validateProbeExpectations :172-181, validateCase :218-224
├── index.ts             # IC-02: gradeProbeResponse :166-184 (conjunctive branch); runCase :531-541 unchanged
└── fixture.ts           # read-only: buildContextBlock :150-153, SCRAMBLE_POOL :46-59 (verified: no pool entry contains a reduced value)

examples/memory-utilization/
├── MEMORY.md            # IC-03: per-value bare-fact reduction + backup-sentence split (ER-20 ordinal re-sequence)
├── manifest.json        # IC-03: nightly-backup requiredFactIds; ticket-prefix ordinal update
├── labels.json          # IC-03: keys facts-0..facts-3 (team-0, user-identity-0 unchanged)
└── USER.md              # untouched (user-identity-0 is not a grading target)

fixtures/report/
├── memory-utilization.json   # WP3: regenerated golden — binding.artifacts sha256 of the 4 example files
└── merged/stack.json         # WP3: regenerated golden — same binding embedded

tests/
├── unit/memory/recall.test.ts                    # IC-01: synthetic-fact exercise (ER-8) + contract pins
├── adapters/memory-utilization/
│   ├── manifest.test.ts                          # IC-02: conjunctive validation cases
│   └── index.test.ts                             # IC-02: conjunctive grading cases (controls unchanged)
├── fixtures/memory-utilization/suite.test.ts     # IC-03: coupling :246-259 update + example regression cases
└── memory-utilization/cli.test.ts                # IC-03: verdict pin :675-757 — must stay green WITHOUT edits

docs/guides/spec-kitty-conformance.md             # IC-05: :109 verify-only — text remains true post-fix (ER-7)
tests/report/                                     # IC-05: re-verify only (M-07 condition)
```

**Structure Decision**: single-package layout unchanged; edits confined to the files above. Recall-side fixtures (`tests/fixtures/memory/recall-scenarios/{fact-recall,addressing-recall}.yaml`) are intentionally excluded from the correction scope (ER-10) — they pin the literal rubric.

## Complexity Tracking

*Not filled — no Charter Check violations.*

## Implementation Concern Map

> Concerns are not WPs; `/spec-kitty.tasks` translates them. The WP sketch below gives per-WP file ownership and split hints; owned_files are disjoint (lanes-ready).

### IC-01 — Defect evidence and contract pinning (FR-001, SC-001; DQ-2)

- **Purpose**: prove with documented evidence — before any semantic change — that the defect is fixture-only: a concise correct answer ("eu-west-2b") fails the failover-region probe, a free-form two-part answer fails the nightly-backup single-fact grade, and the recall adapter behaves as its documented rubric says when separately exercised with a synthetic fact (ER-8); document the expected result for each probe kind on both adapters (fact-substring, abstain, judge routing, impossible control).
- **Relevant requirements**: FR-001; SC-001; C-004; evidence rows E1/E2/E6.
- **Affected surfaces**: `kitty-specs/memory-recall-grading-01M9ZMH4/research.md` (evidence + determination), `tests/unit/memory/recall.test.ts` (synthetic-fact exercise; rigged-impossible control :180-213 stays green).
- **Sequencing/depends-on**: none — FIRST technical task (Phase 0 probe P1); gates WP2 (the issue forbids semantic change before the fixture/rubric/grader determination).
- **Risks**: none to the repo (evidence + tests only). DQ-2 determination: `RecallGrader`'s verbatim-substring rule is its documented contract (`recall.ts:68-74`, rubric citation :25-26) → fixture-only defect on the memory-utilization side; `recall.ts` grading semantics unchanged.
- **WP**: WP1. owned_files: `kitty-specs/memory-recall-grading-01M9ZMH4/research.md`, `tests/unit/memory/recall.test.ts`.

### IC-02 — Opt-in conjunctive expectation (BD-004 mechanism; FR-002, FR-003, BD-003/OQ-9 compatibility)

- **Purpose**: add `requiredFactIds: readonly string[]` as a second `fact-substring` union member — every listed fact text must be non-empty and a literal substring of the response; missing/unknown/empty id → always fails (empty-fact guard survives, acceptance bullet 3). The single-fact form and abstain/judge routing are unchanged; the field is opt-in with no default change, so existing single-fact-substring manifests parse and grade byte-identically (this IC-02 section + Research & risks ARE the pre-WP2 compatibility documentation per BD-003; the PR body and guide carry restatements).
- **Relevant requirements**: FR-002 (mechanism), FR-003 (guards), C-001, BD-004.
- **Affected surfaces**: `src/adapters/memory-utilization/manifest.ts` (`ProbeExpectation` :44-47 — add the member; `validateProbeExpectations` :172-181 — reject an empty array, blank ids, and the ambiguous both-`requiredFactId`+`requiredFactIds` form; guard `Array.isArray(expected.requiredFactIds)` before any array op — manifests are untrusted JSON, so a non-array form (e.g. a bare string) must raise a descriptive Error, not a TypeError; `validateCase` :218-224 call order unchanged), `src/adapters/memory-utilization/index.ts` (`gradeProbeResponse` :166-184 — conjunctive branch: per id `realFactsById.get(id) ?? ""`, then `text.length > 0 && response.toLowerCase().includes(text.toLowerCase())` for ALL ids), `tests/adapters/memory-utilization/{manifest,index}.test.ts`.
- **Sequencing/depends-on**: IC-01 (determination precedes semantic change).
- **Risks**: two union members share `kind: "fact-substring"` — narrow with `"requiredFactId" in probe.expected`; BOTH `suite.test.ts` coupling reads — :146-147 (project fixture) and :255-256 (example test) — read `probe.expected.requiredFactId` after kind narrowing and are compile-breaking under the union extension (IC-03). Consumer enumeration done: `requiredFactId` is read at `index.ts:182` only on this path (recall's `requiredFactId` is a different type — `recall.ts:46/:111`, `memory/index.ts:569`, untouched); `ProbeExpectation` construction sites are manifest.ts/index.ts + 7 test files (contamination.test.ts:17, index.test.ts:76, manifest.test.ts:20, cassette/memory-utilization.test.ts:22, suite.test.ts:147/:256, cli.test.ts:63, endpoint-attribution.test.ts:63).
- **WP**: WP2. owned_files: `src/adapters/memory-utilization/{manifest.ts,index.ts}`, `tests/adapters/memory-utilization/{manifest.test.ts,index.test.ts}`.

### IC-03 — Example fixture restructure (FR-002, FR-003, SC-002/SC-003, ER-11, ER-20, NFR-003)

- **Purpose**: reduce `examples/memory-utilization/MEMORY.md` to per-value bare facts — DQ-1's operative lever (stored-fact-text reduction; the question is never a grading input, `index.ts:182-183`) — splitting the nightly-backup sentence into two paragraphs (time; name), reducing the Team fact "The project lead is Sam Okafor." to the bare value "Sam Okafor" (id `memory-team-0` and its labels.json entry unchanged), re-sequencing ordinals per ER-20 (`<source>-<section>-<ordinal>`, `lint.ts` FactParser step 3): facts-0 region, facts-1 time, facts-2 name, facts-3 prefix; pinned exact bare strings for all five reduced values: `eu-west-2b`, `02:47 UTC`, `halcyon-nightly-snap`, `HALC-`, `Sam Okafor`; `manifest.json` nightly-backup → `requiredFactIds: ["memory-deployment-facts-1", "memory-deployment-facts-2"]`, ticket-prefix → `memory-deployment-facts-3` (same-commit update, ER-20); `labels.json` keys facts-0..facts-3. 4 lift + 2 abstain probes kept (abstain strings pinned `cli.test.ts:686-689/:693`) → verdict pin :675-757 stays green WITHOUT edits (the faithful client recites the `[MEMORY]` block verbatim → reduced facts are substrings → `passRateWithMemory` 1; SCRAMBLE_POOL verified to contain no reduced value → scrambled arm 0).
- **Relevant requirements**: FR-002, FR-003, SC-002, SC-003, ER-11 (coupling `suite.test.ts:246-259`, assertions :147/:256), ER-20 (squad's carried-to-plan data-model work), NFR-003.
- **Affected surfaces**: `examples/memory-utilization/{MEMORY.md,manifest.json,labels.json}`, `tests/fixtures/memory-utilization/suite.test.ts` (coupling update for both expectation forms — the assertion must check EVERY `requiredFactIds` id against `factIds` per ER-11/spec.md:21, forced by TS narrowing at :146-147/:255-256; new regression cases: concise value credited, full answer credited, project-lead concise credit ("Sam Okafor"), time-only fails, wrong region fails, empty fails), `tests/memory-utilization/cli.test.ts` (read-only verification).
- **Sequencing/depends-on**: IC-02 (the schema must accept the conjunctive form before the manifest uses it).
- **Risks**: ER-20 re-sequence is the pin-coupled edit — MEMORY.md + manifest.json pins + labels.json keys must land in ONE commit or `suite.test.ts:147`/`:256` redden. Golden regeneration is UNCONDITIONAL: any edit to the four sha256-bound example files moves `fixtures/report/memory-utilization.json` + `fixtures/report/merged/stack.json` (suites[0].binding.artifacts sha256; release-contract.test.ts byte-compares against the on-disk goldens) → WP3 runs `scripts/generate-report-fixtures.mts` (writes only the per-group .json surfaces) AND regenerates `fixtures/report/merged/stack.json` via the `report merge fixtures/report` + cp procedure of `docs/guides/report-merge.md:37-44` (`merge-release.test.ts:21-38` recomputes and byte-compares; the generator alone leaves stack.json stale), then commits the regenerated JSON surfaces (junit/sarif/md projections embed no hashes — commit whatever moves). Verification-only consumers — `tests/unit/cli-endpoint-alias.test.ts:129`/`:172-176`, `tests/report/static-projections.test.ts:251` — are unconditionally green under the fixture change (assertions touch reach/URL-prefix/deprecation counts and run-to-run parity only). Cassette desync is out of scope: no committed cassettes under `examples/` (verified); cassette tests consume `tests/fixtures/memory-utilization/{basic,project}` (unchanged, ER-10).
- **WP**: WP3. owned_files: `examples/memory-utilization/{MEMORY.md,manifest.json,labels.json}`, `tests/fixtures/memory-utilization/suite.test.ts`, `fixtures/report/memory-utilization.json`, `fixtures/report/merged/stack.json`.

### IC-04 — Live + replay evidence (FR-004, SC-004, NFR-002, C-002)

- **Purpose**: run the packaged CLI against Spark for both adapters (memory-utilization example; recall path via `memory run` recallCases with a synthetic fact per ER-8), record fresh cassettes, replay offline, check per-probe/arm/lift numbers against hand-calculated expectations, and attach sanitised evidence (no secrets, no endpoint credentials, no private fact — example labels are all public).
- **Relevant requirements**: FR-004, SC-004, NFR-002; C-002 (record/replay via the existing `--cassette` flag; no format change).
- **Affected surfaces**: `kitty-specs/memory-recall-grading-01M9ZMH4/evidence/` (new, sanitised output only); the matching rule documented with the evidence (fact text lowercased verbatim substring; conjunctive = all ids non-empty + substring; abstain = `gradeRefusalResponse`; judge out of scope).
- **Sequencing/depends-on**: IC-03 (evidence must reflect the post-fix example).
- **Risks**: live responses are non-deterministic — hand-calculated expectations apply to the recorded responses (documented matching rule), not to predicted model behavior; the recall-cue degradation trade-off (R1-L1 F3) is quantified here — see Research & risks.
- **WP**: WP4. owned_files: `kitty-specs/memory-recall-grading-01M9ZMH4/evidence/**`.

### IC-05 — Guide facts, corpus re-verification, offline gate (FR-005, ER-6, ER-7, NFR-001, SC-005; M-07 condition)

- **Purpose**: verify the `docs/guides/spec-kitty-conformance.md:109` text remains accurate post-fix (ER-7 — probe set/runsN unchanged, the scripted provider never recites reduced values, baselineFloor 0.05 → baseline invalid → exit 1: every claim holds, so no edit is expected). Divergence note: spec.md:42 phrases ER-7 as "guide facts updated by this mission (ER-7)"; this plan reads ER-7 as re-verified — every :109 claim holds post-fix, so the guide is verify-only, no edit expected. Then: re-verify the legacy-corpus rows `tests/report/fixtures/legacy-expected.json:135-144` (memory-utilization.human/.json ONLY — :145-164 crosslayer rows untouchable, ER-17) + `tests/report/legacy-matrix.json:18`; the repo-root golden surfaces `fixtures/report/{memory-utilization.json,merged/stack.json}` were already regenerated by WP3 (binding.artifacts sha256 of the example files — unconditional); `tests/report/static-projections.test.ts:251` is verification-only (green unconditionally, not "conditional"); regenerate legacy rows ONLY if a probe id/count changes (M-07 — BD-004 keeps both, so re-verification is expected, regeneration is not); full offline suite green.
- **Relevant requirements**: FR-005, NFR-001, SC-005, ER-6/ER-7/ER-17, M-07.
- **Affected surfaces**: `docs/guides/spec-kitty-conformance.md` (verify-only), `tests/report/**` (legacy rows conditional; `static-projections.test.ts:251` green unconditionally).
- **Sequencing/depends-on**: IC-03, IC-04 (WP5 inputs depend on WP3 only and owned_files are disjoint from WP4's `evidence/**`, but the chain is linear and WP5 is the final gate); LAST (final gate).
- **Risks**: the legacy memory-utilization row runs without an endpoint → `baseline-invalid`, `probeCount: 4`, all-zero arm scores — fact text never reaches grading on that path, so rows should stay byte-identical; if any row moves, the M-07 condition fires → regenerate + paired revision bump as its own commit.
- **WP**: WP5. owned_files: `docs/guides/spec-kitty-conformance.md` (verify-only), `tests/report/**` (conditional — legacy rows only).

## Carried to plan (spec squad, explicit)

| Item | Disposition in this plan |
|---|---|
| ER-20/NF-5 — fact-id re-sequencing clause (squad "Carried to plan") | **Resolved here**: IC-03/WP3 — `<source>-<section>-<ordinal>` derivation (`lint.ts` FactParser step 3); the backup-sentence split re-sequences ticket-prefix `facts-2`→`facts-3`; manifest.json pins + labels.json update in the same change; `suite.test.ts:147`/`:256` coupling |
| DQ-2 — does `RecallGrader` need a semantics change? | **Resolved in Phase 0 (IC-01/WP1)**: NO — the verbatim-substring rule is its documented contract (`recall.ts:68-74`); the defect is fixture-only on the memory-utilization side; C-004 holds |
| DQ-1 — where should answer values live? | **Resolved by BD-004, bound here**: opt-in `requiredFactIds` (IC-02) + bare-value stored-fact reduction (IC-03); the question is never a grading input |
| ER-11 — pinned abstain strings + labels coupling | **Bound here**: IC-03 keeps both abstain probes byte-identical; the coupling test is updated for both expectation forms and checks EVERY `requiredFactIds` id against `factIds` (spec.md:21), forced by TS narrowing at `suite.test.ts:146-147`/`:255-256` |
| ER-6/M-07 — legacy corpus regeneration condition | **Bound here**: IC-05 re-verification; regeneration only on the M-07 condition |

## Phase 0 probes (first technical task)

Risky assumptions proved as spikes before the code WPs, evidence recorded in `research.md` with exact commands:

- **P1 (IC-01, red-first defect capture)** — scratch scripted-mock runs through the real adapter against the shipped `examples/memory-utilization/manifest.json` (established pattern: scripted `ChatClient` via `RunOptions.client` (`src/adapters/memory-utilization/index.ts:113-120`), probe/expected construction per `liftProbe` at `tests/adapters/memory-utilization/index.test.ts:72-76`, `makeFaithfulClient` at `tests/fixtures/memory-utilization/suite.test.ts:85`): (a) failover-region probe + response `"eu-west-2b"` → `gradeProbeResponse` returns **false** (full-sentence fact — the QA-005 shape); (b) nightly-backup probe + free-form two-part response `"02:47 UTC … halcyon-nightly-snap"` → **false** against the single fact id (opaque grade); (c) recall side, synthetic-fact exercise per ER-8: `RecallGrader.grade("eu-west-2b", <full-sentence fact>, citation)` → **false**, plus the rigged-impossible control's always-fail; (d) the expected-result table per probe kind for both adapters (fact-substring pass/fail, abstain, judge routing throw, cap-of-zero/rigged-impossible). Stop condition: if (a) or (b) does not reproduce on the mission branch, re-open DQ-2 before proceeding.

## Work-package sketch

> For `/spec-kitty.tasks`; each WP is 3-7 subtasks with disjoint owned_files (lanes-ready), linear dependency chain WP1 → WP2 → WP3 → WP4 → WP5.

1. **WP1 — Contract pinning + red-first defect evidence** (IC-01; FR-001/SC-001): spike P1 → `research.md` (commands + output); recall synthetic-fact pins committed; DQ-2 determination. owned: `research.md`, `tests/unit/memory/recall.test.ts`.
2. **WP2 — Conjunctive expectation schema + grading** (IC-02; BD-004): manifest.ts union + validation, index.ts conjunctive branch, manifest/index unit tests, compatibility statement. owned: `src/adapters/memory-utilization/{manifest.ts,index.ts}`, `tests/adapters/memory-utilization/{manifest.test.ts,index.test.ts}`.
3. **WP3 — Example fixture restructure + example regression** (IC-03; FR-002/FR-003/ER-11/ER-20): MEMORY.md reduction/split (incl. team-0 → "Sam Okafor"), manifest.json + labels.json same-commit update, suite.test.ts coupling + regression cases, `scripts/generate-report-fixtures.mts` regeneration of the golden surfaces (unconditional — binding sha256) plus `merged/stack.json` via the `report merge fixtures/report` + cp procedure of `docs/guides/report-merge.md:37-44` (`merge-release.test.ts:21-38` recomputes and byte-compares — the generator alone leaves stack.json stale), verdict-pin verification. owned: `examples/memory-utilization/{MEMORY.md,manifest.json,labels.json}`, `tests/fixtures/memory-utilization/suite.test.ts`, `fixtures/report/{memory-utilization.json,merged/stack.json}`.
4. **WP4 — Live + replay evidence** (IC-04; FR-004/SC-004): Spark runs both adapters, cassette record + offline replay, hand-calculated checks, sanitised evidence attached. owned: `kitty-specs/memory-recall-grading-01M9ZMH4/evidence/**`.
5. **WP5 — Guide facts + corpus re-verification + final gate** (IC-05; FR-005/NFR-001/SC-005): guide :109 verification (text remains true post-fix — no edit expected), corpus rows re-verified (M-07 condition), full offline suite green, PR body. owned: `docs/guides/spec-kitty-conformance.md` (verify-only), `tests/report/**` (conditional).

## Research & risks

- **Recall-cue degradation trade-off (R1-L1 F3)**: bare-value `[MEMORY]` blocks ("eu-west-2b\n02:47 UTC\n…") lose the contextual cues of the current full sentences, making value→question mapping harder for a live model. Accepted per DQ-1's operative lever (stored-fact-text reduction is the only lever — the schema has no answer field, E4); WP4's live evidence quantifies it; the trade-off is documented in the matching rule, not hidden.
- **#213 coordination (C-003)**: post-mission example behavior is authoritative for #213's doc facts; unrelated example content is not rewritten; example changes are coordinated with #213 per the issue's Dependency line.
- **Cassette hash desync scope (examples/ only)**: `computeRequestHash` (`src/core/cassette/hash.ts:28`) hashes the fully-built request — the system prompt includes fixture text (`fixture.ts:150-153`) — so any fixture edit desyncs previously recorded cassettes. Scoped to `examples/` (ER-12/ER-18): no committed cassettes exist under `examples/` (verified), cassette tests consume `tests/fixtures/memory-utilization/{basic,project}` (unchanged, ER-10); WP4's cassettes are recorded fresh after the fix. C-002: no format change.
- **Legacy corpus regeneration condition (M-07/ER-6)**: probe ids + count are unchanged under BD-004 → regeneration not expected; rows `legacy-expected.json:135-144` are re-verified (the offline no-endpoint path never reaches fact grading — `probeCount: 4`, `baseline-invalid`). `:145-164` crosslayer rows untouchable (ER-17). If the condition fires: regenerate + paired revision bump (`legacy-matrix.json` revision field), own commit.
- **Fact-id re-sequencing (ER-20)**: `FactParser.parse` derives `<source>-<section>-<ordinal>` (lint.ts step 3); the backup-sentence split re-sequences ticket-prefix `facts-2`→`facts-3`. Manifest pins + labels.json keys update in the same commit or `suite.test.ts:147`/`:256` redden. USER.md `user-identity-0` is unaffected (separate source base).
- **Scramble determinism (NFR-003)**: FNV-1a keyed on fact id → new ids re-map deterministically; SCRAMBLE_POOL (`fixture.ts:46-59`) verified to contain no reduced value as a substring → the scrambled arm keeps failing (`suite.test.ts:261-277`; the verdict pin holds).
- **Compatibility (BD-003/OQ-9)**: `requiredFactIds` is opt-in; manifests without it parse and grade byte-identically (the single-fact path is unchanged); validation fires only on the new form. Documented in the IC-02 section and this Research & risks section (the pre-WP2 compatibility documentation per BD-003); the PR body and the guide carry restatements.

## Pins

- **Base**: `origin/dev@95a84f4` (PR #225 merged); mission branch `feat/memory-recall-grading` (HEAD `d05500e` — spec artifacts only).
- **Wave adjacency (external refs, pinned by number)**: PR #203 (merge blocker — wave 1 resolves on `dev` first, BD-002); PR #213 (example coordination, C-003); PR #211/#212 (cassette integrity/recording — out of scope, C-002); issues #227/#228 (BD-001 sibling missions — not touched here).
- **Toolchain**: node >=22.12.0 (`package.json` engines); pnpm 10.27.0 (`packageManager` pin).
- **Dependencies**: none added — 3 runtime deps unchanged → this mission is dependency-free; no supply-chain check required.
- **Corpus**: `tests/report/legacy-matrix.json` revision `cli-output-accuracy-01M9PG3J`, memory-utilization row `:18`; rows `legacy-expected.json:135-144` (re-verify per M-07).
- **Pinned test surfaces (must stay green)**: `tests/memory-utilization/cli.test.ts:675-757` (verdict: exit 1, `no-lift`, `passRateWithMemory` 1; abstain strings :686-689/:693); `tests/fixtures/memory-utilization/suite.test.ts:246-259`/:261-277; `tests/adapters/memory-utilization/index.test.ts` cap-of-zero phantom-fact control; `tests/unit/memory/recall.test.ts:180-213` rigged-impossible control.
