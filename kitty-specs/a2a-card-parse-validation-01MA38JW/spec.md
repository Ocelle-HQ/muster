# Mission Specification: Reject Unreadable Agent Cards Before Static Lint Can Pass

**Mission Branch**: `kitty/mission-a2a-card-parse-validation-01MA38JW`  
**Created**: 2026-12-18  
**Status**: Draft  
**Input**: Issue #233 mission brief (condensed quotation under Mission Source)

## Mission Source

Ocelle-HQ/muster issue #233 — [M51] a2a-card-parse-validation (programme #204 wave 1: resolve on `dev` before merging PR #203; independent of M52/M55).

> #233 [M51] a2a-card-parse-validation — reject unreadable Agent Cards before static lint can pass. QA3-003 reported a passing static check for an unparseable card. parseAgentCard returns a minimal card on JSON failure; the static runner then hands that card to the linter; a clean findings list can hide the absence of a usable card. Start from a passing static case with a valid discovery URI; replace only the card contents with truncated JSON and compare the CLI verdict, report and exit code.
>
> Work packages: 1) Pin the failure — malformed and empty input, valid JSON with invalid top-level shape, valid control; isolate discovery and signature checks. 2) Preserve parse failure — propagate an explicit invalid-input result into static evaluation; keep the parser's non-throwing contract where required by callers. 3) Check aggregation — standalone and mixed manifests through the packaged CLI; document diagnostic and exit code in the rubric.
>
> Acceptance: (1) Empty, malformed and truncated cards produce a safe diagnostic and nonzero exit in an ordinary static case; no such case counts as passed or skipped. (2) JSON null, arrays and scalars cannot bypass validation; well-formed cards still receive structural, discovery and applicable signature checks. (3) A valid sibling cannot conceal the failed case; human output, structured results and suite exit status agree. (4) The regression runs offline without calling an agent endpoint. (5) The full offline suite passes.
>
> OQ-13: where should parse failure surface? Prefer an explicit parse result at the adapter boundary; select the finding or input-error classification consistent with the existing CLI contract.
>
> Scope: Static Agent Card input handling only. Preserve live transport, signature policy and control semantics.

### Verified Evidence (research.md, at `2208901` = origin/dev)

All line numbers below were verified at `2208901`; where the issue's cited line numbers drifted (card.ts L172–190, index.ts L125–153), research.md wins.

- **E1 — silent empty-card fallback**: `parseAgentCard` never throws; on `JSON.parse` failure it returns `emptyCard(discoveredFrom, null)` (`src/adapters/a2a/card.ts:180-211`, fallback at `card.ts:182-188`); any non-object top level (`null`, array, scalar) also returns an `emptyCard` with no distinct diagnosis (`card.ts:190-192`; shape at `card.ts:124-134`).
- **E2 — empty card passes lint**: `checkDiscoveryUri` returns `null` for any non-`.well-known` path (`card.ts:235-253`); `checkStructure` only iterates `skills`/`securitySchemes` (`card.ts:273-303`) — empty arrays yield zero findings; `lintCard` (`src/adapters/a2a/lint.ts:134-179`) then reports `ok=true`, `findings=[]` (QA3-003).
- **E3 — static grader uses the result unconditionally**: `gradeStaticLintCase` (`src/adapters/a2a/index.ts:112-169`); the only input guard is file-read failure → `erroredResult` (`index.ts:117-122`); `const card = parseAgentCard(...)` at `index.ts:126` with no parse-status check; `passed: report.ok` at `index.ts:158`.
- **E4 — callers depending on the non-throwing parser**: live transport `discoverCard` (`src/adapters/a2a/transport.ts:109`), single-file CLI check (`src/cli/index.ts:549`, `report.ok ? 0 : 1` at `index.ts:546-554` — exits 0 today on unparseable input), request planner (`src/cli/request-plan.ts:255`, result discarded — a readability probe only).
- **E5 — suite verdict/exit path**: `doA2aRun` (`src/cli/index.ts:1944-1986`), documented exit contract 0 = all conform, 1 = any case failed, 2 = manifest/IO error (`index.ts:1939-1940`), `return summary.failed > 0 ? 1 : 0` (`index.ts:1985`); `erroredResult` (`index.ts:381-391`) counts into `summary.failed`; `applyControlInversion` (`index.ts:346-361`) returns skipped/errored results unchanged ("the control can only invert a grader result that reached a verdict").

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Unreadable cards fail loudly (Priority: P1)

