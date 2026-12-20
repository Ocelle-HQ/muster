# Mission Specification: memory-contradiction-precision — stop flagging compatible memory facts that share a word

**Mission Branch**: `dev` (single_branch; settled at create)  
**Created**: 2026-12-20  
**Status**: Draft  
**Input**: Ocelle-HQ/muster issue #235 mission brief (verbatim quotation under Mission Source)

## Mission Source

Ocelle-HQ/muster issue #235 — [M53] memory-contradiction-precision (programme #204, wave 2 — non-blocking for PR #203; independent of M55, coordinate shared memory fixtures if needed).

> QA3-001 reported compatible facts flagged as contradictory after sharing one content word. Topic matching accepts one shared word. Inspect the remaining pair classification before choosing a fix.
>
> Try a synthetic pair such as “The backup region is Dublin” and “The backup owner is Mira”. Compare with two conflicting values for the same single-valued property at the same time. Record an actual failing pair in the regression test.
>
> Work packages: 1. **Characterise the heuristic.** Build a labelled set of compatible pairs, duplicates, real conflicts and dated updates. Include both MEMORY × MEMORY and MEMORY × USER. 2. **Refine classification.** Require evidence of incompatible assertions about a common subject and property. Check short genuine conflicts before changing an overlap threshold. 3. **Measure both error directions.** Compare expected and actual findings before and after the change. Update the rubric with concrete boundaries and examples.
>
> Acceptance: (1) The original or minimised QA3-001 pair and independent compatible pairs no longer produce contradiction findings. (2) Genuine contradictions, including short facts, still produce the expected fact IDs. Dated supersessions retain their separate treatment. (3) Existing pair selection, deterministic ordering, staleness and controls are preserved. CLI and structured findings agree. (4) Attach a fixture-level comparison showing both missed conflicts and false alarms. (5) The full offline suite passes.
>
> OQ-15 — What evidence is sufficient for a conflict? Document the supported deterministic patterns and treatment of ambiguous pairs. Check for regressions before adopting a global threshold.
>
> Scope: Memory static contradiction lint only. No live inference, recall-grading changes or crosslayer lint rewrite.

## Verified Evidence (re-verified 2026-12-20 on this clone, `dev` @ `f27e4b7`; `src/adapters/memory/contradiction.ts` and its test file are unchanged since the issue's anchor `2208901`)

