# Implementation Plan: memory-contradiction-precision (M53, issue #235)

**Branch**: `dev` (single_branch, settled at create; plan artifacts commit on `dev` — see Branch Contract) | **Date**: 2026-12-20 | **Spec**: `kitty-specs/memory-contradiction-precision-01MA8EMD/spec.md`
**Input**: Mission specification from `kitty-specs/memory-contradiction-precision-01MA8EMD/spec.md` (post-spec R1 squad; `reviews/spec.squad.md`)
**Model routing deviation (recorded per ground rules)**: the ground rules name Opus for the plan author; this harness's task pool runs `spark/Qwen4-35B-A3B:high`. Deviation recorded here (precedent: refusal-grading plan header).
**Verification basis**: every file:line citation below re-verified at HEAD `04c1e5c` (`src`/`tests` byte-identical to `f27e4b7`; spec E1–E9 hold). Probe evidence P-1…P-5 (`research.md`) executed 2026-12-20 with `pnpm exec tsx` (tsx 4.22.4) on Node 22.22.2: QA3-001 reproduction, evidence-gate feasibility on a scratch corpus, gate validation on the shipped fixtures (`contradictory` 2→2 with the pinned IDs, `consistent` 0→0, `stale` 0→0), and a full enumeration of the designed corpus (18 base findings → 3 kept).

## Summary

Issue #235: QA3-001 reported compatible memory facts flagged as contradictory after
sharing one content word. Verified root cause at `f27e4b7`: `topicRelated`
(`src/adapters/memory/contradiction.ts:75-79`) accepts one shared content word and
`classifyPair` (`:144-182`) has no assertion-compatibility check — any topic-related
pair with differing text becomes a `ContradictionFinding` (`:169-181`), so "The backup
region is Dublin." ↔ "The backup owner is Mira." (share "backup") is flagged although
nothing conflicts (spec E1–E3; probe P-1).

This plan adds a deterministic **assertion-evidence gate** inside the contradiction
branch of `classifyPair` (PD-1): a pair is flagged only when both facts parse into a
(subject key, value) assertion — present-tense copula (`is`/`are`) or `key: value`
assignment — and the non-empty normalized subject keys are equal while the values
differ. The supersession branch (`:152-167`) keeps precedence, unchanged; pair
selection, the `topicRelated` pre-filter, UTF-16 ordering and staleness are untouched
(FR-005 ratchet). No global overlap threshold is adopted — the issue forbids one
without regression evidence and the gate makes one unnecessary. A labelled corpus
fixture pins the actual QA3-001 pair red-first (WP-1); the gate turns it green while
the nine existing tests stay green (WP-2); a before/after comparison artefact plus the
BRIEF.md memory-layer rubric section document both error directions and the
classification contract (WP-3). Normative detail:
`contracts/contradiction-classification.md`.

## Technical Context