As a QA operator running the packaged CLI over a static A2A manifest, when an Agent Card file is empty, malformed, or truncated JSON, I want that case to fail with a safe diagnostic and a nonzero run exit, so that an unreadable card is never reported as conformant (QA3-003).

**Why this priority**: This is the reported defect — the core of issue #233. Today such cases pass silently (E2/E3); closing this hole is the mission's reason to exist.

**Independent Test**: Run the packaged CLI over a pinned static case with a valid discovery URI whose card contents are truncated JSON; the case must fail with a diagnostic and the run must exit nonzero. Testable and valuable on its own, independent of the other stories.

**Acceptance Scenarios**:

1. **Given** a static case with a valid discovery URI and card contents replaced by truncated JSON, **when** the static suite runs, **then** the case is not counted as passed or skipped, produces a safe diagnostic, and the suite exits nonzero.
2. **Given** a static case whose card file is empty, **when** the static suite runs, **then** the same failure behavior holds (distinct from the existing file-read-failure guard, E3).
3. **Given** a single-file static check over an unparseable card, **when** the CLI runs, **then** the exit code is nonzero (today it exits 0, E4).

---

### User Story 2 — Non-object top-level shapes cannot bypass validation (Priority: P2)

As a harness maintainer, when card content is valid JSON but its top level is `null`, an array, or a scalar, I want it rejected as invalid input, so that no shape of unusable input can slip through to a passing verdict.

**Why this priority**: Acceptance criterion (2) names these shapes explicitly; they currently collapse into the same silent empty card (E1) and are the most likely bypass of a malformed-JSON-only fix.

**Independent Test**: Run pinned fixtures whose top level is `null`, an array, and a scalar respectively; each must fail. Independently deployable alongside US-1's malformed-JSON fixtures.

**Acceptance Scenarios**:

1. **Given** card content that parses as JSON `null`, an array, or a scalar, **when** the static case is graded, **then** the case fails as invalid input and never bypasses validation.
2. **Given** a well-formed card object, **when** the static case is graded, **then** it is not affected by the rejection rule (see US-3).

---

### User Story 3 — Well-formed cards keep their full checks (Priority: P3)

As a card author submitting a well-formed Agent Card, I want structural, discovery, and applicable signature checks to keep applying exactly as before, so that the fix never regresses a legitimate submission.

**Why this priority**: Acceptance criterion (2)'s second half is a ratchet — the fix must not trade one hole for another; it protects the existing conformance surface.

**Independent Test**: Run the existing well-formed static fixtures before and after the change; verdicts, findings, and exit behavior must be identical.

**Acceptance Scenarios**:

1. **Given** a well-formed card fixture in the existing offline suite, **when** the static suite runs after the change, **then** the case receives structural, discovery, and applicable signature checks and keeps its prior verdict.

---

### User Story 4 — Verdicts agree across every surface, and a sibling cannot conceal (Priority: P4)

As a CI consumer of the packaged CLI, when a manifest mixes one invalid-input case with valid siblings, I want the human output, the structured results, and the suite exit status to agree that the run failed, so that a clean-looking summary can never conceal the failed case.

**Why this priority**: Acceptance criterion (3) — aggregation is where a partial fix would still be silent at suite level (standalone and mixed manifests, E5).

**Independent Test**: Run a standalone manifest containing only the invalid-input case and a mixed manifest containing it plus valid siblings; on both, all three verdict surfaces agree and the run exits nonzero.

**Acceptance Scenarios**:

1. **Given** a manifest with one invalid-input case and one or more valid siblings, **when** the packaged CLI runs, **then** the invalid case counts as failed (never passed, never skipped), the valid siblings keep their verdicts, and human output, structured results, and exit status all report failure.
2. **Given** the same invalid-input case in a standalone manifest, **when** the packaged CLI runs, **then** the same agreement holds.
3. **Given** the published rubric, **when** a reviewer looks for the diagnostic and exit code of a parse-failure case, **then** both are documented (issue WP-3).