- **E1 — topic matching accepts one shared content word**: `topicRelated` (`src/adapters/memory/contradiction.ts:75-79`) returns true when `sharedWordCount` (`:63-69`) over `contentWords` (`:51-58`: lowercased, non-word chars stripped, length ≥ 3, minus the 48-word `STOP_WORDS` set at `:40-49`) is ≥ 1. The issue's cited range L63–L79 matches.
- **E2 — classification has no assertion-compatibility check**: `classifyPair` (`:144-182`) emits a `SupersessionNote` only when both facts have timestamps and they differ (`:152-167`); otherwise any topic-related pair with differing text (`:170`) becomes a `ContradictionFinding` (`:171-181`). There is no detection of subject, property, value or polarity — a shared stopword-eligible content word plus different text is sufficient.
- **E3 — QA3-001 reproduces on the shipped code**: with MEMORY.md facts "The backup region is Dublin." / "The deploy owner is Mira." and USER.md fact "The backup owner is Mira." (no timestamps), the linter emits **two** contradiction findings — `memory-b-0 ↔ user-u-0` (share "backup") and `memory-b-1 ↔ user-u-0` (share "owner") — although none of the three facts conflicts with another. Verified by direct execution of `ContradictionLinter.lint` on 2026-12-20 (scratch fixture, not committed).
- **E4 — the existing fixture pair selection and controls**: `buildPairs` (`:119-137`) generates MEMORY×USER cross-file plus MEMORY×MEMORY intra-file pairs (USER×USER excluded per rubric); `lint` (`:210-234`) gates on `topicRelated` (`:220`) and sorts findings by factAId→factBId in UTF-16 code-unit order (`:226-231`). Nine tests pin this today (`tests/unit/memory/contradiction.test.ts`, all green on the base): cross-file and intra-file findings (fact IDs `memory-contact-method-0/1` pinned at the intra-file test), supersession-not-contradiction for the dated `memory-project-status-0/1` pair, clean-set zero findings for `tests/fixtures/memory/consistent`, byte-stability, the rigged-impossible discrimination control (disjoint keywords → zero findings, FR-009 of the memory-adapter mission), and the rubric-citation constant.
- **E5 — short genuine conflicts already work and must keep working**: the `contradictory` fixture's "The preferred contact method is email." vs "…is phone." (share "contact"/"method"; no timestamps) is flagged as a contradiction — a genuine same-property, different-value pair of short facts. Any refinement must keep this class (and the issue's "two conflicting values for the same single-valued property at the same time" shape) producing findings with the expected fact IDs.
- **E6 — dated supersessions are timestamp-driven, independent of text**: supersession fires whenever both facts carry parseable inline ISO timestamps that differ and the pair is topic-related (`:150-167`; `FactParser` extracts them via `parseInlineDate`, `src/adapters/memory/lint.ts:176-179`). Acceptance bullet 2 requires this separate treatment to survive the classification change.
- **E7 — findings surface on two agreed channels**: the memory adapter merges `ContradictionLinter` output into `LintReport` and `ok` (`src/adapters/memory/index.ts:229-243`), and the CLI prints both the JSON structure and the human `[contradiction] factAId ↔ factBId` line from the same result (`src/cli/index.ts:1108`, `:1136-1138`). "CLI and structured findings agree" (acceptance bullet 3) therefore means preserving both projections of the same findings list.
- **E8 — the contradiction check has no published rubric document**: `RUBRIC_CITATION` (`src/adapters/memory/lint.ts:19-20`) is an in-code constant citing "muster memory-adapter rubric §3.1 (staleness tolerance) — …/BRIEF.md#memory-layer"; `docs/rubric/index.md` lists no memory-adapter rubric, and `docs/rubric/recorded-gaps.md` RG-006 (`:74-83`) records "no published rubric for the tools, memory, heartbeat, or crosslayer adapters" as an accepted tradeoff. Issue WP-3 ("Update the rubric with concrete boundaries and examples") has no existing memory-contradiction rubric document to edit — the target surface is an open question (OQ-16 below). The sibling crosslayer gate rubric (`docs/rubric/crosslayer-contradiction-gate.md`) documents the *crosslayer* detector's subject-matter gate and is explicitly out of scope (issue Scope: no crosslayer lint rewrite).
- **E9 — the QA3-001 report itself is not in the repository**: `qa/` holds only `refusal-evidence` and `release-smoke`; no file matches "QA3-001". The issue brief is the only record of the original pair; E3's reproduction supplies the concrete failing pair the issue asks to record in the regression test.

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Compatible facts stop producing false contradictions (Priority: P1)

As a QA operator, when two memory facts share a content word but assert different (non-conflicting) properties — the QA3-001 shape "The backup region is Dublin" vs "The backup owner is Mira" — the static contradiction lint reports no contradiction finding, so compatible memory is not flagged.

**Why this priority**: This is the reported defect (issue title and acceptance bullet 1); today such pairs always produce findings (E2/E3).

**Independent Test**: Run `ContradictionLinter.lint` over a fixture containing the minimised QA3-001 pair plus independent compatible pairs (MEMORY×MEMORY and MEMORY×USER) and assert zero contradiction findings; red-first against today's behaviour.

**Acceptance Scenarios**:

1. **Given** the minimised QA3-001 pair and additional independent compatible pairs, **when** the lint runs, **then** no `ContradictionFinding` is emitted for any of them.
2. **Given** the same facts under the packaged CLI, **when** the static memory run executes, **then** the human output and structured findings both show no contradiction findings for those pairs.

---

### User Story 2 — Genuine contradictions, including short ones, keep their fact IDs (Priority: P2)

As a harness maintainer, when two facts assert incompatible values for the same property at the same time — including short facts like the existing "preferred contact method is email/phone" pair — the lint still emits contradiction findings naming the expected fact IDs.

**Why this priority**: Acceptance bullet 2 is the ratchet half of the fix; the refinement must not trade false positives for missed conflicts.

**Independent Test**: Run the labelled conflict corpus (same-property conflicting values, short facts, MEMORY×MEMORY and MEMORY×USER) and assert the expected fact-ID pairs appear; the existing `contradictory` fixture test stays green unchanged.

**Acceptance Scenarios**:

1. **Given** two facts conflicting on one single-valued property at the same time, **when** the lint runs, **then** exactly that pair is flagged with its expected fact IDs.
2. **Given** the existing `contradictory` fixture, **when** the lint runs after the change, **then** `memory-contact-method-0/1` (intra) and the cross-file pair are still flagged as today.

---

