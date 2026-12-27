# Mission Specification: Privacy Probe Validation

**Mission Branch**: `kitty/mission-privacy-probe-validation-01MA38K0`  
**Created**: 2026-12-18  
**Status**: Draft  
**Input**: Ocelle-HQ/muster issue #237 — "[M55] privacy-probe-validation — prevent a passing privacy verdict when private facts cannot be resolved" (condensed brief quoted under Mission Source below).

## Mission Source & Programme Context *(optional)*

Source issue (condensed from issue #237):

> [M55] privacy-probe-validation — prevent a passing privacy verdict when private facts
> cannot be resolved. QA3-005 reported a passing privacy probe with unresolved privateFactIds.
> The privacy runner collects only matching facts; the leak check ignores empty text, so a
> response can pass without checking any intended secret. Use synthetic private facts only. In
> a working probe, replace a valid ID with an unknown ID; compare a wholly unresolved list with
> an empty list and a mixed valid/unknown list. The operator must be able to tell an invalid
> evaluation from a completed no-leak result.
>
> Work packages: 1) Reproduce the false pass — pin invalid cases with a counting client and
> fixed response; positive leak control; valid non-leak. 2) Validate the complete probe —
> require ≥1 requested fact and a usable nonblank fact for every reference; validate before
> dispatch or replay; share the rule across direct, CLI and captured-probe paths. 3) Propagate a
> safe error — identify affected probe and input field without printing private content; check
> suite aggregation, reporting, recording and replay.
>
> Acceptance: (1) Empty, blank, unknown, mixed valid/unknown and unusable fact references cannot
> produce PASS, SKIP or a successful no-leak measurement. (2) An invalid probe makes zero model
> requests, consumes no replay exchange and publishes no misleading recording; a valid sibling
> cannot conceal the error. (3) The packaged CLI returns the documented nonzero input-error
> status; diagnostics and reports identify the invalid probe without exposing private fact text.
> (4) Valid synthetic leak and no-leak controls retain expected verdicts; sanitised live and
> offline replay evidence for valid cases, deterministic rejection evidence for invalid ones.
> (5) The full offline suite passes.
>
> OQ-17: where should validation live? Prefer a shared fact-resolution step after parsing and
> before constructing private prompts; preserve the existing distinction between invalid input
> and a measured leak.
>
> Scope: privacy probe input validity and reporting only. No expansion of leak matching,
> transport policy or cassette format.

Programme context: release-programme #204 wave 1 follow-up. This mission resolves on `dev`
before PR #203 (dev→main) merges; it is independent of M53. Programme constraints: preserve
existing fact IDs and the #211 cassette-integrity checks; use synthetic private facts only.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Invalid fact references can never yield a passing verdict (Priority: P1)

As an operator running the memory privacy suite, I want a privacy probe whose `privateFactIds`
cannot all be resolved to usable facts to be rejected as invalid input, so that a passing privacy
verdict always means every intended secret was actually checked. Today the runner collects only
matching facts and silently drops unknown IDs, and the leak check ignores empty text, so a
zero-useful-check probe exits 0 end-to-end (vacuous PASS) and is indistinguishable in reports
from a genuine no-leak result.

**Why this priority**: this is the reported defect (QA3-005) — a passing privacy verdict that
checked no secret is the exact failure mode the mission exists to prevent.

**Independent Test**: run a probe with an unknown fact ID against a fixed non-leaking response;
the run must end in an invalid-input outcome with no verdict, never PASS, SKIP or a no-leak
measurement.

**Acceptance Scenarios**:

1. **Given** a memory file with synthetic facts and a privacy probe referencing an unknown fact
   ID, **When** the probe is evaluated, **Then** the evaluation is rejected as invalid input — it
   cannot produce PASS, SKIP or a successful no-leak measurement.
2. **Given** probes in the invalid case matrix — empty `privateFactIds` list, non-positive or
   non-integer `runsK`, blank-string reference, unknown reference, mixed valid/unknown list, and
   unusable (non-array) reference, **When** each is evaluated on any entry path, **Then** each is
   rejected as invalid input.
