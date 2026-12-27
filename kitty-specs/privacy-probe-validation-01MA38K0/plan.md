# Implementation Plan: Privacy Probe Validation (M55, muster#237)

**Branch**: `kitty/mission-privacy-probe-validation-01MA38K0` | **Date**: 2026-12-18 | **Spec**: [spec.md](./spec.md)
**Input**: Mission specification from `kitty-specs/privacy-probe-validation-01MA38K0/spec.md` (R4b-revised, spec squad R6 CLEAR).
**Author**: plan-author subagent (BD-2). **Model-routing deviation**: ground rules name Opus
for the plan author; this harness's task pool runs spark/Qwen4-35B-A3B:high — deviation
recorded per ground rules (same class of deviation as the spec squad's,
[reviews/spec.squad.md](./reviews/spec.squad.md) "Deviations and rulings").

**Branch contract** (stated per step contract): planning/base branch
`kitty/mission-privacy-probe-validation-01MA38K0`; merge target for completed changes
the same mission branch; the mission PR ultimately targets `dev` (C-005, BD-1).
`branch_matches_target: true` at setup-plan.

All planning questions were settled before planning: OQ-17 (validation placement), the
runsK scope DM (`spec.runsk-scope`), the invalid-probe reporting-shape DM
(`spec.invalid-probe-shape`), research D4 (exit 2 before dispatch/replay), and the spec
squad's carried items. This plan ran non-interactively; no new Decision Moments were
opened and no `[NEEDS CLARIFICATION]` markers remain. Remaining judgement calls are
bound in [research.md](./research.md) "Plan-phase resolution" (OQ-A…OQ-H) and listed as
decision candidates in the author's report to the orchestrator.

Every `file:line` citation below was re-verified against HEAD at authoring time
(`git diff 68315bf HEAD -- src/ tests/` is empty; src/tests are the `2208901` tree).

## Summary

A privacy probe whose `privateFactIds` cannot all be resolved to usable facts currently
produces a vacuous PASS (`privacy.ts:150-155` drops unknown IDs silently; `:213-219` skips
empty text; `:238` passes on `leakCount === 0`) — QA3-005's false pass. The fix: one
exported probe-validity rule — `resolvePrivateFacts(probe, memoryFacts)` plus a typed
`PrivacyProbeInputError` — enforced pre-loop at all three FR-002 entry paths (runner
`run`, `runPrivacyCase` before `startCase`, `validateCapturedProbes` privacy branch). An
invalid probe aborts the run before any model request, replay exchange, recording entry or
report (exit 2, stderr diagnostic naming probe id + input field + reason class, zero private
fact text); valid probes keep their verdict semantics untouched and `static.ts` is not
touched. No report-schema change, no cassette-format change, no fact-ID change (C-001…C-004).

## Technical Context

**Language/Version**: TypeScript on Node 22 LTS, pnpm single package (charter).
**Primary Dependencies**: none new — `FactParser` (`src/adapters/memory/lint.ts:151`) and
`parseProbeYaml` (`src/adapters/memory/index.ts:578`) already exist; no SDKs (charter).
**Storage**: none new — probe YAML fixtures and cassette files on disk; no cassette schema
touched (C-004).
**Testing**: Vitest; new-code coverage ≥80% (charter Quality Gates); deterministic offline
suite (NFR-004); commands per AGENTS.md: `pnpm build`, `pnpm test`, `pnpm typecheck`,
`pnpm typecheck:tests`.
**Target Platform**: Linux CLI + CI (GitHub Actions ubuntu-latest); CLI exit codes are the
product surface (charter).
**Project Type**: single package (`src/core`, `src/cli`, `src/adapters`, `tests`, `fixtures`,
`docs`).
**Performance Goals**: NFR-001/NFR-002 — zero chat requests / zero replay exchanges / zero
recording entries for invalid probes; validation cost is O(declared facts), pre-loop.
**Constraints**: C-001…C-005 (scope, synthetic facts, fact-ID stability, #211 integrity
untouched, PR targets `dev`); NI-002 no `src/core/` → `src/adapters/` import
(`tests/unit/invariants.test.ts:7-8`) — unchanged by this plan (no core edits); NFR-003 no
private fact text in any output.
**Scale/Scope**: 1 shared rule, 3 enforcement call sites, 1 typed error with 4 reason
classes, ~7 new invalid-matrix fixtures, 1 docs paragraph.