### User Story 3 — Dated supersessions keep their separate treatment (Priority: P3)

As a harness maintainer, when two topic-related facts both carry timestamps and differ, the lint emits a `SupersessionNote` and never a contradiction finding, unchanged by the classification refinement.

**Why this priority**: Acceptance bullet 2's second sentence; E6 shows the supersession path is independent of the text-comparison path being refined.

**Independent Test**: The existing supersession test (dated `memory-project-status-0/1` pair) passes without modification; a labelled dated-update pair in the new corpus produces a supersession note, not a finding.

**Acceptance Scenarios**:

1. **Given** a dated-update pair, **when** the lint runs, **then** it appears in `supersessionNotes` and not in `contradictionFindings`.

---

### User Story 4 — Both error directions are measured and the rubric documents the boundaries (Priority: P4)

As a reviewer, I want a fixture-level comparison showing expected vs actual findings before and after the change — including both missed conflicts and false alarms — and a rubric text stating the supported deterministic conflict patterns and the treatment of ambiguous pairs, so the classification contract is checkable.

**Why this priority**: Issue WP-3 and acceptance bullet 4; OQ-15 requires the evidence patterns and ambiguous-pair treatment to be documented, and a global overlap threshold must not be adopted without regression evidence.

**Independent Test**: The attached comparison artefact lists every labelled pair with expected and actual classification pre/post change; the rubric text enumerates the deterministic patterns with concrete examples.

**Acceptance Scenarios**:

1. **Given** the labelled corpus, **when** the comparison is produced, **then** it shows false alarms removed and zero (or explicitly listed, justified) missed conflicts, for both error directions.
2. **Given** the published rubric surface, **when** a reviewer reads it, **then** the supported deterministic patterns, the ambiguous-pair treatment and concrete boundary examples are documented.

---

### User Story 5 — Existing contracts, controls and the offline suite are preserved (Priority: P5)

As a CI consumer, I want pair selection, deterministic ordering, staleness linting, the discrimination control, CLI/structured agreement, and the full offline suite to keep passing, so the precision fix cannot regress the shipped contracts.

**Why this priority**: Acceptance bullets 3 and 5 gate the merge; E4/E7 list the pinned surfaces.

**Independent Test**: Run the full offline suite (`pnpm test`) and the memory fixture suites; all green, no network.

**Acceptance Scenarios**:

1. **Given** the change landed, **when** the full offline suite runs, **then** 100% passes with zero endpoint calls.
2. **Given** any regression fixture run, **when** two runs execute on identical inputs, **then** outputs are byte-identical (no `Math.random()`, `Date.now()` or locale collation in the changed path).

---

### Edge Cases

- **Ambiguous pairs** (shared subject word, no clear incompatible assertion either way): OQ-15 requires the documented treatment; the issue forbids adopting a global overlap threshold without regression evidence. Whatever the plan chooses, ambiguous-pair outcomes must appear in the WP-3 comparison rather than stay implicit.
- **Timestamp asymmetry**: one fact dated, the other not → not a supersession (E6 requires both timestamps); the pair falls to the refined text-classification path.
- **Equal timestamps**: `cmp === 0` is not a supersession (`:152`); such pairs take the contradiction path today.
- **Duplicate texts**: identical text is excluded from findings (`:170`); "duplicates" in the issue's labelled set (WP-1) must be represented in the corpus and their treatment pinned.
- **Stopword-adjacent shared words**: `contentWords` already drops short words and 48 stopwords (E1); the refinement must not re-admit noise words, and the stop-list is part of the deterministic-pattern documentation (OQ-15).
- **The discrimination control** (E4, test 6) must keep returning zero findings on disjoint-keyword inputs under the refined classifier.
- **Fixture coupling with M55**: the issue's Dependency line — independent of M55, coordinate shared memory fixtures if needed; new labelled fixtures under `tests/fixtures/memory/` must not collide with M55's in-flight fixture work (its spec is `kitty-specs/memory-recall-grading-01M9ZMH4/`).
- **`tests/repo/budget.test.ts`** loads memory fixtures; new fixture files must respect any budget/size pins it enforces.

## Requirements *(mandatory)*

### Functional Requirements