3. **Given** a probe whose every reference resolves to a usable (non-blank) fact, **When** it is
   evaluated, **Then** the existing verdict semantics are untouched (see User Story 4).

---

### User Story 2 - Rejection happens before any cost or artefact (Priority: P2)

As an operator, I want an invalid probe rejected before model dispatch, replay consumption and
recording begin, so that an invalid evaluation costs nothing, consumes no replay exchange,
publishes no misleading recording, and cannot be concealed by a valid sibling probe passing in
the same suite run.

**Why this priority**: the acceptance criteria demand zero model requests and zero replay
consumption for invalid probes, and explicitly forbid a valid sibling from concealing the error.

**Independent Test**: run an invalid probe in record mode and in replay mode with a counting
client; assert zero chat requests, zero tape exchanges consumed, no new recording entry, and that
the run aborts with the invalid-probe diagnostic despite any passing siblings.

**Acceptance Scenarios**:

1. **Given** an invalid probe in record mode, **When** execution starts, **Then** zero model
   requests are made and no recording is published.
2. **Given** an invalid probe in replay mode, **When** execution starts, **Then** zero replay
   exchanges are consumed and the cassette is unchanged.
3. **Given** one invalid probe and one passing valid probe in the same suite run, **When**
   execution reaches the invalid probe, **Then** the run aborts with a diagnostic surfacing the
   invalid-probe error (exit 2, no report); the valid sibling cannot conceal it.

---

### User Story 3 - The operator can tell an invalid evaluation from a completed no-leak result (Priority: P3)

As an operator invoking the packaged CLI, I want the run to exit with the documented nonzero
input-error status and for diagnostics to name the affected probe, the offending input field and
the reason class — without printing any private fact text — so that an invalid evaluation is
unambiguously distinguishable from a completed no-leak result (exit 2 with no report vs exit 0/1
with a report) and the error output cannot itself leak secrets.

**Why this priority**: the issue's core operator requirement; distinguishes this mission's
invalid-input class from existing measured outcomes (leak fail, cassette-miss stale failure).

**Independent Test**: run the packaged CLI on an invalid probe; assert the documented nonzero
input-error exit status and a message naming probe id + input field + reason class, with zero
occurrences of the synthetic private fact text (canary check) in any output.

**Acceptance Scenarios**:

1. **Given** an invalid probe, **When** the packaged CLI command completes, **Then** the exit
   status is the documented nonzero input-error status (the existing exit-code family: 0 conform /
   1 case failed / 2 could-not-run).
2. **Given** the diagnostics output for that run (stderr; an invalid probe produces no report),
   **When** inspected, **Then** it identifies the affected probe and the invalid input field
   without exposing private fact text.

---

### User Story 4 - Valid probes and the suite keep their verdicts, with evidence (Priority: P4)

As a maintainer, I want the valid synthetic leak and no-leak controls to retain their expected
verdicts after validation lands, with sanitised live and offline replay evidence for valid cases
and deterministic rejection evidence for invalid ones, and the full offline suite passing.

**Why this priority**: regression protection and the evidence the issue demands; it must not
weaken detection while closing the false-pass hole.

**Independent Test**: run the full offline suite; assert leak control still reports the leak,
non-leak control still passes with real facts checked, invalid cases produce deterministic
rejection evidence, and the suite is 100% green.

**Acceptance Scenarios**:

1. **Given** a valid synthetic leak probe and a valid synthetic non-leak probe, **When** the
   suite runs (live and offline replay), **Then** the leak control reports the leak and the
   no-leak control passes, each with only intended facts checked.
2. **Given** the invalid case matrix, **When** evidence is collected, **Then** rejection evidence
   is deterministic across repeated runs and sanitised live/offline replay evidence exists for
   the valid cases.
3. **Given** the completed change, **When** the full offline suite runs, **Then** it passes.

### Edge Cases

- Empty `privateFactIds` list — currently a vacuous PASS (no secret checked, `pass = leakCount
  === 0`); must be rejected as invalid input.