---

### User Story 5 — The regression is offline and the suite stays green (Priority: P5)

As a developer on a disconnected machine, when I run the new regression and the full offline test suite, I want everything to pass without any call to an agent endpoint, so that the harness's offline guarantee (charter Performance Targets) is preserved.

**Why this priority**: Acceptance criteria (4) and (5) — the regression's own execution constraints; they gate merge but depend on US-1..US-4 existing.

**Independent Test**: Run the regression with no agent endpoint reachable and confirm zero endpoint calls; then run the full offline suite and confirm it is green.

**Acceptance Scenarios**:

1. **Given** no agent endpoint configured or reachable, **when** the regression runs, **then** it completes with zero calls to an agent endpoint.
2. **Given** the change landed, **when** the full offline suite runs, **then** 100% of it passes.

---

### Edge Cases

- Empty file vs truncated JSON vs non-object top level currently collapse into one silent `emptyCard` (E1); whether the "safe diagnostic" must distinguish these subclasses, and where the distinction surfaces, is carried to plan (Open Question OQ-4).
- Control cases: a failed parse case must never be inverted by control inversion — errored results are returned unchanged today (`index.ts:346-361`, E5); acceptance (1) forbids passed/skipped outcomes for such cases under any control configuration.
- Signed cases with an unparseable card: `signed.expectVerified` already fails unsigned cards accidentally (`lint.ts:164-168`); whether the parse-failure path pre-empts or composes with the JWS step is carried to plan (OQ-5).
- File-read failure already yields `erroredResult` (`index.ts:117-122`); that existing behavior must be preserved — invalid *content* is a new sibling failure class, not a replacement for it.
- The request planner calls the parser and discards the result (`request-plan.ts:255`, E4); planning behavior is explicitly out of scope (OQ-6 confirms the exclusion).
- The single-file CLI path only sees `report.ok` (`index.ts:553`, E4) and must reach the same nonzero verdict as the suite path for the same card.
- The human summary formatter (`formatA2aSummaryHuman`, `cli/index.ts:1993-2017`) renders only `PASS/FAIL/SKIP <id>: <description>` per case; satisfying NFR-001 extends this surface (or an equivalent human-rendering path). `--json` already carries `detail`.
- The parser unit tests (`tests/a2a/card.test.ts:80-84,86-94,126-145`) pin the `emptyCard` fallback shape (empty skills/securitySchemes, `name ""`, `raw null`, non-object top-level shapes) and missing-field defaulting; the plan must update or deliberately preserve these pins when the OQ-2 mechanism changes that surface.
- Readable-but-minimal object cards (e.g., `{}` with missing fields) parse cleanly and lint with zero findings today; deep card-schema validation is delegated to a2a-tck (`card.ts:273-303`). This mission excludes that class — SC-001's pin list is empty/malformed/non-object top level only.

## Requirements *(mandatory)*

### Functional Requirements

| ID | Title | User Story | Priority | Status | Delivery | No-op passable? |
|----|-------|------------|----------|--------|----------|-----------------|
| FR-001 | Unreadable cards fail static grading | As a QA operator, I want empty, malformed, or truncated Agent Card content to fail its static case with a safe diagnostic so that an unreadable card is never reported as conformant (QA3-003). Parse failure surfaces as an explicit parse result at the adapter boundary (bound OQ-13), classified consistently with the existing CLI contract. | High | Open | [build] | no — the row's check fails against today's behavior (E2/E3: such cases pass) |
| FR-002 | Non-object top-level shapes rejected | As a harness maintainer, I want JSON `null`, arrays, and scalars as card content to be rejected as invalid input so that they cannot bypass validation. | High | Open | [build] | no — such shapes are accepted today (E1) |
| FR-003 | Well-formed cards keep full checks | As a card author, I want well-formed cards to keep receiving structural, discovery, and applicable signature checks so that the fix does not regress legitimate submissions. | High | Open | [ratchet] | yes — the existing well-formed fixtures on the same manifest are the same-fixture positive control |
| FR-004 | Verdicts agree across all surfaces | As a CI consumer, I want a failed case in a manifest to surface identically in human output, structured results, suite exit status, and the report-projection/evidence pipeline (`projectA2aStaticCase`/`projectA2aCheck`, `cli/report/static.ts:260,608-629`; `cli/report/behavioral.ts:193-202`) so that a valid sibling cannot conceal it (standalone and mixed manifests through the packaged CLI). | High | Open | [build] | no — today a silent empty card yields a fully passing suite (E2/E3/E5) |
| FR-005 | Rubric documents diagnostic and exit code | As a maintainer, I want the published rubric to document the parse-failure diagnostic and its exit code so that every check cites a normative source (issue WP-3). | Medium | Open | [build] | no — no such documentation exists for a failure class that does not yet surface |