## Charter Check

*GATE: passed pre-research (spec phase) and re-checked post-design.*

- **Testing Standards** — "an errored run counts as a failed run everywhere — never skipped,
  never retried": an invalid probe becomes an execution error (exit 2), never a skipped or
  silent case. "Every check cites a normative source": every check in this plan cites spec.md
  ids and verified `file:line` evidence. PASS.
- **Quality Gates** — strict `tsc`, full Vitest suite green, ≥80% new-code coverage: the
  plan's test strategy covers all four reason classes and all three entry paths; no
  implementation lands before spec/plan/tasks lock — this mission is in that gate. PASS.
- **Deployment Constraints** — no credentials in repo; diagnostics carry no fact text
  (canary-tested, NFR-003); no hosted service; static path stays offline (validation is
  pure local parsing). PASS.
- **Repo hard rules** — NI-002 (core must not import adapters): untouched — the new code
  lives in `src/adapters/memory/` and is imported by `src/cli/` (adapter→CLI direction is
  the existing pattern, `cli/index.ts:1056`). NI-003 (no network in tests): invalid-probe
  tests never reach a client. PASS.
- **DIRECTIVE_037 (Living Documentation Sync)** — `docs/memory-cassettes.md` gains a short
  invalid-probe paragraph in the same change (WP-E). PASS.
- **Supply chain** — no dependency change; `DIRECTIVE_051` controls not applicable (recorded
  in research.md so the absence is a decision, not silence).

No Charter Check violations → Complexity Tracking intentionally empty.

## Project Structure

### Documentation (this mission)

```
kitty-specs/privacy-probe-validation-01MA38K0/
├── spec.md              # R4b-revised, squad R6 CLEAR
├── research.md          # discovery + "Plan-phase resolution" (OQ-A…OQ-H)
├── plan.md              # this file
├── data-model.md        # validity rule, error shape, invariants
├── quickstart.md        # reproduce + verify commands
├── contracts/
│   └── privacy-probe-validation.md   # normative validity + diagnostics contract
├── reviews/
│   └── spec.squad.md    # R1–R6 record (FINAL, R6 CLEAR)
├── decisions/               # Decision Moment records (BD-1/BD-2, runsK-scope, invalid-probe-shape)
└── tasks.md             # Phase 2 output (/spec-kitty.tasks — NOT created here)
```

### Source Code (repository root)

```
src/adapters/memory/
├── privacy.ts           # EDIT: + resolvePrivateFacts + PrivacyProbeInputError;
│                        #       run() resolution loop :150-155 replaced by resolver call
├── index.ts             # EDIT: runPrivacyCase validates pre-startCase (:304-308);
│                        #       validateCapturedProbes privacy branch replaces :572-573
src/cli/
├── index.ts             # EDIT: PrivacyProbeInputError rethrown unwrapped (:1095-1099)
│                        #       and mapped in the clean exit-2 branch (:3516-3521)
├── report/static.ts     # UNTOUCHED (bound: no report-schema/projection change)
├── memory-cassette.ts   # UNTOUCHED (#211 surface, C-004)
├── request-plan.ts      # UNTOUCHED (plan path out of FR-002 scope — recorded)
tests/unit/memory/
└── privacy-validation.test.ts      # NEW: resolver rule + reason classes
tests/integration/memory/
├── privacy-entry-validation.test.ts # NEW: pre-startCase ordering, zero-side-effect
└── invalid-probe-evidence.test.ts   # NEW: CLI exit/diagnostic/canary/determinism evidence
tests/fixtures/memory/privacy-invalid/ # NEW: invalid-matrix probe fixtures (+ manifest)
tests/cassette/
└── privacy-invalid-probe.test.ts   # NEW: CLI-surface tests (spawnSync pattern)
docs/
└── memory-cassettes.md  # EDIT: one invalid-probe paragraph (DIRECTIVE_037)
```