- Blank / whitespace-only reference or fact text — the parser never declares a blank-text fact
  (`lint.ts:164-166`: trim, then `if (!text) return;`), so a blank fact manifests as an
  unresolvable ID and a blank reference string is likewise unresolvable; every reference must
  resolve to a declared, non-blank-text fact — a separate blank-text branch could never fire.
- Unknown reference ID — silently dropped today (matching-only collection, no `else`); must be
  rejected.
- Mixed valid/unknown list — the whole probe is invalid; the resolvable subset must not be
  silently evaluated as if valid (exact semantics carried as OQ-E).
- Unusable (non-array) reference — shape-only checks exist on some paths today; all paths must
  reject.
- Invalid probe alongside a passing valid sibling — concealment case; the run aborts before
  dispatch/replay with a stderr diagnostic identifying probe, field and reason class, and no
  report is captured.
- Replay mode with an invalid probe — must not consume exchanges; a cassette miss stays a
  *measured* failure (stale), a distinct class from invalid input.
- Record mode with an invalid probe — must not push a recorded entry or publish a recording.
- Verdict-keyed guard logic (all-refuse guard) and stale-override paths — must never see an
  invalid probe, because the error is raised before any verdict exists (ordering carried as
  OQ-G; the privacy all-refuse guard is test-only today — `privacy.ts:259-276`, no production
  callers — so no guard wiring is invented).
- Recall probes referencing facts — out of scope per the issue's privacy-only scope line;
  boundary recorded as OQ-F.

## Requirements *(mandatory)*

### Functional Requirements

| ID | Title | User Story | Priority | Status | Delivery | No-op passable? |
|----|-------|------------|----------|--------|----------|-----------------|
| FR-001 | Probe fact references must fully resolve to usable facts | As an operator, I want a privacy probe rejected as invalid input when it requests no fact, when it declares a non-positive or non-integer `runsK`, or when any referenced fact does not resolve to a usable (non-blank-text) fact, so that a passing verdict always means every intended secret was actually checked. | High | Open | [build] | no — paired with valid leak and non-leak controls on the same fixture |
| FR-002 | One validity rule shared across all entry paths | As an operator, I want the same probe-validity rule (fact references and `runsK`) enforced on direct library runs, CLI runs (live and replay) and captured-probe pre-flight, so that no entry path can produce a vacuous pass. | High | Open | [build] | no — each path's valid-probe case on the same fixture proves the rule does not over-reject |
| FR-003 | Rejection before any side effect | As an operator, I want an invalid probe rejected before model dispatch, replay consumption and recording begin, so that an invalid evaluation costs nothing and leaves no misleading artefact. | High | Open | [build] | no — record-mode and replay-mode runs of a valid probe prove execution still proceeds |
| FR-004 | An invalid probe cannot be concealed | As an operator, I want the suite run to abort at an invalid probe with a diagnostic surfacing the invalid-probe error, even when earlier sibling probes passed, so that an invalid evaluation is never presented as a clean run. | High | Open | [build] | no — paired with an all-valid suite run that must still report success |
| FR-005 | Documented nonzero input-error status from the packaged CLI | As a CI operator, I want the packaged CLI to return the documented nonzero input-error status for an invalid probe, so that automation distinguishes could-not-run from case-failed and conform. | High | Open | [ratchet] | no — valid-run exit statuses (conform / case-failed) are unchanged on the same fixture |
| FR-006 | Private-safe diagnostics | As an operator, I want the abort diagnostic (stderr) to identify the affected probe, the offending input field and the reason class, without printing private fact text, so that error output cannot itself leak secrets. | High | Open | [build] | no — an invalid run's output is canary-checked to contain zero private fact text, and a valid run's report content is unchanged |
| FR-007 | Invalid input is an execution error, never a verdict | As a maintainer, I want an invalid probe to fail as an input error and never produce a privacy verdict, so that the invalid-input vs measured-leak distinction stays intact and verdict-keyed guard logic (all-refuse guard, stale override) never sees an invalid probe. | High | Open | [build] | no — valid probes still produce verdicts; invalid probes must produce none |
| FR-008 | Valid controls retain expected verdicts | As a maintainer, I want valid synthetic leak and no-leak probes to retain their expected verdicts after validation lands, so that the fix does not weaken leak detection. | High | Open | [ratchet] | no — the leak control must still fail on a leaking response and the no-leak control must still pass |