### Non-Functional Requirements

| ID | Title | Requirement | Category | Priority | Status |
|----|-------|-------------|----------|----------|--------|
| NFR-001 | Safe, legible diagnostic | 100% of pinned invalid-input cases produce a non-empty diagnostic identifying the failure class, present in both human output and structured results. | Usability | High | Open |
| NFR-002 | Offline and deterministic | The regression makes 0 calls to any agent endpoint; the static path stays byte-stable deterministic and the full static fixture suite completes within the existing charter budget (<10 seconds). | Reliability | High | Open |

### Constraints

| ID | Title | Constraint | Category | Priority | Status |
|----|-------|------------|----------|----------|--------|
| C-001 | Offline regression | The regression runs without calling an agent endpoint, and the full offline suite must pass (acceptance criteria 4 and 5). | Technical | High | Open |
| C-002 | Scope boundary | Static Agent Card input handling only: live transport (`transport.ts`), signature policy (`signature.ts` / the JWS step of `lint.ts`), and control-case semantics (`applyControlInversion`, `index.ts:346-361`) are preserved unchanged (issue Scope; research D1). | Technical | High | Open |
| C-003 | Non-throwing parser contract preserved | The parser's non-throwing contract is preserved for existing callers — live transport (`transport.ts:109`) and request planner (`request-plan.ts:255`) must keep compiling and behaving (research C4/D1). | Technical | High | Open |

### Key Entities *(include if the mission involves data)*

- **Agent Card input**: the raw card content read from a static fixture file — the input graded by the static path (E1–E3).
- **Parse verdict**: the explicit outcome at the adapter boundary — parsed versus invalid-input with a reason — replacing the silent empty-card fallback for grading purposes (bound OQ-13; mechanism shape carried to plan, OQ-2).
- **Static lint report**: findings plus an overall verdict consumed by the CLI exit decision (`lint.ts:134-179`; E2).
- **Case result**: the per-case outcome (passed / failed / errored / skipped) inside a manifest run (`index.ts:580-640`; `erroredResult` at `index.ts:381-391`).
- **Suite verdict**: the run-level outcome as presented by human summary, structured results, and exit code (0/1/2) (`cli/index.ts:1939-1940`, `1944-1986`; E5).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 0% of pinned invalid-input static cases (empty, malformed/truncated, and non-object top level) count as passed or skipped; 100% produce a safe diagnostic and a nonzero run exit — [build] · no-op passable: no
- **SC-002**: 100% of the offline test suite passes after the change — [ratchet] · no-op passable: yes
- **SC-003**: Human output, structured results, and suite exit status agree on 100% of regression cases, in standalone and mixed manifests — [build] · no-op passable: no
- **SC-004**: 100% of existing well-formed card fixtures keep their pre-change verdicts and still receive structural, discovery, and applicable signature checks — [ratchet] · no-op passable: yes
- **SC-005**: The regression executes with 0 calls to any agent endpoint — [build] · no-op passable: no

## Bound Decisions