**Language/Version**: TypeScript 6.0 (`^6.0.3`, tsc strict) on Node 22 LTS (22.22.2 verified).
**Primary Dependencies**: no new runtime or dev dependencies. Existing: `ajv`, `commander`, `yaml` (runtime); Vitest `^5.1.2`, `@vitest/coverage-v8`, `tsx` `^4.21.0` (dev). No dependency decision in this mission — supply-chain checklist (DIRECTIVE_051) not triggered; recorded in `research.md` plan-phase appendix.
**Storage**: N/A (artefacts are fixture markdown/JSON and one committed comparison artefact).
**Testing**: Vitest (repo runner). New surface: `tests/unit/memory/contradiction-precision.test.ts` (corpus + CLI-surface assertions) over the new `tests/fixtures/memory/contradiction-corpus/`; existing `tests/unit/memory/contradiction.test.ts` stays unmodified (SC-005); full suite via `pnpm test` (NFR-002). New-code coverage ≥80% (charter gate) — the gate is a pure function, table-testable.
**Target Platform**: Linux (Fedora) dev + GitHub Actions ubuntu-latest; static/offline paths fully offline (NFR-001/NFR-002).
**Project Type**: single package (existing layout); changes confined to `src/adapters/memory/contradiction.ts`, the new fixture directory, the new test file, `BRIEF.md`, `CHANGELOG.md`, `qa/memory-contradiction-evidence/`, and `tests/fixtures/memory/README.md` (C-001/C-002/C-003).
**Performance Goals**: no runtime-perf requirement changed; the gate adds two regex matches per candidate pair on the static path (charter: static fixture suite <10 s; ordering stays byte-stable UTF-16).
**Constraints**: C-001 (memory static contradiction lint only; no live inference, recall-grading or crosslayer change); C-002 (`lint.ts` contracts untouched, no `RUBRIC_CITATION` redeclaration); C-003 (mission-owned fixtures; `tests/fixtures/memory/consistent` and `fixtures/cassettes/memory` must not alter); FR-005 ratchet.
**Scale/Scope**: 3 work packages; ~40 lines of gate change; one fixture corpus (PD-2 section layout: 8 section instances — 5 in MEMORY.md, 3 in USER.md; fact/finding counts derived at implementation); one new test file; one BRIEF.md section; one evidence directory; no schema changes.

## Charter Check

*Charter: `.kittify/charter/charter.md` (software-dev-default template set).*

| Charter gate | Status |
|---|---|
| `tsc` strict passes before merge | PASS — every WP carries a typecheck AC (`pnpm typecheck`, `pnpm typecheck:tests`) |
| Full Vitest suite green incl. fixture suites | PASS — NFR-002/SC-005; the nine existing tests pass unmodified under the gate (probe P-3); the corpus suite is an explicit AC surface |
| No implementation before spec/plan/tasks locked | PASS — this plan precedes any code change; tasks phase is `/spec-kitty.tasks` |
| ≥80% new-code coverage (SonarCloud) | PASS — the gate is a pure function with table-driven tests (corpus fixture + synthetic pattern cases) |
| Every check cites a normative source | PASS — the new BRIEF.md `## Memory layer` section (BD-4/OQ-16(a)) is the normative target cited by the gate's docstring and the rubric contract; created in WP-3, same mission PR |
| Rigged-impossible discrimination control per grader | PASS — the disjoint-keyword control (E4, test 6) must keep returning zero findings; probe P-3 confirms the gate preserves it |
| Deterministic offline static path | PASS — NFR-001; the gate uses no clock, randomness or locale collation; UTF-16 ordering untouched (`:226-231`) |
| Two-tier behavioural grading; errored run = failed run | N/A — no behavioural grading surface is touched |

No violations → Complexity Tracking empty.

## Project Structure

### Documentation (this mission)

```
kitty-specs/memory-contradiction-precision-01MA8EMD/
├── plan.md              # this file
├── research.md          # probe evidence P-1…P-5 + OQ-15 alternatives + plan-phase appendix
├── data-model.md        # corpus entities, invariants, classification flow
├── quickstart.md        # build/test/probe/comparison commands
├── contracts/
│   └── contradiction-classification.md  # normative evidence-gate contract
└── tasks.md             # Phase 2 (/spec-kitty.tasks) — NOT created here
```

### Source Code (repository root)

```
src/adapters/memory/contradiction.ts              # assertion-evidence gate in classifyPair (WP-2)
src/adapters/memory/lint.ts                       # UNCHANGED (C-002; RUBRIC_CITATION :19-20, STALENESS_TOLERANCE_DAYS :25)
tests/fixtures/memory/contradiction-corpus/       # NEW: MEMORY.md, USER.md, manifest.json (WP-1)
tests/unit/memory/contradiction-precision.test.ts # NEW: corpus + CLI-surface tests (WP-1)
tests/fixtures/memory/README.md                   # corpus layout row (WP-1)
tests/unit/memory/contradiction.test.ts           # UNCHANGED (SC-005: nine tests)
BRIEF.md                                          # NEW ## Memory layer section (WP-3)
CHANGELOG.md                                      # ### Fixed entry under Unreleased (WP-3)
qa/memory-contradiction-evidence/                 # NEW: comparison.json + README.md (WP-3)
```