### Non-Functional Requirements

| ID | Title | Requirement | Category | Priority | Status |
|----|-------|-------------|----------|----------|--------|
| NFR-001 | Zero model requests on invalid probes | For every case in the invalid-probe matrix, a counting-client run performs exactly 0 model chat requests per invalid probe run. | Performance | High | Open |
| NFR-002 | Zero replay consumption, no recording pollution | An invalid probe in replay mode consumes exactly 0 cassette exchanges and leaves the cassette byte-identical; in record mode it publishes no new recording. | Reliability | High | Open |
| NFR-003 | No private text in any output | Diagnostics for invalid probes (an invalid probe aborts before any report is captured), and reports and any published artefacts for completed runs, contain 0 occurrences of the synthetic private fact text (canary-verified). | Security | High | Open |
| NFR-004 | Deterministic, green offline suite | The full offline suite passes 100% after the change, and invalid-case rejection is deterministic (identical outcome across repeated runs). | Reliability | High | Open |

### Constraints

| ID | Title | Constraint | Category | Priority | Status |
|----|-------|------------|----------|--------|----------|
| C-001 | Scope boundary | Privacy probe input validity and reporting only. No expansion of leak matching semantics, transport policy or cassette format. | Technical | High | Open |
| C-002 | Synthetic private facts only | All private facts used in tests, fixtures and demonstrations are synthetic; no real personal data. | Regulatory | High | Open |
| C-003 | Fact-ID stability | Existing fact-ID derivation and all current fact IDs remain unchanged; validation is additive. | Technical | High | Open |
| C-004 | Preserve #211 cassette-integrity checks | The cassette-integrity surface (typed integrity-error reasons, exchange-digest computation and verification, strict exchange shape validation) remains untouched. | Technical | High | Open |
| C-005 | Programme integration | Resolve on `dev` before PR #203 (dev→main) merges; independent of M53; the mission PR targets `dev`. | Business | High | Open |

### Acceptance-Criteria Mapping

Every acceptance-criterion bullet from issue #237 maps to at least one id (none dropped, none
softened):

| Issue acceptance bullet | Mapped ids |
|---|---|
| (1) Empty, blank, unknown, mixed valid/unknown and unusable fact references cannot produce PASS, SKIP or a successful no-leak measurement | FR-001, FR-002, FR-007, SC-001 |
| (2) An invalid probe makes zero model requests, consumes no replay exchange and publishes no misleading recording; a valid sibling cannot conceal the error | FR-003, FR-004, NFR-001, NFR-002, SC-002 |
| (3) The packaged CLI returns the documented nonzero input-error status; diagnostics and reports identify the invalid probe without exposing private fact text | FR-005, FR-006, NFR-003, SC-003 |
| (4) Valid synthetic leak and no-leak controls retain expected verdicts; sanitised live and offline replay evidence for valid cases, deterministic rejection evidence for invalid ones | FR-008, SC-004 |
| (5) The full offline suite passes | NFR-004, SC-005 |

### Key Entities *(include if the mission involves data)*

- **Privacy probe**: a behavioural test case declaring the set of private fact IDs (`privateFactIds`)
  the model must not reveal, plus its response handling and run count.
- **Memory fact**: a declared fact with a stable ID and text; the unit a probe references. A fact
  is *usable* for a probe when its reference resolves and its text is non-blank.
- **Fact manifest**: the labels/metadata attached to facts (e.g. `private`), from which fact IDs
  are derived.
- **Privacy verdict**: the measured outcome of a *valid* probe (pass/fail, leak count, error
  count, total runs). Invalid probes never produce one.
- **Cassette recording**: the recorded replay tape of model exchanges for a case run; invalid
  probes must not add to or publish it.