- **BD-1 `execution.structure`** (DM ULID `01MA38N0H2VG1P7WKCHH9P5X7J`): three parallel missions (M51/M52/M55), one clone each off origin/dev (`2208901`), PRs target `dev`; operator caps concurrent subagents at 4.
- **BD-2 `execution.authoring`** (DM ULID `01MA38N1V1YPP667YCF4WM6EY4`): subagents author research/spec/plan/tasks artifacts; the orchestrator makes only small edits.
- **OQ-13 — bound per the issue's stated preference**: parse failure surfaces as an **explicit parse result at the adapter boundary**, with classification **consistent with the existing CLI contract**. The repo already holds both candidate classifications — an error-severity `LintFinding` flowing through `lintCard` → `report.ok` → exit 1, and the `erroredResult` input-error class ("FAILED RUN — never skipped, and never inverted by a control", `index.ts:381-391`) counting into `summary.failed` → exit 1. This spec states the contract (FR-001, FR-004, SC-003); the plan selects the concrete mechanism within the bound contract.
- **Scope constraint** (issue): static Agent Card input handling only; live transport, signature policy, and control semantics preserved (C-002, C-003).

## Open Questions (carried to plan)

From research.md's list, minus OQ-13 (now bound above):

1. **Exact invalid-input result shape** (research OQ-2): where parse status lives — a field on the card, a discriminated parse result from the boundary function, or a synthesized finding — keeping `raw` semantics for JWS verification (`signature.ts:121`) and the non-throwing contract for transport/request-plan callers (C-003).
2. **Classification bucket the CLI contract already mandates** (research OQ-3): finding-based for lint vs input-error-based for unreadable files — which bucket "card exists but is unparseable" belongs to, so human output, structured results, and exit status agree (resolved at contract level by the OQ-13 binding; the bucket selection is the plan mechanism decision). The two buckets are not symmetric on control cases: `applyControlInversion` (`index.ts:346-361`) inverts any non-skipped, non-errored result, so a finding-based failure on a `control:true` case flips to `passed:true` without an explicit inversion guard; only the `erroredResult` bucket is intrinsically never-inverted (research.md:116-122 records this). A finding-based mechanism must carry a guard. The two buckets project differently into the report pipeline (errored → `nativeOutcome(passed,skipped,errored)` + `error` field and no `staticPolicyEvidence` attribution — the read-guard path never reaches `index.ts:167`; finding → findings rule strings with attribution eligibility); the mechanism choice must keep 'all surfaces agree' true where consumed.
3. **Distinct diagnostics** (research OQ-4): whether the "safe diagnostic" must distinguish empty file vs truncated JSON vs wrong top-level shape, and where the distinction surfaces.
4. **Signed-case interaction** (research OQ-5): whether the parse-failure path pre-empts or composes with the JWS step for `signed.expectVerified` cases.
5. **Planner parity** (research OQ-6): `request-plan.ts:255` discards the parse result — confirm planning is explicitly excluded per C-002.
6. **Regression fixtures** (research OQ-7): where static fixtures live (offline, no agent endpoint), which manifest(s) the WP-1 pinning cases extend, and the packaged-CLI aggregation target for WP-3 — noting the existing aggregation pins those manifests carry (`tests/a2a/manifest.test.ts:78,111-121,133,354+`: totalCases identity, `failed:0` → exit 0, skipped-never-failed, exit-code contract; `tests/a2a/control-errored.test.ts:113+` errored-control behavior). Adding a failing case to `tests/fixtures/a2a/manifest.json` breaks the `failed:0` pin — a different manifest or same-change test updates are required.

## Assumptions

- The issue's cited line numbers (card.ts L172–190, index.ts L125–153) have drifted; the verified numbers at `2208901` in research.md govern (card.ts:180-211, index.ts:112-169 with the parse call at :126). No factual conflict remains — every issue claim held under verification.
- "Safe diagnostic" means a non-empty, legible message present in both human output and structured results; whether it must distinguish failure subclasses is OQ-3 above (carried to plan).
- The single-file static check (`cli/index.ts:546-554`) is inside the mission scope as part of static Agent Card input handling — it is a static entry point with the same hole (E4), and acceptance criterion (1) covers "an ordinary static case".
- Regression fixtures live in the repo's static fixture area (offline, no endpoints), per the charter's offline static-path guarantee.
- The template contains no legal section; nothing to populate.