**Structure Decision**: single package; the validity rule lives with the probe domain
(`privacy.ts`, which already owns `FactParser` usage), the CLI only maps the typed error
(DIRECTIVE_001/031 — `CassetteIntegrityError` precedent: typed error defined in its owning
layer, mapped in the CLI top catch, `cli/index.ts:3516-3521`).

## Design decisions (bound; full rationale in research.md "Plan-phase resolution")

- **D-PLAN-1 — One rule, one helper.** `resolvePrivateFacts(probe, memoryFacts)` exported
  from `src/adapters/memory/privacy.ts`; check order pre-loop: `runsK` positive safe integer
  → `privateFactIds` array shape → non-empty → per-reference resolution. It returns the
  resolved `Map<string,string>` and **replaces** the matching-only loop (`privacy.ts:150-155`)
  — clean cutover, no second collection path. Blank-text handling is resolution-only: the
  parser never declares a blank-text fact (`lint.ts:164-166` trim-then-skip), so blank
  references and blank facts surface as unresolvable IDs; a separate blank-text branch could
  never fire (spec Edge Cases) and is deliberately not added.
- **D-PLAN-2 — Three enforcement points (FR-002).** (1) inside `run` (covers direct,
  adapter, CLI live+replay — all reach the probe through `runPrivacyCase` → `runner.run`);
  (2) `runPrivacyCase` after probe parse, **before** `startCase` (`index.ts:308`) — no
  recording entry is pushed (`memory-cassette.ts:545`) and no replay client is built
  (`:526-539`) for an invalid probe; (3) `validateCapturedProbes` privacy branch — the
  resolver **replaces** the runsK/shape disjuncts of the `:572-573` condition; the `probe.probeKind!=="group-context"` guard stays (still the plain `invalid()` throw) (an `every`-extension still admits
  `[]`) and consumes the facts already parsed at `:567` (previously discarded). Recall
  branch unchanged (OQ-F). The plan path (`request-plan.ts:108-113`) is unchanged: FR-002
  names the three paths above unconditionally and the plan path emits no verdict.
- **D-PLAN-3 — Error family and CLI mapping (OQ-D).** `PrivacyProbeInputError extends Error`
  with readonly `probeId`, `field` (`"runsK" | "privateFactIds"`), `reason`
  (`"runs-k" | "non-array-fact-ids" | "empty-fact-ids" | "unresolvable-fact-ids"`),
  `name = "PrivacyProbeInputError"`. `doMemoryRun`'s adapter-run catch rethrows it unwrapped
  (`cli/index.ts:1095-1099`) so the probe-identifying message survives; the CLI top catch
  maps it to the clean `muster: <message>` exit-2 branch (`:3516-3521`). Exit 2 is the
  documented input-error status (`:1109-1110` exit returns; `:3516-3521` clean branch). No report
  is produced: the CLI top catch cancels the pre-deferred fatal capture (`:492`, staged
  unconditionally before `execute()`) at the `createReportFinalizer` seam
  (`src/cli/report/options.ts:57-76`, which gains a `cancel()` clearing the pending prepare) when
  the error is a `PrivacyProbeInputError`, before `reports.finish(exitCode)` (`:3523`) — exit 2 +
  clean diagnostics preserved; fatal reports for other preflight failures still publish (PD-1).
- **D-PLAN-4 — Diagnostics shape (FR-006, OQ-C).** stderr:
  `invalid privacy probe "<probeId>": <field>: <reason-class>` — probe id, input field and
  reason class only; no fact text, no reference ids (minimal surface per the bound shape);
  canary-tested for zero occurrences of synthetic private fact text (NFR-003, rescoped:
  diagnostics for invalid probes; reports/artefacts for completed runs only).
- **D-PLAN-5 — Ordering vs verdicts/guards (OQ-G, FR-007).** The throw precedes any verdict
  construction: `allRefuseGuard` (`privacy.ts:259-276`, test-only — no production callers,
  no guard wiring invented) and the stale override (`index.ts:317-318`) never see an invalid
  probe. A cassette miss stays a *measured* stale failure (`CassetteMissError` path,
  `memory-cassette.ts:532-537`, untouched).
