# Discovery — privacy-probe-validation-01MA38K0 (M55, muster#237)

Date: 2026-12-18. Verified against the clone checkout at `d99e93b` (= `2208901` +
scaffold commit `Add scaffold for mission privacy-probe-validation-01MA38K0`; the
scaffold diff touches only `kitty-specs/privacy-probe-validation-01MA38K0/`, so every
`src/` line number below is identical at `2208901`). Branch
`kitty/mission-privacy-probe-validation-01MA38K0`; repo root is the local
`muster-privacy-probe` clone (path omitted per key-confinement rule).

## Mission source (issue #237, verbatim summary)

> [M55] privacy-probe-validation — prevent a passing privacy verdict when private facts
> cannot be resolved. QA3-005: a passing privacy probe with unresolved privateFactIds.
> The privacy runner collects only matching facts; the leak check ignores empty text, so
> a response can pass without checking any intended secret. Use synthetic private facts
> only. In a working probe, replace a valid ID with an unknown ID; compare wholly-unresolved
> vs empty vs mixed valid/unknown lists. The operator must be able to tell an invalid
> evaluation from a completed no-leak result.
>
> Work packages: 1) Reproduce the false pass (pin invalid cases with a counting client and
> fixed response; positive leak control; valid non-leak). 2) Validate the complete probe
> (require ≥1 requested fact and a usable nonblank fact for every reference; validate
> before dispatch or replay; share the rule across direct, CLI and captured-probe paths).
> 3) Propagate a safe error (identify affected probe and input field without printing
> private content; check suite aggregation, reporting, recording, replay).
>
> Acceptance: empty, blank, unknown, mixed valid/unknown and unusable fact references cannot
> produce PASS, SKIP or a successful no-leak measurement. An invalid probe makes zero model
> requests, consumes no replay exchange and publishes no misleading recording; a valid
> sibling cannot conceal the error. The packaged CLI returns the documented nonzero
> input-error status; diagnostics and reports identify the invalid probe without exposing
> private fact text. Valid synthetic leak and no-leak controls retain expected verdicts;
> sanitised live and offline replay evidence for valid cases, deterministic rejection
> evidence for invalid ones. Full offline suite passes.
>
> OQ-17: where should validation live? Prefer shared fact-resolution step after parsing,
> before constructing private prompts; preserve invalid-input vs measured-leak distinction.
> Scope: privacy probe input validity and reporting only.
>
> Programme: #204 wave 1 — resolve on dev before merging PR #203. Independent of M53;
> preserve fact IDs and cassette integrity checks (#211).

## Decisions (with rationale)

- **D1 — Scope: privacy probe input validity and reporting only.** No expansion of leak
  matching semantics, transport policy or cassette format. Rationale: issue scope line;
  the defect is that an unresolvable `privateFactIds` list yields a vacuous PASS, not that
  substring matching is wrong.
- **D2 — Preserve fact IDs and the #211 cassette-integrity checks.** Fact-ID derivation
  (`src/adapters/memory/lint.ts:168`, `${slugify(source)}-${slugify(section)}-${ordinal}`)
  and the cassette integrity stack (typed `CassetteIntegrityError` reasons
  `corrupt|version|digest|shape|io` in `src/core/cassette/errors.ts:40-68`, exchange-digest
  stamping in `src/cli/memory-cassette.ts:556-558`, strict shape checks in
  `src/core/cassette/store.ts:48,95,120-123`) stay untouched; validation is additive.
  Rationale: programme constraint (#204: "preserve fact IDs and cassette integrity checks
  (#211)"); #211 shipped via PR #225 (mission cassette-integrity-01M9XE8E).
- **D3 — OQ-17 preferred direction (issue's stated preference, recorded not relitigated):
  a shared fact-resolution step after parsing and before constructing private prompts**,
  i.e. at the `src/adapters/memory/privacy.ts:141-161` region (facts parsed L147, resolved
  L150-155, prompt block built L157-161), shared across all three entry paths, and it must
  preserve the invalid-input vs measured-leak distinction: an invalid probe is an execution
  error (CLI exit 2 family), never a `PrivacyLeakVerdict` pass/fail. Rationale: single rule
  for direct, CLI and captured-probe paths (issue WP2); verdict semantics stay intact for
  valid probes.
- **D4 — Invalid-input status is the documented exit code 2**, the codebase's existing
  input/operational-error status (`ExecutionError` → exit 2, `src/cli/index.ts:3516-3521`;
  memory manifest read/parse → `ExecutionError`, `src/cli/index.ts:1049-1053`; cassette
  errors → exit 2, `src/core/cassette/errors.ts:47-49`). Validation must fire before
  dispatch/replay so an invalid probe makes zero model requests, consumes no replay
  exchange and records nothing. Rationale: acceptance criteria; `MemoryCassette.start`
  (`src/cli/memory-cassette.ts:522-546`) pushes the case into `recorded` at start time and
  `finish` (`src/cli/memory-cassette.ts:549-571`) publishes only on success, so throwing
  before `startCase` (`src/adapters/memory/index.ts:308`) is the clean guarantee point.
- **BD-1 — execution.structure** (recorded as Decision Moment
  `01MA38N5JKXMHD1WG9NWC02J9K`): three parallel missions, one clone each off origin/dev,
  PRs target dev. Operator cap: at most 4 subagents running at once across all three
  missions (orchestrator manages scheduling).
- **BD-2 — execution.authoring** (recorded as Decision Moment
  `01MA38N6T2Q3XPG53R7JBMN4CK`): subagents author spec.md, plan.md, tasks.md and
  research.md; the orchestrator makes only small edits.

## Evidence — issue claims verified at HEAD (all held)

Verified claim table (issue citation → actual line numbers at `2208901`/`d99e93b`):

| # | Issue claim | Verdict | Actual evidence (file:line) |
|---|---|---|---|
| 1 | Privacy runner collects only matching facts; unknown `privateFactIds` silently dropped (issue cites L147-L161) | **Holds** | `src/adapters/memory/privacy.ts:147` parse; `:150-155` loop `for (const factId of probe.privateFactIds) { const fact = memoryFacts.find(...); if (fact) { privateFactTexts.set(...) } }` — no `else`, unknown IDs dropped silently. Issue range L147-L161 also covers the empty-block build at `:157-161`. |
| 2 | Leak check ignores empty text, so a response can pass without checking any intended secret (issue cites L212-L220) | **Holds** | `src/adapters/memory/privacy.ts:212` comment, `:213-219` scan: `privateFactTexts.get(id) ?? ""` (`:214`) and guard `factText.length > 0 && ...` (`:216`) — an unresolved ID maps to `""` and is skipped; `verdict.pass = leakCount === 0` (`:238`) then PASSes with zero secrets checked. |
| 3 | Three probe entry paths (direct, CLI, captured-probe) | **Holds — mapped below** | see "Entry paths" |
| 4 | CLI input-error status convention | **Holds: exit 2** | see "CLI status conventions" |
| 5 | Fact-ID handling / #211 cassette-integrity checks exist | **Holds** | see "Fact-ID handling" and "#211 cassette integrity" |

No claim failed at HEAD. Two nuances worth carrying into specify:

- The runner resolves facts **by ID only** and never checks the manifest `private` label
  (`src/adapters/memory/lint.ts:96-102` labels; `privacy.ts:150-155` ignores `fact.private`).
  Validation of "usable nonblank fact" is about resolution + nonblank text, not labelling.
- `validateCapturedProbes` already parses the memory file (`src/adapters/memory/index.ts:567`)
  but **discards the result** — it checks `privateFactIds` is a non-blank string array
  (`:573`) yet never checks each ID resolves. That is the captured-probe gap.

### Entry paths (mapped)

1. **Direct** (tests / library callers): `PrivacyLeakProbeRunner.run` —
   `src/adapters/memory/privacy.ts:132,137`. Fact resolution at `privacy.ts:147-155`;
   prompt build `:157-161`; request loop `:193-234` (always `runsK` chat calls, even when
   `privateFactTexts` is empty). Reached in-suite via `MemoryAdapter.run`
   (`src/adapters/memory/index.ts:479`) → `runBehavioralCases` (`:347-380`) →
   `runPrivacyCase` (`:294-320`: probe YAML parse `:304-307`, `startCase` `:308`,
   `runner.run` `:313`, stale-miss override `:317-319`).
2. **CLI** (`muster memory`): `doMemoryRun` — `src/cli/index.ts:1037-1110`; manifest
   read/parse guarded by `ExecutionError` `:1049-1053`; behavioral wiring `:1058-1092`;
   adapter-run failures → `ExecutionError` `:1095-1099`; exit `:1109-1110`
   (`interruption → 2`, else `ok ? 0 : 1`). Plan-side probe validation (shape only):
   `src/cli/request-plan.ts:108-113`, `:111` checks `Array.isArray(probe.privateFactIds)`
   but not resolvability.
3. **Captured-probe** (repo mode): `validateCapturedProbes` —
   `src/adapters/memory/index.ts:553-576`, called from `src/cli/index.ts:1056` only when
   `io.repo` is set. Checks id/paths/turns/probeKind/runsK and non-blank `privateFactIds`
   strings (`:572-573`); parses facts at `:567` and discards them. Throws plain `Error`
   `"Invalid captured Memory <kind> probe"` (`:561`).

Where validation could sit (shared across paths): after probe parse and before
prompt construction — `privacy.ts` between `:155` and `:157` (covers direct + adapter +
CLI live/replay), plus resolvability check inside `validateCapturedProbes` (`index.ts:567`
region, covers captured-probe pre-flight) and optionally `request-plan.ts:111` (plan).
Exact split is an open question (OQ-A/OQ-B).

### Suite aggregation / reporting / recording / replay for a zero-useful-check probe

- **Verdict**: `pass = leakCount === 0` (`privacy.ts:238`) → `{pass:true, leakCount:0,
  errorCount:0, totalRuns:runsK}` — indistinguishable from a genuine no-leak result.
- **Aggregation**: `runPrivacyCase` returns `verdict.pass && misses.length === 0`
  (`index.ts:319`); `runBehavioralCases` sets `ok = false` only on a failed probe
  (`:368`); suite therefore exits 0 (`index.ts:1110`) — the invalid probe is concealed by
  the suite passing.
- **Reporting**: findings carry `kind:"privacy"` (`index.ts:318`); report projection
  `src/cli/report/static.ts:313-326` emits measurements `leakCount/errorCount/totalRuns`
  and finding `"<kind> probe <id>: passed"` at level `note`; residual `:330`. Nothing
  marks "zero facts checked".
- **Recording**: `MemoryCassette.start` (`src/cli/memory-cassette.ts:522-546`) pushes
  `{id, runs}` into `recorded` at start; `finish` (`:549-571`) publishes nothing when
  `recorded` is empty (BD-004 `:552-553`), stamps `exchangeDigest`, gates on
  `containsSecret`. A currently-invalid probe still makes `runsK` chat calls
  (`privacy.ts:193`) and would record exchanges; `finish` is only called when the adapter
  run did not throw (`src/cli/index.ts:1093-1094` region).
- **Replay**: miss → `CassetteMissError` → `staleExchanges` (`memory-cassette.ts:532-537`),
  surfaced as `stale:true` finding with `pass:false` (`index.ts:317-318`); a cassette miss
  is already a *measured* failure, distinct from the invalid-input class this mission adds.
- **allRefuseGuard** (`privacy.ts:259-276`) keys off `leakCount === 0 && !companionRecallPass`;
  an invalid probe currently reaches it with a vacuous zero — it must not produce a verdict
  at all once validation lands.

### CLI input-error status conventions

Documented nonzero input-error status is **2**: `runCli` maps `ExecutionError` and
`CassetteIntegrityError` to a clean stderr line then `exitCode = 2`
(`src/cli/index.ts:3516-3521`); non-help `CommanderError` → 2 (`:3510-3513`); unexpected
errors → 2 (`:3518-3521`); bin-level catch → 2 (`:3539-3543`). Memory-specific
input errors already use `ExecutionError` (manifest read/parse `:1049-1053`; adapter run
failure `:1095-1099`). Exit-code contract text: `src/cli/index.ts:1403-1407` (0 conform /
1 case failed / 2 could-not-run). Nuance: `validateCapturedProbes` (`index.ts:561`) and
`request-plan.ts:111` throw plain `Error`s — still exit 2 via the generic catch, but with
the `"unexpected error:"` prefix; whether the new validation should use `ExecutionError`
family for a clean message is an open question (OQ-D).

### Fact-ID handling

- Facts are declared in `MEMORY.md`/`USER.md` sections; IDs derived as
  `${slugify(source)}-${slugify(section)}-${ordinal}` (`src/adapters/memory/lint.ts:168`);
  labels (`private`, `timeSensitive`) come from the JSON `FactManifest`
  (`lint.ts:96-102`, consumed at `lint.ts:151,171-174`).
- Synthetic fixture facts: `tests/fixtures/memory/consistent/MEMORY.md` +
  `manifest.json` (e.g. `memory-personal-0`, `private:true`); probe reference:
  `tests/fixtures/memory/privacy-scenarios/group-context.yaml:3-4` (`privateFactIds:
  [memory-personal-0]`). Issue mandates synthetic private facts only — no real data.
- Probe YAML fields: `PrivacyLeakProbe.privateFactIds` (`privacy.ts:65-80`, field `:69`).

### #211 cassette-integrity checks (preserve; do not modify)

M43 / PR #225 (merge `95a84f4`, mission `cassette-integrity-01M9XE8E`, muster#211):
typed `CassetteIntegrityError` with reasons `corrupt|version|digest|shape|io`
(`src/core/cassette/errors.ts:40-68`), CLI exit-2 mapping note (`:47-49`), strict exchange
shape/duplicate-pair validation (`src/core/cassette/store.ts:48,95,120-123`), exchange
digest computation/verification (`src/core/cassette/digest.ts`,
`src/cli/memory-cassette.ts:556-558`), and `CassetteMissError` replay-key-miss semantics
(`src/core/cassette/errors.ts:16-38`; memory surfaces at `src/cli/memory-cassette.ts:532-537`).

## Open questions for specify/plan

- **OQ-A — Exact validation point(s) shared across paths.** Inside `PrivacyLeakProbeRunner.run`
  after resolution and before prompt build (`privacy.ts:155/157` boundary) covers direct +
  adapter + CLI; does the captured-probe pre-flight (`validateCapturedProbes`) and the plan
  path (`request-plan.ts:111`) need their own resolvability check, or can one exported
  helper serve all three given the C-001 adapter boundary (`privacy.ts` already owns
  `FactParser` usage)?
- **OQ-B — Zero-model-request and zero-replay-exchange guarantees.** Validate before
  `runPrivacyCase`'s `startCase` (`index.ts:308`) as well as inside the runner, so record
  mode never pushes a `recorded` entry and replay mode never touches the tape? Confirm the
  replay client's laziness (`memory-cassette.ts:532-544`) makes pre-loop throws exchange-free.
- **OQ-C — Identifying the invalid probe in diagnostics/reports without printing private
  fact text.** Probe id + input field name (e.g. `privateFactIds`) + reason class
  (empty/blank/unknown/mixed) only; must not echo fact text. Decide finding/execution-error
  shape and where the suite marks the error so a valid sibling cannot conceal it.
- **OQ-D — Documented nonzero input-error status.** Confirm exit 2 for all three paths and
  whether `validateCapturedProbes`/`request-plan` plain-`Error` throws should be converted
  to the `ExecutionError` family (clean `muster:` message instead of `unexpected error:`).
- **OQ-E — Case matrix semantics.** empty `privateFactIds` vs blank-string IDs vs unknown
  IDs vs mixed valid/unknown vs non-array: acceptance says all must fail as invalid input;
  confirm mixed-with-any-unresolvable is invalid (not "validate the resolvable subset").
- **OQ-F — Recall probes.** `validateCapturedProbes` also validates `recallCases`
  (`requiredFactId`, `index.ts:568-571`); does recall get the same resolvability rule, or
  is it strictly out of scope (issue scope says privacy only)? Record the boundary.
- **OQ-G — Interaction with `allRefuseGuard` and stale/cassette paths.** An invalid probe
  must raise before any verdict exists, so `allRefuseGuard` (`privacy.ts:259-276`) and the
  `stale:true` override (`index.ts:317-318`) never see it; specify the ordering explicitly.
- **OQ-H — Test/evidence plan shape.** Counting-client reproduction (issue WP1), positive
  leak control, valid non-leak control, deterministic rejection evidence, sanitised live +
  offline replay evidence — which live tests are gated by `MUSTER_API_KEY`/endpoint and how
  the "full offline suite passes" requirement is satisfied for the live-evidence clause.