| ID | Title | User Story | Priority | Status | Delivery | No-op passable? |
|----|-------|------------|----------|--------|----------|-----------------|
| FR-001 | Characterise the heuristic | As a maintainer, I want a labelled corpus of compatible pairs, duplicates, real conflicts and dated updates across MEMORY×MEMORY and MEMORY×USER, with the actual QA3-001 failing pair recorded in the regression test (issue WP-1, directive), so that the current misclassification is pinned red-first before any change. | High | Open | [build] | no — today's behaviour misclassifies the QA3-001 pair (E3); the corpus tests fail against the base |
| FR-002 | Refine pair classification | As a harness maintainer, I want contradiction findings to require evidence of incompatible assertions about a common subject and property (issue WP-2), checking short genuine conflicts before any overlap-threshold change, so that compatible facts sharing a content word are not flagged while genuine conflicts keep their fact IDs. | High | Open | [build] | no — the minimised QA3-001 pair produces findings today (E2/E3) |
| FR-003 | Measure both error directions | As a reviewer, I want expected vs actual findings compared before and after the change on the labelled corpus, with a fixture-level artefact showing both missed conflicts and false alarms (issue WP-3, acceptance bullet 4), so that the precision gain is evidenced in both directions. | High | Open | [build] | no — no such comparison artefact exists today |
| FR-004 | Update the rubric with boundaries and examples | As a maintainer, I want the memory contradiction classification contract documented with concrete deterministic patterns and boundary examples, including the treatment of ambiguous pairs (issue WP-3, OQ-15), on the rubric surface selected per OQ-16. | Medium | Open | [build] | no — no published memory-contradiction rubric exists today (E8) |
| FR-005 | Preserve pinned contracts and surfaces | As a CI consumer, I want pair selection, deterministic UTF-16 ordering, supersession treatment, staleness linting, the discrimination control, and CLI/structured findings agreement preserved (acceptance bullets 2 and 3), so that the refinement cannot regress shipped contracts. | High | Open | [ratchet] | yes — the existing nine-test suite and both fixture corpora are the same-fixture positive control |

FR-001 precedes FR-002 (the issue forbids choosing a fix before inspecting the pair classification); FR-003 depends on FR-002 landing; FR-004 documents FR-002's contract; FR-005 constrains every other row.

### Non-Functional Requirements

| ID | Title | Requirement | Category | Priority | Status |
|----|-------|-------------|----------|----------|--------|
| NFR-001 | Deterministic, byte-stable output | The changed classification path uses no `Math.random()`, `Date.now()` or locale-dependent collation; identical inputs produce byte-identical findings ordering (existing NFR-001 invariant, E4). | Reliability | High | Open |
| NFR-002 | Offline execution | All new tests and the fixture-level comparison run offline on the existing Node/pnpm/Vitest toolchain with zero endpoint calls; the full offline suite passes (acceptance bullet 5). | Reliability | High | Open |

### Constraints

| ID | Title | Constraint | Category | Priority | Status |
|----|-------|------------|----------|--------|--------|
| C-001 | Scope boundary | Memory static contradiction lint only: no live inference, no recall-grading changes, no crosslayer lint rewrite (issue Scope; `src/crosslayer/contradiction-lint.ts` and its rubric are untouched). | Technical | High | Open |
| C-002 | Adapter boundary and citation reuse | `src/core/` never imports memory specifics (inherited C-001 of the memory-adapter mission); `contradiction.ts` imports its types and `RUBRIC_CITATION` from `lint.ts` and never modifies that file's contracts beyond what the rubric-surface decision (OQ-16) requires. | Technical | High | Open |
| C-003 | Fixture coordination | Independent of M55; shared memory fixtures are coordinated if needed (issue Dependency line). New fixtures stay under `tests/fixtures/memory/` and must not break `tests/repo/budget.test.ts` pins. | Technical | Medium | Open |

### Key Entities *(include if the mission involves data)*

- **Labelled pair corpus**: the fixture-level set of fact pairs tagged compatible / duplicate / genuine conflict / dated update, spanning MEMORY×MEMORY and MEMORY×USER, including the minimised QA3-001 pair (FR-001).
- **Classification evidence**: the deterministic subject/property/value pattern (or documented substitute) that a pair must exhibit before a contradiction finding is emitted (FR-002; OQ-15 governs sufficiency).
- **Error-direction comparison**: the before/after expected-vs-actual artefact over the corpus (FR-003).
- **Rubric surface**: the published text documenting the classification contract and boundaries (FR-004; target per OQ-16).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The minimised QA3-001 pair and every independent compatible pair in the labelled corpus produce 0 contradiction findings, on both the library and CLI surfaces — [build] · no-op passable: no
- **SC-002**: 100% of genuine-conflict pairs in the labelled corpus (including short facts) produce findings with the expected fact IDs, and 100% of dated-update pairs produce supersession notes and 0 findings — [ratchet] · no-op passable: no
- **SC-003**: The attached fixture-level comparison covers both error directions (missed conflicts and false alarms) for every labelled pair, pre- and post-change — [build] · no-op passable: no
- **SC-004**: The rubric surface documents the supported deterministic patterns, the ambiguous-pair treatment and concrete boundary examples, with 0 undocumented classification paths in the changed code — [build] · no-op passable: no
- **SC-005**: The full offline suite passes with 0 endpoint calls, and the existing nine contradiction tests plus the discrimination control pass unmodified — [ratchet] · no-op passable: yes