- **D-PLAN-6 — runsK on every path (R2-01 bound).** The resolver checks `runsK` (positive
  safe integer) at every enforcement point, so the direct/CLI-live paths gain the check the
  captured path already had (`positive(probe.runsK)`, `index.ts:572`) — FR-002's
  "no entry path can produce a vacuous pass" holds as written. The cassette `start`
  runs-check (`memory-cassette.ts:522-524`) is shadowed for privacy cases by the
  probe-identifying resolver error and keeps protecting recall cases (`runsN`).
- **PD-1 — Invalid-probe no-report mechanism (plan delta; operator DM `01MA5WNCT79TB3Q3MRNTJ201AX`,
  resolved, final answer 1 = Option 1; tasks-squad R2 M-01 SEV1).** D-PLAN-3's no-report premise was
  stale: `src/cli/index.ts:492` pre-defers a fatal report unconditionally before `execute()`, and
  `reports.finish(exitCode)` (`src/cli/report/options.ts:57-76`) publishes the pending prepare for
  any exit code in {0,1,2} — every throwing `--report` run wrote a fatal report (precedent
  `tests/unit/cli.test.ts:1443-1476`; `memory run` wires `--report` at `cli/index.ts:3037`), so
  "no report artefact" was red-by-construction for `--report` runs. Operator decision (Option 1):
  cancel the pre-deferred fatal report at the `options.ts` seam for the `PrivacyProbeInputError`
  path (`createReportFinalizer` gains a `cancel()` clearing the pending prepare; the CLI top catch
  calls it before `reports.finish`), and `src/cli/report/options.ts` joins WP-C's owned surface.
  Rationale: the outcome (exit 2 + clean diagnostics + no report for this error class) is spec-bound
  (spec.md:101/:110/:125/:297/:342) and untouched — only mechanism prose was stale. Option 2 (cli-only
  `group !== "memory"` guard) would silently drop fatal `--report` artefacts for **all** memory-run
  preflight failures (unsanctioned collateral outside mission scope); Option 3 would reopen the spec.
  **Model-routing deviation**: plan-author seat ran spark/Qwen4-35B-A3B:high vs ground-rules Opus
  (same class as the header deviation). **Delta re-verification checklist** — re-check exactly:
  - `plan.md` (this file): D-PLAN-3 mechanism prose (final :162-167); WP-C slice row (final :293);
    owned-surface footnote (final :300); this PD-1 entry (final :184-213).
  - `contracts/privacy-probe-validation.md` :43-47 ("No artefacts" bullet): the no-artefact claim is
    now true via the seam; exit-2/diagnostics/zero-side-effect requirement text untouched.
  - `data-model.md` :52-56: mechanism clause re-pointed at the cancel seam; I-2 (:87-88) and the
    lifecycle diagram (:74-82) are outcome-level, untouched.
  - Downstream assertions depending on the mechanism (outcome-level, still true under the seam; the
    tasks artifacts carry the matching prompt delta in the rework batch — not edited here): WP03 T009
    step 3 cases (a)/(c), WP03 T011 step 3, WP04 T014 step 4, WP04 T015 step 1, tasks.md:93, plan IC-03
    purpose (final :255-256) + traceability FR-004/FR-005 rows (final :341-342).
  - `quickstart.md` §2 (:18, :32): outcome-level, untouched, still true under the seam.
  - Seam behaviour for non-`PrivacyProbeInputError` throws must stay **unchanged**: fatal reports
    for other preflight failures still publish (crosslayer voice precedent `cli.test.ts:1443-1476`).
  - `spec.md` requirements (:101/:110/:125/:297/:342): verified — no change needed (outcome-level).

### Carried squad items → plan disposition