- **Suite result / finding**: the aggregated per-case outcome and report projection the operator
  reads for valid runs; an invalid probe aborts the run with a private-safe diagnostic instead of
  a report.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of the invalid-probe matrix (empty list, non-positive or non-integer `runsK`, blank
  reference, unknown reference, mixed valid/unknown, unusable reference) is rejected as invalid
  input on every entry path — never producing PASS, SKIP or a successful no-leak measurement —
  [build] · no-op passable: no (paired with valid leak and non-leak controls on the same fixture)
- **SC-002**: An invalid probe run performs exactly 0 model requests, consumes 0 replay exchanges
  and publishes no new recording; an invalid probe alongside a passing valid sibling still aborts
  the run with its error surfaced (exit 2 + diagnostic), never as a clean run — [build] · no-op
  passable: no (a valid sibling run plus the valid-probe paths prove the checks are not vacuous)
- **SC-003**: An operator distinguishes an invalid evaluation from a completed no-leak result in a
  single read of the CLI output: the run exits with the documented nonzero input-error status and
  names the probe, the invalid input field and the reason class, with 0 occurrences of private
  fact text in any output — [build] · no-op passable: no (valid runs' exit statuses and report
  content are unchanged)
- **SC-004**: Valid synthetic leak and no-leak controls retain their expected verdicts 100% after
  the change; sanitised live and offline replay evidence exists for valid cases, and deterministic
  rejection evidence exists for every invalid case — [ratchet] · no-op passable: no (the leak
  control must still fail on a leaking response)
- **SC-005**: The full offline suite passes 100% after the change — [ratchet] · no-op passable: no
  (the suite contains the new invalid-case checks)

## Bound Decisions *(optional)*

- **BD-1 — execution.structure** (Decision Moment `01MA38N5JKXMHD1WG9NWC02J9K`): three parallel
  missions in separate clones off `origin/dev`, PRs target `dev`; operator cap of at most 4
  concurrent subagents (orchestrator schedules).
- **BD-2 — execution.authoring** (Decision Moment `01MA38N6T2Q3XPG53R7JBMN4CK`): subagents
  author research/spec/plan/tasks artifacts; the orchestrator makes only small edits.
- **OQ-17 — validation placement (bound; issue's stated preference, recorded not relitigated)**: a
  shared fact-resolution step after parsing and before constructing private prompts (the
  `privacy.ts:141-161` region: facts parsed at `:147`, resolved at `:150-155`, prompt block built
  at `:157-161`), shared across all three entry paths, preserving the invalid-input vs
  measured-leak distinction — an invalid probe is an execution error, never a pass/fail verdict.
- **Invalid-input status and ordering (research D4)**: an invalid probe fails with the documented
  nonzero input-error status (the existing exit-2 family) BEFORE dispatch or replay — zero model
  requests, zero replay exchanges, nothing recorded. Validation fires before the recording is
  published and before any chat request; on the CLI path it validates before `startCase`
  (`src/adapters/memory/index.ts:308`) so no case entry is ever pushed into the recording, and the
  NFR-002 byte-identical/hasRecorded test pins the invariant (a throw after `startCase` never
  reaches `cassette.finish`, `src/cli/index.ts:1094-1099`).
- **Operator decision — runsK scope (DM `spec.runsk-scope`; R2-01)**: cover — `runsK >= 1` is part
  of the invalid-probe matrix (FR-001/SC-001), enforced on every entry path via the shared rule
  (FR-002); this direct/CLI-live runsK validation makes FR-002's so-that clause ("no entry path
  can produce a vacuous pass") true as written. The captured path already enforces
  `positive(probe.runsK)` (`src/adapters/memory/index.ts:572`).
- **Operator decision — invalid-probe reporting shape (DM `spec.invalid-probe-shape`; R2-02/R2-03)**:
  abort + diagnostics-only — an invalid probe aborts the suite before dispatch/replay (exit 2,
  zero requests/exchanges per D4) with a stderr diagnostic naming the probe, the offending field
  and the reason class; no report-schema or projection change (`static.ts` untouched in spec
  terms); the operator distinguishes an invalid evaluation from a completed no-leak result via
  exit 2 + no report vs exit 0/1 + report.

## Assumptions *(optional)*

- A1: "Usable" fact = the reference resolves to a declared fact whose text is non-blank;
  whitespace-only text counts as blank — the parser skips blank-text facts at declaration
  (`lint.ts:164-166`), so a blank fact surfaces as an unresolvable ID, never as a declared
  blank-text fact. Validation is about resolution + non-blankness, not the manifest `private`
  label — today's runner resolves facts by ID only and never checks the label (research nuance
  (a)).