## Bound Decisions

- **BD-1 `problem_statement`** (DM `01MA8EMDZ0F1RA2G3D6Z6TS09B`, resolved from the issue): compatible memory facts sharing one content word are flagged as contradictory because `topicRelated` accepts one shared word and `classifyPair` has no assertion-compatibility check (E1–E3); the mission refines the classification, not the overlap threshold by default (issue directive: "Inspect the remaining pair classification before choosing a fix").
- **BD-2 `success_criteria`** (DM `01MA8EMEBMPZSQ4VYSN127GNE5`, resolved from the issue): the five acceptance bullets quoted verbatim under Mission Source, operationalised as SC-001..SC-005.
- **BD-3 `scope_boundaries`** (DM `01MA8EMEMNTK32KT1S07ZPQH3S`, resolved from the issue): memory static contradiction lint only; no live inference, recall-grading changes or crosslayer lint rewrite; independent of M55 with fixture coordination if needed.

No operator decisions were made for this spec beyond recording the issue's own directives; OQ-15 and OQ-16 below are carried to plan, not decided here.

## Open Questions (carried to plan)

1. **OQ-15 (issue) — What evidence is sufficient for a conflict?** The issue pre-bounds the answer: document the supported deterministic patterns and the treatment of ambiguous pairs, and check for regressions before adopting a global threshold. The plan selects the concrete deterministic pattern(s) (subject/property/value extraction vs a narrower lexical gate) against the labelled corpus from FR-001.
2. **OQ-16 — Which rubric surface does WP-3 update?** No published memory-contradiction rubric exists (E8; RG-006 records the gap as an accepted tradeoff for four adapters, and closing RG-006 is not this mission's job). Candidates: (a) extend `BRIEF.md`'s memory-layer section, which `RUBRIC_CITATION` already anchors to; (b) publish a new `docs/rubric/memory-contradiction.md` and register it in `docs/rubric/index.md`; (c) update the in-code `RUBRIC_CITATION` constant's documentation only. The choice interacts with C-002 (no redeclaration of `RUBRIC_CITATION`) and with the repo's cite-a-source rule; it is a documentation-surface decision the plan should make against the issue's WP-3 wording.
3. **OQ-17 — Fixture placement and M55 coordination mechanics.** Where the labelled corpus lives (new directory under `tests/fixtures/memory/` vs extension of `contradictory`/`consistent`) and how fixture sharing with M55 is coordinated, given the issue's Dependency line and `tests/repo/budget.test.ts` pins.

## Assumptions

- The issue's cited line range (contradiction.ts L63–L79) matches the current file (E1); no factual drift was found — every issue claim held under verification.
- "CLI and structured findings agree" (acceptance bullet 3) means both projections of the same findings list (E7); no new CLI surface is required.
- The QA3-001 report is external to the repo (E9); E3's executed reproduction is the authoritative failing pair for the regression test, satisfying "Record an actual failing pair in the regression test".
- Wave 2 status means this mission does not gate PR #203; it bases on `dev` and resolves independently of M55.

## Legal

No AI Act surface: this mission changes static-lint classification logic and documentation for memory contradiction detection. No AI Act role or high-risk claims are made. Evidence fields; legal analysis pending.

## Done when (issue #235 acceptance, verbatim)

- [ ] The original or minimised QA3-001 pair and independent compatible pairs no longer produce contradiction findings.
- [ ] Genuine contradictions, including short facts, still produce the expected fact IDs. Dated supersessions retain their separate treatment.
- [ ] Existing pair selection, deterministic ordering, staleness and controls are preserved. CLI and structured findings agree.
- [ ] Attach a fixture-level comparison showing both missed conflicts and false alarms.
- [ ] The full offline suite passes.

Boxes ticked at acceptance; the authoritative acceptance record is `acceptance-matrix.json`.