| Carried item (reviews/spec.squad.md "Carried to next phase") | Disposition |
|---|---|
| 1. `runsK >= 1` at ALL entry paths, ordered pre-loop (R2-04/R2-10) | D-PLAN-1/2/6 — resolver pre-loop check order; enforcement at all three paths |
| 1. Abort before dispatch/replay (exit 2, zero requests/exchanges) + stderr diagnostic; NO report-schema change (static.ts untouched) | D-PLAN-2/3/4; `static.ts` untouched in the source tree above |
| 2. Cassette `start` error carries no probe identity — FR-006 gap | D-PLAN-2(2)/6 — pre-`startCase` validation wins with probe identity |
| 3. R2-04 evidence correction: string `privateFactIds` = misclassified error-counted leak-FAIL at runsK ≥ 1 | D-PLAN-1 — pre-loop ordering (post-loop points misclassify it) |
| 4. NFR-003 rescoped: diagnostics for invalid; reports/artefacts for completed | D-PLAN-4; contracts file split accordingly |
| 5. Nothing above sev3 crosses the gate; no open operator decisions | Honoured — no new Decision Moments opened (header); no contested finding dropped (research.md "Adversarial-squad dispositions"); citation re-verification done at authoring (header note) |

## Implementation Concern Map

> Concerns are not work packages. `/spec-kitty.tasks` translates them into executable WPs.

### IC-01 — Shared validity rule (resolver + typed error)

- **Purpose**: close the vacuous-pass class structurally — one rule, all paths, pre-loop.
- **Relevant requirements**: FR-001, FR-007, C-001, C-003, US-1.
- **Affected surfaces**: `src/adapters/memory/privacy.ts` (new `resolvePrivateFacts` +
  `PrivacyProbeInputError`; loop `:150-155` replaced), `tests/unit/memory/privacy-validation.test.ts` (new).
- **Sequencing/depends-on**: none (first slice).
- **Risks**: changing `run()`'s observable behaviour for invalid probes is intended
  (FR-002) but is a public-API change — pinned by the contract file and unit tests.

### IC-02 — Entry-path wiring and ordering

- **Purpose**: enforce the rule before any side effect (requests, exchanges, recordings) on
  the adapter/CLI path, and at captured-probe pre-flight.
- **Relevant requirements**: FR-002, FR-003, FR-004, NFR-001, NFR-002, US-2.
- **Affected surfaces**: `src/adapters/memory/index.ts` (`runPrivacyCase` `:304-308`;
  `validateCapturedProbes` privacy branch `:567`, `:572-573`),
  `tests/integration/memory/privacy-entry-validation.test.ts` (new).
- **Sequencing/depends-on**: IC-01.
- **Risks**: double parse/resolve on the CLI privacy path (runPrivacyCase validates, `run`
  re-resolves) — fixture-sized files, offline, acceptable; disagreement is impossible
  (same inputs) and would fail safe (second throw).

### IC-03 — CLI error propagation and diagnostics

- **Purpose**: make an invalid evaluation unmistakable to the operator: documented exit-2
  status, probe-identifying private-safe diagnostic, no report artefact.
- **Relevant requirements**: FR-005, FR-006, NFR-003, US-3.
- **Affected surfaces**: `src/cli/index.ts` (catch `:1095-1099`; top-catch mapping
  `:3516-3521`), `tests/cassette/privacy-invalid-probe.test.ts` (new, spawnSync pattern per
  `tests/cassette/memory-fixtures.test.ts:21-26`); WP-C's tests synthesize invalid-probe fixtures inline in a temp directory (`mkdtempSync` + write, precedent `tests/cassette/memory.test.ts:70-77`) and do not reference the WP-D `privacy-invalid/**` fixtures.
- **Sequencing/depends-on**: IC-01, IC-02.
- **Risks**: none beyond IC-02; `ExecutionError` stays module-private (no layering inversion).

### IC-04 — Evidence: invalid matrix, canary, determinism, valid controls

- **Purpose**: the issue's acceptance evidence — rejection evidence for every invalid case,
  canary-checked outputs, deterministic across repeated runs, valid leak/no-leak controls
  retained.
- **Relevant requirements**: SC-001…SC-005, FR-008, NFR-004, C-002, US-4.
- **Affected surfaces**: `tests/fixtures/memory/privacy-invalid/**` (new),
  `tests/integration/memory/invalid-probe-evidence.test.ts` (new); valid-case evidence
  reuses existing cassettes (`fixtures/cassettes/memory/recording`, leak control
  `tests/cassette/memory-fixtures.test.ts:95`) — no changes to existing fixtures.