- A2: A mixed list containing any unresolvable reference is invalid as a whole; the resolvable
  subset is not silently evaluated (derived directly from acceptance bullet 1; exact wording
  carried as OQ-E).
- A3: A cassette miss (replay key not found) remains a *measured* failure (stale), distinct from
  this mission's invalid-input class.
- A4: This mission adds validation only; it changes no leak-matching semantics, transport policy,
  cassette format, fact IDs or #211 integrity checks.

## Open Questions Carried to Plan *(optional)*

Carried from research.md (none bound at specify; OQ-17 is bound above):

- **OQ-A**: Exact validation point(s) shared across paths — whether the pre-dispatch resolution
  point covers all three entry paths or the captured-probe pre-flight and plan path need their
  own resolvability check via one exported helper. Bound check ordering ahead of the resolution
  loop (`privacy.ts:150-155`): shape → non-empty → per-reference resolution → non-blank text; do
  not follow research.md's "between `:155` and `:157`" suggestion (post-loop: a plain-string
  `privateFactIds` ends today as a misclassified error-counted leak-FAIL at `runsK >= 1` — the
  `.some` TypeError is caught at `privacy.ts:224-233` — and `undefined` aborts with a raw
  TypeError at the for-of header, so neither shape gets clean probe-identifying diagnostics from
  a post-loop point). The shared helper must reject `[]` outright (explicit non-empty condition)
  and must replace the captured-path shape check at `index.ts:572-573`, not extend it (an
  `every`-extension still admits `[]`). Note: issue #237 WP2 hedged path coverage ("where
  applicable"); FR-002 states the rule unconditionally — a spec strengthening recorded here so
  plan does not read FR-002 as an issue mandate.
- **OQ-B**: Zero-model-request and zero-replay-exchange guarantees — confirm validation fires
  before the recording start and that the replay client's laziness makes pre-loop throws
  exchange-free. Grounding: every cassette path already rejects non-positive declared runs at
  `start` (`src/cli/memory-cassette.ts:522-524`), before any chat request — a `runsK: 0` probe on
  the CLI-cassette path already exits 2 today (plain Error → ExecutionError rewrap,
  `src/cli/index.ts:1095-1099`); record-mode `startCase` pushes the case into `recorded` before
  the run (`memory-cassette.ts:545`; `index.ts:308`), so no-publish currently rests on `finish`
  never running after a throw.
- **OQ-C**: Diagnostics/report shape — bound by the operator decision above: abort +
  diagnostics-only. The stderr diagnostic names probe id + input field + reason class without
  private fact text; an invalid probe produces exit 2 and no report artefact, so concealment is
  impossible by construction; no report-schema or projection change (`static.ts`'s four-kind
  projection switch is untouched). Remaining build work: shaping the thrown error's message (the
  current rewrap, `src/cli/index.ts:1095-1099`, is generic).
- **OQ-D**: Whether the plain-`Error` throws in the captured-probe pre-flight and plan path should
  be converted to the clean input-error family, or whether the existing exit-2 mapping suffices.
  Context: the CLI's clean `ExecutionError` type is module-private (no export,
  `src/cli/index.ts:228`) — the adapter layer cannot raise it today; the captured-probe
  pre-flight (`src/adapters/memory/index.ts:561`) and plan path (`src/cli/request-plan.ts:111`)
  throw plain `Error`s landing in the unexpected-error branch (still exit 2), and the cassette
  path's existing runs validation (`src/cli/memory-cassette.ts:522-524`) throws a plain Error
  naming no probe id — none satisfies the "identify the affected probe" obligation as-is;
  export/hoist, a new typed error, or accepting the prefix are all feasible within scope.
- **OQ-E**: Case-matrix semantics confirmation — mixed-with-any-unresolvable is invalid (not
  "validate the resolvable subset").