**Structure Decision**: single-package layout unchanged; all changes stay inside the
memory adapter's contradiction boundary and its fixture/test/evidence surfaces
(charter directive 1 scope guard; C-001).

## Branch Contract (stated 1/2 — repeated in the final report)

- Current branch at plan start: `dev` (verified `git branch --show-current`).
- Planning/base branch: `dev` — single_branch topology settled at create (`meta.json`
  `topology: single_branch`, `target_branch: dev`; spec header). Plan artifacts commit
  directly on `dev`.
- Final merge target: `dev`; the mission PR (implementation phase) targets `dev` per the
  charter branch strategy.
- `setup-plan` was run by the plan author per the assignment contract ("run the plan
  step"); it commits the substantive `plan.md` and emits the phase events.

## Resolved Open Questions → Plan Decisions

The single open question carried by spec.md (OQ-15) is resolved here; none requires an
operator decision (no Decision Moments opened — nothing bound-needed was unbound;
OQ-16/OQ-17 were already resolved by the operator as BD-4/BD-5).

### PD-1 — Conflict-evidence gate (OQ-15 → FR-002, SC-001/SC-002)

A `ContradictionFinding` is emitted for a pair only when, on top of the existing gates
(topic-related, not a supersession, texts differ), **both facts parse into assertion
evidence**:

1. **Supported deterministic patterns** (parsed on the lowercased, trimmed text):
   - **Copula**: `^(?:the\s+)?(.+?)\s+(?:is|are)\s+(.+?)\.?$` — subject = group 1
     (optional leading "the"), value = group 2 (to the optional trailing period).
   - **Assignment**: `^([^:]+):\s*(.+?)\.?$` — key = group 1, value = group 2.
2. **Key normalization**: subject/key → the existing `contentWords` (`:51-58`:
   lowercased, length ≥ 3, minus the 58-word `STOP_WORDS` set `:40-49`), reused as-is —
   no noise word is re-admitted (spec edge case); keys are sorted and joined for
   comparison.
3. **Verdict**: finding iff both assertions parse, both keys are **non-empty**, the key
   sets are equal, and the values differ (lowercased string inequality — negation such
   as "is not available" vs "is available" is handled by value inequality; no separate
   polarity detector).

**Ambiguous-pair treatment** (OQ-15; spec edge case): a pair where either fact fails to
parse (no copula/colon — e.g. "Mira maintains the deploy scripts."), or a key reduces
to empty after stopword removal, or the keys differ → **no finding** (precision-first,
fail-closed). Every such outcome appears in the WP-3 comparison artefact, never stays
implicit.

**Supersession precedence**: the timestamp branch (`:152-167`) is checked first and is
unchanged (E6); the gate sits inside the contradiction branch only (`:169-181`).

**Pair selection unchanged**: `buildPairs` (`:119-137`) and the `topicRelated` gate
(`:220`) are untouched — no global overlap threshold is adopted. The issue forbids one
without regression evidence; the gate delivers the issue's "evidence of incompatible
assertions about a common subject and property" strictly, and probes P-2/P-3 confirm
short genuine conflicts survive it before any threshold question arises.

**Alternatives rejected**:
- (a) *Global shared-word threshold (≥2 shared content words)*: breaks single-word
  genuine conflicts ("The deadline is X." vs "The deadline is Y." share only "deadline");
  the issue directs inspecting pair classification first and checking short genuine
  conflicts before any threshold change. The gate does both; the threshold stays put.
- (b) *Negation/polarity detector*: broader than needed, non-deterministic risk; value
  inequality already separates negated pairs.
- (c) *Embedding/semantic similarity*: violates NFR-001 offline determinism and the
  issue scope (no live inference).

Probe validation: P-2 (scratch corpus — QA3-001 pair dropped, genuine contact pair kept),
P-3 (shipped fixtures — `contradictory` 2→2 with exactly the pinned IDs, `consistent`
0→0, `stale` 0→0 → all nine tests stay green), P-5 (designed corpus — 18 base findings
→ 3 kept: 15 false alarms removed, 3 genuine kept, 1 supersession unchanged).

### PD-2 — Labelled corpus shape (FR-001 → WP-1)

New mission-owned fixture directory `tests/fixtures/memory/contradiction-corpus/`
(BD-5): `MEMORY.md` (sections Backup, Contact Method, Project Status, Project Lead,
Tooling), `USER.md` (Backup, Contact Method, Tooling) — 8 section instances (5 MEMORY +
3 USER) — `manifest.json` with labels, verified by probe P-5. The section layout is the
normative corpus shape: the QA3-001 texts are pinned verbatim below, the contact-method
and project-lead texts by contract §6, and the Tooling and Project-Status texts are
authored at implementation within this layout (the dated-update shape is sketched in
contract §6). The corpus texts are authoritative; P-5's counts (13 facts, 18 base
findings → 3 kept, 15 dropped) are plan-time probe outputs, re-derived over the corpus
as built and recorded in the WP-3 artefact.
**Dated facts must carry `timeSensitive: true`**: `FactParser`
parses inline dates only for time-sensitive labels (`lint.ts:176-179`; probe P-4 lesson
— an unlabelled dated pair silently loses its supersession and falls to the text path).
The regression test records the actual QA3-001 failing pair verbatim (E3):
`memory-backup-0 ↔ user-backup-0` ("The backup region is Dublin." ↔ "The backup owner is
Mira.") and `memory-backup-1 ↔ user-backup-0` ("The deploy owner is Mira." ↔ "The backup
owner is Mira."). Fact IDs derive from section headings (P-5 confirmed the ID set); the
tests pin IDs and texts. A `tests/fixtures/memory/README.md` layout row documents the
new directory (single editor; no concurrent mission on memory fixtures — M55 merged,
BD-5).

### PD-3 — Test surface and red window (FR-001/FR-002 → WP-1/WP-2)

New test file `tests/unit/memory/contradiction-precision.test.ts`: library-level corpus
assertions plus a CLI-surface assertion via in-process `runCli` (pattern
`tests/unit/cli.test.ts:16`; a static-only `AdapterManifest` with one
`StaticLintCase` — `src/adapters/memory/index.ts:35-49` — needs no endpoint because
`doMemoryRun` requires one only for behavioural cases, `src/cli/index.ts:1066-1076`;
manifest built inline/temp like `tests/integration/memory/memory-suite.test.ts:53`).
Existing `tests/unit/memory/contradiction.test.ts` stays unmodified (SC-005).
**Intentional red window**: after WP-1 lands on `dev`,
`pnpm vitest run tests/unit/memory/contradiction-precision.test.ts` fails on the 15
false-alarm assertions P-5 enumerates (the 2 QA3-001 pairs plus 13 cross-talk
compatible/ambiguous pairs — a finding where none is expected; the QA3-001 pair is one
of them, not the only one); the nine existing tests stay green throughout (P-3). Green
after WP-2. Recorded with exact commands in Test Strategy.

### PD-4 — Comparison artefact (FR-003 → WP-3)

`qa/memory-contradiction-evidence/comparison.json` + `README.md` (precedent
`qa/refusal-evidence/`): one row per corpus pair that surfaces in either run — label,
expected classification, base actual, post-fix actual, error direction (shape:
`data-model.md`). Both directions are covered: **false alarms** (15 base findings
removed — the QA3-001 family plus cross-talk compatible/ambiguous pairs; P-5
enumeration, counts re-derived over the corpus as built) and **missed conflicts**
(zero: all 3 genuine pairs are flagged at base and post-fix; SC-002 ratchet).
Generated by running the linter over the corpus at the post-WP-1/pre-WP-2 commit on
`dev` (WP-1's merge commit — the earliest commit that contains the corpus with the gate
still absent; `04c1e5c` itself predates the corpus) and at the post-WP-2 commit; the
README records provenance (SHAs, commands).

### PD-5 — Rubric surface (FR-004 → WP-3; BD-4/OQ-16(a))

New `## Memory layer` section in `BRIEF.md` (top-level `##`; heading text exactly
"Memory layer" → GitHub anchor `#memory-layer`, matching `RUBRIC_CITATION`'s existing
fragment, `lint.ts:19-20`). Content: **§3.1 staleness tolerance** (`STALENESS_TOLERANCE_DAYS
= 90`, `lint.ts:25`, reference-date driven) so the citation's §3.1 reference resolves;
**§3.2 contradiction classification contract** = the substance of
`contracts/contradiction-classification.md` (deterministic patterns, ambiguous-pair
treatment, concrete boundary examples). **No redeclaration of `RUBRIC_CITATION`** (C-002
holds). Carried observations, recorded not fixed here (BD-4): the constant's URL host is
`garrison-hq/muster` while the repo origin is `Ocelle-HQ/muster`; and
`docs/rubric/recorded-gaps.md` RG-006's closes-when names `docs/rubric/*.md`, which this
mission does not publish (OQ-16 chose the BRIEF.md surface) — RG-006 stays untouched.

### Bound-decision compliance

- **BD-1 (problem statement)**: the plan refines classification, not the overlap
  threshold (PD-1); `topicRelated` untouched.
- **BD-2 (success criteria)**: the five acceptance bullets are operationalised as
  SC-001…SC-005 and carried as ACs.
- **BD-3 (scope boundaries)**: memory static contradiction lint only; no live inference,
  recall-grading changes or crosslayer lint rewrite.
- **BD-4 (rubric surface)**: PD-5 creates the BRIEF.md anchor section; no citation
  redeclaration.
- **BD-5 (fixture ownership)**: PD-2 mission-owned fixture directory; `consistent` and
  the cassettes are untouched (P-3 verifies).

## Implementation Concern Map

> Concerns are not work packages; `/spec-kitty.tasks` translates them.

### IC-01 — Corpus characterisation (issue WP-1)

- **Purpose**: labelled corpus + red-first regression test pinning the actual QA3-001
  pair (PD-2, PD-3), including the CLI-surface assertion.
- **Relevant requirements**: FR-001, SC-001, SC-005; US1, US2, US3.
- **Affected surfaces**: `tests/fixtures/memory/contradiction-corpus/**` (new),
  `tests/unit/memory/contradiction-precision.test.ts` (new),
  `tests/fixtures/memory/README.md` (layout row).
- **Sequencing/depends-on**: none (foundation).
- **Risks**: timeSensitive labelling miss → supersession does not fire (P-4 lesson; R-2).

### IC-02 — Evidence gate (issue WP-2)

- **Purpose**: the assertion-evidence gate inside `classifyPair`'s contradiction branch
  (PD-1), making WP-1 green while the nine existing tests stay green (P-3).
- **Relevant requirements**: FR-002, FR-005, SC-001, SC-002, NFR-001; US1, US2, US3.
- **Affected surfaces**: `src/adapters/memory/contradiction.ts` (gate helper + condition
  at `:169`; docstring citing the BRIEF.md memory-layer section).
- **Sequencing/depends-on**: IC-01 (the corpus pins the behaviour red-first).
- **Risks**: over-narrowing genuine conflicts outside the corpus (R-1); the red window
  between merges (R-3).

### IC-03 — Measurement and rubric (issue WP-3)

- **Purpose**: before/after comparison artefact + BRIEF.md memory-layer section +
  CHANGELOG entry (PD-4, PD-5).
- **Relevant requirements**: FR-003, FR-004, SC-003, SC-004; US4.
- **Affected surfaces**: `qa/memory-contradiction-evidence/**` (new), `BRIEF.md`,
  `CHANGELOG.md`.
- **Sequencing/depends-on**: IC-02 (the post-fix run is needed).
- **Risks**: anchor drift (R-5).

## Work-Package Slice Preview (for /spec-kitty.tasks — not tasks.md)

Disjoint `owned_files` per slice; 3 slices (the issue's WPs 1:1). Model routing per the
ground rules: implementer Sonnet (well-specified — the mechanism is fully pinned by the
contract and probes), review Opus (every WP review).

| Slice | Owned files | Depends | Model |
|---|---|---|---|
| WP-1 Corpus characterisation (IC-01) | `tests/fixtures/memory/contradiction-corpus/**`, `tests/unit/memory/contradiction-precision.test.ts`, `tests/fixtures/memory/README.md` | — | implement sonnet / review opus |
| WP-2 Evidence gate (IC-02) | `src/adapters/memory/contradiction.ts` | WP-1 | implement sonnet / review opus |
| WP-3 Measurement + rubric (IC-03) | `qa/memory-contradiction-evidence/**`, `BRIEF.md`, `CHANGELOG.md` | WP-2 | implement sonnet / review opus |

No slice touches `tests/unit/memory/contradiction.test.ts`, `src/adapters/memory/lint.ts`,
`tests/fixtures/memory/consistent`, `fixtures/cassettes/memory`, `src/core/`, crosslayer
or schemas (C-001/C-002/C-003; FR-005).

## Test Strategy

Runner: Vitest via `pnpm test`; gates `pnpm build`, `pnpm typecheck`,
`pnpm typecheck:tests` (AGENTS.md). Per-WP ACs run the quickstart's targeted commands;
mission-level AC: full suite green (NFR-002/SC-005) + byte-stable replay of the corpus
lint twice, outputs diffed (NFR-001) + comparison artefact regenerated (FR-003).

**Red window (intentional, between the WP-1 and WP-2 merges on `dev`)**:

- Expected FAIL: `pnpm vitest run tests/unit/memory/contradiction-precision.test.ts` —
  the 15 false-alarm assertions P-5 enumerates (the 2 QA3-001 pairs + 13 cross-talk
  compatible/ambiguous pairs; a finding where none is expected); the QA3-001 pair
  `memory-backup-0 ↔ user-backup-0` is one of the failing assertions, not the only one.
- Expected PASS: `pnpm vitest run tests/unit/memory/contradiction.test.ts` — the nine
  tests (P-3 verified gate preservation).
- After WP-2: both green; full suite green.

Coverage: the gate is a pure function → table-driven unit cases (copula, assignment,
unparseable, empty-key, negation) plus the corpus fixture → ≥80% new-code coverage
without live-model runs. The CLI-surface test follows the `tests/unit/cli.test.ts`
in-process pattern (static-only manifest, no endpoint).

## Risks and Mitigations

| # | Risk | Mitigation |
|---|---|---|
| R-1 | Gate over-narrows genuine conflicts not represented in the corpus (false negatives) | Contract enumerates patterns + documented limits; comparison artefact shows zero missed conflicts on the corpus; genuine shapes probe-validated (P-2/P-3/P-5); full-suite ratchet |
| R-2 | Corpus timeSensitive labelling miss → supersession does not fire, dated test red | PD-2 pins the labels; P-4 lesson recorded; WP-1 AC runs the dated-update assertion |
| R-3 | Red window between the WP-1 and WP-2 merges on `dev` | Intentional and recorded with exact commands (Test Strategy); the window is intra-mission — the PR merges the pair together |
| R-4 | CLI test environment friction (runCli options, manifest shape) | Follow `tests/unit/cli.test.ts:16` + `memory-suite.test.ts:53` patterns; a static-only manifest needs no endpoint (`src/cli/index.ts:1066-1076`) |
| R-5 | BRIEF.md anchor drift (heading text must slugify to `memory-layer`) | Heading pinned exactly `## Memory layer`; WP-3 AC greps the heading and the anchor |
| R-6 | Stopword-list re-admission re-introduces noise into keys | The gate reuses `contentWords`/`STOP_WORDS` as-is (E1); no new word lists |

## Complexity Tracking

No Charter Check violations — section empty by design.

## Traceability (spec → plan)

| Spec item | Plan decision / concern | Slice |
|---|---|---|
| FR-001 (labelled corpus, QA3-001 pair recorded) | PD-2, PD-3; IC-01 | WP-1 |
| FR-002 (evidence gate) | PD-1; IC-02 | WP-2 |
| FR-003 (both error directions) | PD-4; IC-03 | WP-3 |
| FR-004 (rubric boundaries) | PD-5; `contracts/contradiction-classification.md`; IC-03 | WP-3 |
| FR-005 (pinned-contract ratchet) | PD-1 (selection untouched); P-3; SC-005 ACs | all |
| NFR-001 (deterministic byte-stable) | PD-1 (pure gate); Test Strategy replay | WP-2 AC |
| NFR-002 (offline full suite) | Test Strategy; CLI static-only | all |
| C-001 (scope boundary) | Structure Decision; WP owned_files | all |
| C-002 (adapter boundary, citation reuse) | PD-5 (no redeclaration); WP-2 docstring only | WP-2, WP-3 |
| C-003 (fixture ownership) | PD-2; P-3 verifies consistent/cassettes untouched | WP-1 |
| SC-001 | PD-1 + PD-3 (library + CLI; duplicates pinned) | WP-1, WP-2 |
| SC-002 | PD-1 (genuine kept; P-2/P-3/P-5); ratchet ruling below | WP-1, WP-2 |
| SC-003 | PD-4 | WP-3 |
| SC-004 | PD-5 + contract (zero undocumented paths) | WP-3 |
| SC-005 | P-3 + Test Strategy | all |
| US1 | IC-01/IC-02 | WP-1, WP-2 |
| US2 | IC-01/IC-02 | WP-1, WP-2 |
| US3 | PD-1 supersession precedence | WP-1, WP-2 |
| US4 | PD-4/PD-5; IC-03 | WP-3 |
| US5 | FR-005 ratchet ACs | all |

## Rulings

- Model routing: ground rules name Opus for the plan author; the harness pool runs
  `spark/Qwen4-35B-A3B:high` — recorded in the header (precedent: refusal-grading plan).
- Supply chain: no dependency add/upgrade/removal → DIRECTIVE_051 checklist not
  triggered; recorded in `research.md` plan-phase appendix (silence is not compliance).
- SC-002 conditional ("if SC-002 is to stay non-trivial, the corpus must include a
  currently-missed genuine-conflict class"): **not exercised, by design** — no
  catchable miss class exists: the base over-fires inside its `topicRelated` gate (every
  topic-related, non-supersession, differing-text pair gets a finding; E2), and the only
  miss class (non-topic-related pairs) is pinned as correct non-findings by the
  discrimination control (E4 test 6, memory-adapter FR-009). The evidence gate only
  narrows. SC-002 stays a pure ratchet; the precision non-vacuity lives in SC-001
  (squad ruling 1, `reviews/spec.squad.md`).
- Adversarial-squad dispositions: the spec-squad findings (SC-002 relabel, M55 premise
  removal, stopword count 48→58, nine-test inventory, SC-001 duplicates clause) were
  folded at `6a680e1`/`04c1e5c`; all applied; none dropped.
- Decision candidates for the operator: **none** — OQ-15 is resolved from the issue
  direction plus probe evidence (PD-1); OQ-16/OQ-17 were already bound (BD-4/BD-5).
- Carried observations (recorded, not fixed): the RUBRIC_CITATION host mismatch
  (garrison-hq vs Ocelle-HQ); the RG-006 closes-when wording versus the BRIEF.md
  surface.