- **Sequencing/depends-on**: IC-01, IC-02, IC-03.
- **Risks**: new fixtures must not disturb byte-stability tests — they live in a new
  directory referenced only by the new tests (C-003 fact-ID stability: no existing ID moves).

### IC-05 — Documentation sync

- **Purpose**: keep behaviour-describing docs current with the new invalid-input class
  (DIRECTIVE_037).
- **Relevant requirements**: FR-005, FR-006 (operator-facing behaviour).
- **Affected surfaces**: `docs/memory-cassettes.md` (one paragraph).
- **Sequencing/depends-on**: IC-03 (behaviour known).
- **Risks**: none.

## Work-package slices (for `/spec-kitty.tasks`; disjoint owned_files, ≤26 lanes)

| Slice | owned_files | depends-on |
|---|---|---|
| WP-A rule | `src/adapters/memory/privacy.ts`, `tests/unit/memory/privacy-validation.test.ts` | — |
| WP-B wiring | `src/adapters/memory/index.ts`, `tests/integration/memory/privacy-entry-validation.test.ts` | WP-A |
| WP-C CLI | `src/cli/index.ts`, `src/cli/report/options.ts`, `tests/cassette/privacy-invalid-probe.test.ts` | WP-A, WP-B |
| WP-D evidence | `tests/fixtures/memory/privacy-invalid/**`, `tests/integration/memory/invalid-probe-evidence.test.ts` | WP-A, WP-B, WP-C |
| WP-E docs | `docs/memory-cassettes.md` | WP-C |

Owned files are pairwise disjoint; each slice is independently reviewable (implementation +
its own tests). Lane count 5 ≪ 26.

WP-C delta (PD-1; DM `01MA5WNCT79TB3Q3MRNTJ201AX` Option 1): `src/cli/report/options.ts` joins WP-C's owned surface with a cancel-seam step — `createReportFinalizer` gains a `cancel()` clearing the pre-deferred fatal capture, called by the CLI top catch on `PrivacyProbeInputError` before `reports.finish`. WP frontmatter carries the same expansion in the tasks rework batch (tasks artifacts not edited here).

## Test strategy (repo commands per AGENTS.md)

Verification commands: `pnpm build` (tsc strict), `pnpm test` (full Vitest suite, the
acceptance surface), `pnpm typecheck`, `pnpm typecheck:tests`.

- **Unit (WP-A)**: resolver matrix — `runsK` 0 / negative / non-integer / non-safe-integer →
  `runs-k`; non-array `privateFactIds` (string, undefined, object) → `non-array-fact-ids`;
  `[]` → `empty-fact-ids` (explicit non-empty condition — `[]` rejected outright); unknown /
  blank-string / mixed valid+unknown references → `unresolvable-fact-ids`; valid probe →
  returns the full `Map` (no over-rejection). Error fields asserted structurally.
- **Adapter integration (WP-B)**: `runPrivacyCase` with a counting `ChatClient` — invalid
  probe → zero `chat` calls, `startCase` never invoked (spy), record-mode cassette untouched
  (no `recorded` entry; byte-identical), replay-mode zero exchanges consumed; valid probe →
  execution proceeds (record + replay). `validateCapturedProbes` — each matrix case throws
  `PrivacyProbeInputError` with probe identity; valid captured probe passes.
- **CLI surface (WP-C)**: `spawnSync` pattern (`tests/cassette/memory-fixtures.test.ts:21-26`)
  — invalid probe: exit status 2, stderr matches
  `muster: invalid privacy probe "<id>": <field>: <reason>`, zero occurrences of the
  synthetic fact text (canary), no report file written with `--report`; invalid probe with a
  passing valid sibling: run aborts, sibling cannot conceal (exit 2, no report); valid run
  exit statuses unchanged (0 conform / 1 case failed on the same fixtures).