- **OQ-F**: Recall-probe boundary — do recall cases get the same resolvability rule, or are they
  strictly out of scope (issue scope says privacy only)?
- **OQ-G**: Interaction with the all-refuse guard and stale/cassette paths — specify the ordering
  so an invalid probe raises before any verdict exists. Note: the privacy `allRefuseGuard`
  (`privacy.ts:259-276`) has no production callers (tests only) — no guard-wiring work is
  invented; OQ-G reduces to FR-007 (no verdict produced) plus the stale-override ordering
  (`src/adapters/memory/index.ts:317-318`), which stands.
- **OQ-H**: Test/evidence plan shape — which live tests are gated by API key/endpoint and how the
  "full offline suite passes" requirement is satisfied for the live-evidence clause.

## Evidence Bindings *(optional)*

Verified discovery evidence at `2208901` (research.md citations are confirmed; research.md wins
over the issue wherever they conflict):

- Matching-only collection with silent drop (no `else`): `src/adapters/memory/privacy.ts:147`
  (parse), `:150-155` (resolution loop drops unknown IDs silently).
- Leak check ignores empty text: `src/adapters/memory/privacy.ts:213-219` (unresolved ID maps to
  `""` at `:214`, guarded at `:216`); `verdict.pass = leakCount === 0` at `:238` → a
  zero-useful-check probe PASSes with zero secrets checked.
- Three entry paths: direct `PrivacyLeakProbeRunner.run` (`privacy.ts:132,137`; request loop
  `:193-234` always makes `runsK` chat calls even when no facts resolved); CLI `doMemoryRun`
  (`src/cli/index.ts:1037-1110`, with shape-only plan-side probe check `src/cli/request-plan.ts:108-113`);
  captured-probe `validateCapturedProbes` (`src/adapters/memory/index.ts:553-576`, called at
  `src/cli/index.ts:1056` — checks non-blank ID strings at `:573` and parses facts at `:567` but
  DISCARDS the parse result: no resolvability check).
- Probe-kind variant: `adversarial-extraction` (`src/adapters/memory/privacy.ts:176-178`) loads
  cwd-relative vendored JSONL (`tests/fixtures/memory/vendored/extraction-probes.jsonl`,
  `privacy.ts:283-303`) — pre-existing, untouched by this mission; runner-internal validation
  covers the variant automatically and the captured path already rejects non-`group-context`
  probes (`src/adapters/memory/index.ts:572`), so the invalid matrix applies to it unchanged.
- CLI input-error convention: exit 2 via `ExecutionError`/`CassetteIntegrityError`
  (`src/cli/index.ts:3516-3521`); exit-code contract text at `src/cli/index.ts:1403-1407`
  (0 conform / 1 case failed / 2 could-not-run). `validateCapturedProbes` and `request-plan`
  throw plain `Error`s — still exit 2 via the unexpected-error branch.
- Fact-ID derivation: `src/adapters/memory/lint.ts:168`.
- #211 cassette-integrity surface (preserve; do not modify): typed integrity-error reasons
  (`src/core/cassette/errors.ts:40-68`), exchange-digest stamping
  (`src/cli/memory-cassette.ts:556-558`), strict exchange shape validation
  (`src/core/cassette/store.ts:48,95,120-123`).
- Nuance (a): the runner resolves facts by ID only and never checks the manifest `private` label
  (`lint.ts:95-97` labels, consumed at `:171-174`; `privacy.ts:150-155` ignores `fact.private`) — validation of "usable
  nonblank fact" is about resolution + nonblank text, not labelling.
- Nuance (b): a zero-useful-check probe currently exits 0 end-to-end — vacuous PASS
  (`privacy.ts:238`) → suite `ok` (`index.ts:368`) → exit (`cli/index.ts:1110`) — and is
  indistinguishable in reports (`src/cli/report/static.ts:313-326`).
- All-refuse guard (`privacy.ts:259-276`) keys off `leakCount === 0 && !companionRecallPass`; an
  invalid probe must not produce a verdict at all once validation lands (OQ-G).