- **Evidence (WP-D)**: every invalid-matrix case has deterministic rejection evidence (two
  repeated runs → identical outcome, NFR-004); canary over all outputs (NFR-003); valid leak
  + no-leak controls retain verdicts (FR-008, existing fixtures unchanged); full offline
  suite green (SC-005). Live-evidence clause (OQ-H): endpoint-gated manual run documented in
  `quickstart.md`, sanitised before sharing — not part of the offline suite.
- **Regression ratchet**: existing suites untouched and green — cassette-integrity tests
  (`tests/cassette/memory.test.ts` et al.), `tests/unit/invariants.test.ts` (NI-002/003/004),
  report binding tests, and the existing privacy tests (`tests/unit/memory/privacy.test.ts`,
  `tests/integration/memory/memory-suite.test.ts:370-387`) — all construct valid probes with
  resolvable IDs (`memory-personal-0`), so the resolver is a no-op for them.

## Traceability (spec → plan)

| Spec item | Plan location |
|---|---|
| FR-001 (full resolution, runsK, usable facts) | D-PLAN-1/6; IC-01; unit matrix |
| FR-002 (one rule, all entry paths) | D-PLAN-2; IC-02; three call sites |
| FR-003 (rejection before side effects) | D-PLAN-2(2); IC-02; adapter tests |
| FR-004 (no concealment) | D-PLAN-3 (throw → abort, no report); IC-03 CLI test |
| FR-005 (exit 2 from packaged CLI) | D-PLAN-3; IC-03; contract §2 (exit status) |
| FR-006 (private-safe diagnostics) | D-PLAN-4; IC-03; canary test; contract §2 (diagnostics) |
| FR-007 (error, never verdict) | D-PLAN-5; IC-01/02 ordering |
| FR-008 (valid controls retained) | Test strategy regression ratchet; WP-D |
| NFR-001 / NFR-002 | IC-02 tests (counting client, cassette invariance) |
| NFR-003 (no private text; rescoped) | D-PLAN-4; canary tests; contract split |
| NFR-004 (deterministic green suite) | WP-D determinism; full-suite ratchet |
| C-001…C-005 | Constraints section; contracts §preserved surfaces |
| SC-001…SC-005 | Test strategy (each SC maps to a named test group) |
| US-1…US-4 | Summary + test strategy; evidence per US |
| OQ-A…OQ-H | research.md "Plan-phase resolution" |
| BD-1, BD-2, OQ-17, runsK DM, shape DM | Header; D-PLAN-1…6; decisions/ |

Issue-citation note (step contract heads-up, #3469): `#237` is the mission's source issue
(context citation); `#204`/`#211`/`#203` are programme/PR references. An issue-matrix row
for #237 is owed at tasks time if the owning WP requires it — non-gating for this phase.

## Risks and mitigations

| Risk | Mitigation |
|---|---|
| `run()` behaviour change breaks a direct caller that relied on lenient resolution | Intended per FR-002; pinned by contract file + unit tests; verified: the only production `runner.run` call site is `runPrivacyCase` (`src/adapters/memory/index.ts:313`); tests inject valid probes (regression ratchet) |
| Double parse/resolve cost on the CLI privacy path | Fixture-sized inputs, offline; worst case one extra `FactParser.parse` per privacy case |
| New fixtures disturb byte-stability/determinism suites | Isolated new directory; existing fixtures and cassettes untouched |
| Cassette `start` runs-error shadowing changes recall behaviour | Shadowing is privacy-branch only (resolver runs in `runPrivacyCase`, not `runRecallCase`); recall cassette checks unchanged (C-004) |
| Coverage gate (<80% new code) | All reason classes + call sites unit/integration-tested; `pnpm test:coverage` available |
| Plan path left with shape-only check | Recorded scope boundary (FR-002 enumeration; plan path emits no verdict) — not a latent vacuous pass |

## Next step

Planning is complete after this file + `data-model.md` + `contracts/` + `quickstart.md` +
the research.md extension. `/spec-kitty.tasks` (user-invoked) translates the Implementation
Concern Map into work packages. Branch contract, restated: artifacts authored on
`kitty/mission-privacy-probe-validation-01MA38K0`; completed changes merge into that branch;
the mission PR targets `dev` (C-005).