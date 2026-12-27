# Crosslayer record diagnostic gap

Mission crosslayer-record-diagnostic-gap-01MA8ENK targets `dev` (clone at `59201ef`; every citation below re-verified on dev HEAD `f27e4b7`, plus the scaffold commit `59201ef`). Follow-up to programme #204; depends on #228 (merged as PR #231). Issue #232, filed from the PR #231 landing-pass second-opinion squad (correctness lens, sev2) and ruled outside #228's acceptance scope in `kitty-specs/cli-recording-diagnostics-01M9ZMJC/tasks.md` Ruling R-9: "`crosslayer run --static-only --record` bypasses the diagnostic seam … pre-existing and unpinned; outside this mission's acceptance scope. Filed as a follow-up issue." The issue cites `src/cli/index.ts:1637-1639` (filing-time lines); on dev HEAD the static-only early return sits at `:1643-1645` — drift from the merged #231/#240 lands, re-verified here.

## Binding decisions

- **BD-001** — **Fix direction: RESOLVED by the operator 2026-12-20 to option (a) (DM `01MA8F37CRFTWSBFHEJRVZDWYX`, resolved).** Extend the diagnostic seam to the static-only early return — it keeps the unconditional promise made by the shared `--record` help (`src/cli/memory-cassette.ts:30`, registered for memory/memory-utilization/crosslayer/sop, reworded by #228 R-8 F1) and by `docs/sop-crosslayer-cassettes.md:17`, adds one `noteNoRecordedExchanges` gate on the `index.ts:1643-1645` early-return path, and follows the #228 BD-003 convention (stderr diagnostic, verdict and exit code preserved, no cassette created). Option (b), narrowing the help wording for crosslayer, was viable but would touch the shared help string registered for four commands. Status: Resolved (option (a)).

## Conventions (inherited from #228 — M48/wave-1)

This mission inherits the wave-1 CLI conventions and must not drift from them:

- **stderr prefix**: every operational stderr line carries the `muster: ` prefix (top-level error handler `src/cli/index.ts:3529-3533`, prefix at `:3530`).
- **Uniform exit codes** (`index.ts:11-14`): 0 — ran, conforming; 1 — ran, violations; 2 — execution error; `ExecutionError`/`CassetteIntegrityError` handler `index.ts:3529-3534`.
- **Stream discipline**: stdout carries ONLY the requested artifact; diagnostics go to stderr.
- **#228 diagnostic idiom** (FR-003/E-4 of `cli-recording-diagnostics-01M9ZMJC/spec.md`): gate on `opts.record === true`, never `--replay`; the diagnostic string `muster: --record found no eligible cases; no exchanges were recorded` (`noteNoRecordedExchanges`, `src/cli/index.ts:1029-1032`) is substring-pinned by `tests/cassette/crosslayer.test.ts:107-117` (`toContain("no eligible cases")`) and carried byte-exact by the docs — a new consistency check must pin the full string itself (squad R1 finding, 2026-12-20).

## Baseline evidence (re-verified 2026-12-20 on dev HEAD f27e4b7)

| Fact | Evidence |
|---|---|
| D1 — the static-only early return bypasses the diagnostic seam | `doCrossLayerRun` returns at `src/cli/index.ts:1643-1645` (`if (opts.staticOnly === true) { return doCrossLayerStaticOnly(absManifestPath, opts, io, capture, withPolicy); }`) before the behavioral path builds a `CrossLayerCassette` and reaches the seam at `:1659` (`if (opts.record === true && !cassette.hasTape()) noteNoRecordedExchanges(io);`). `doCrossLayerStaticOnly` (`:1558-1573`) runs `runCrossLayerManifest` with `testClassFilter: "static"` and returns via `emitCrossLayerSummary` — it never constructs a cassette and never calls `noteNoRecordedExchanges`. The issue's cited lines `:1637-1639` are the filing-time position of this same early return (drift from merged #231/#240; re-verified here). |
| D2 — the shared `--record` help promises the diagnostic unconditionally, including crosslayer | `src/cli/memory-cassette.ts:30` (registered via `registerMemoryCassette` for memory/memory-utilization/crosslayer/sop): "record behavioral exchanges into the cassette; with no eligible cases the command records nothing — memory, crosslayer and sop runs print one stderr diagnostic and preserve the verdict and exit code; memory-utilization run rejects an empty manifest as a usage error". No static-only carve-out. The wording was reworded by #228 R-8 F1 (`cli-recording-diagnostics-01M9ZMJC/tasks.md:35`); R-8 F1 also records that no test pins the help sentence. |
| D3 — the docs repeat the promise | `docs/sop-crosslayer-cassettes.md:17`: "A record request with no eligible cases records nothing: one stderr diagnostic (`muster: --record found no eligible cases; no exchanges were recorded`), the verdict and exit code unchanged, and no cassette file created — even with `--force`." Sibling surfaces: `docs/memory-cassettes.md:17`, `docs/guides/skills-heartbeat-cassettes.md:17`, `docs/guides/cassette-migration.md:37`. |
| D4 — the gap is unpinned | `tests/cassette/crosslayer.test.ts:107-117` pins the no-eligible diagnostic on the BEHAVIORAL path (the pin #228 extended); `:82-83` pins `--static-only` ≡ `--static-only --replay` equality. No test anywhere combines `--static-only` with `--record` (grep-verified across `tests/`). `scripts/check-rubric-citations.mjs` checks rubric code citations only, not help-vs-behaviour consistency — no existing gate would catch this drift. |
| D5 — the flag combination is crosslayer-only | `--static-only` has exactly one registration site: the crosslayer run command (`src/cli/index.ts:3123-3126`); sop, heartbeat, memory, skills and behave runs have no such flag, so no sibling surface carries this gap. |
| D6 — nothing is written on the static-only path | `doCrossLayerStaticOnly` constructs no cassette and touches no publication path, so `--static-only --record` today neither records nor refuses — the defect is diagnostic silence only, not a cassette-policy violation. `--static-only --replay` is likewise silently ignored (pinned equal at `crosslayer.test.ts:82-83`); recorded as an observation, out of scope (C-003). |

## User Scenarios & Testing

1. **Operator runs `crosslayer run --static-only --cassette <dir> --record` against a static-only manifest.** Today: the summary prints, exit 0, and stderr says nothing about the requested recording — contradicting D2/D3. After the fix (BD-001 resolved to (a)): one stderr diagnostic (`muster: --record found no eligible cases; no exchanges were recorded`), verdict and exit code unchanged, no cassette file created. (FR-001, SC-001)
2. **Operator runs `crosslayer run --cassette <dir> --record` on a manifest whose behavioral cases are all ineligible (behavioral path).** Expected: unchanged — the diagnostic prints and the summary verdict is preserved (`tests/cassette/crosslayer.test.ts:107-117` keeps passing). (C-002)
3. **A future change drifts the help promise from the behaviour.** Expected: the new rubric/help consistency check (FR-003) goes red — demonstrated with a planted drift (wrong-string or removed-diagnostic plant). (FR-003, SC-003)

Testing: red-first evidence per the rigour bar — capture the current silent output (or a failing pin) first, then the fixed one; the `:82-83` and `:107-117` pins must survive the change untouched or be updated only as the chosen behaviour requires (C-002); the full offline suite (`pnpm test`, vitest, no network) passes afterwards (NFR-001).

## Requirements

### Functional Requirements

| ID | Requirement | Status |
|---|---|---|
| FR-001 | Resolve the self-contradiction per BD-001 (resolved: option (a)). Extend the diagnostic seam to the static-only early return — when `opts.record === true`, the `index.ts:1643-1645` path emits the `noteNoRecordedExchanges` diagnostic (`:1029-1032`, gate idiom `opts.record === true`, never `--replay`), preserving the static verdict and exit code and creating no cassette file (D6: no cassette is constructed on this path, so the gate is unconditional on the record flag). Placement (squad R1 finding, 2026-12-20): gate AFTER successful execution, mirroring the behavioral seam (`:1659` sits inside the `try` after `runCrossLayerManifest` resolves); the error path (`ExecutionError`, exit 2) emits no diagnostic. Status: Resolved (BD-001, option (a)). |
| FR-002 | Pin test for the resolved behaviour with red-first evidence: first capture the current output (silent stderr for `--static-only --record`, or the failing consistency check), then assert the post-fix behaviour in `tests/cassette/crosslayer.test.ts` (extend the suite's pin style; the behavioral-path pin `:107-117` and the static-only equality pin `:82-83` keep passing). |
| FR-003 | Rubric/help consistency check: a check that ties the crosslayer `--record` promise (help `memory-cassette.ts:30` and/or `docs/sop-crosslayer-cassettes.md:17`, per BD-001) to the behaviour actually emitted on both the static-only and behavioral paths, and goes red on drift. Mechanism left to plan (a test-level pin on help text + behaviour, or a script gate in the `scripts/check-rubric-citations.mjs` family); it must include a plant proving it catches the drift it claims (rigour bar). |

### Non-Functional Requirements

| ID | Requirement | Threshold | Status |
|---|---|---|---|
| NFR-001 | The full offline suite passes. | `pnpm test` (vitest) green on the mission branch; no new test contacts an endpoint (local fixtures/cassettes only). | Proposed |
| NFR-002 | Red-first evidence for every new check. | Each pin/consistency check is shown failing for the right reason (silent output / planted drift) before it passes. | Proposed |

### Constraints

| ID | Constraint | Status |
|---|---|---|
| C-001 | No recording-policy or cassette-format change (issue acceptance bullet 2): no new recording surfaces, `SCHEMA_VERSION`/exchange format/digest machinery untouched; #211/#212 surfaces stay owned by their missions. | Proposed |
| C-002 | Crosslayer-run scope only (D5: `--static-only` is registered only there). #228-pinned strings are not reworded: `forceDiscipline` (`src/cli/cassette-publication.ts:11`), the help-edit constraint pin (`tests/unit/cli.test.ts:1486-1505`), and the diagnostic string itself (`index.ts:1031`). | Proposed |
| C-003 | The static verdict and exit code are preserved on the touched path (#228 BD-003 convention); `--static-only --replay` handling is unchanged (silence pinned at `crosslayer.test.ts:82-83`) — recorded as an observation, not a requirement. | Proposed |

## Discovery questions (for the R1–R6 squad)

- **DQ-1 (FR-001a) — how does the gate reach `doCrossLayerStaticOnly`?** Its parameter is typed `opts: GlobalOpts` (`index.ts:311-315`, which has no `record` field; `record?: boolean` lives in `MemoryCassetteOptions`, `src/cli/memory-cassette.ts:19-26`). Option (a) must widen that parameter (or thread the flag) — confirm the narrowest typing that keeps `validateMemoryCassette`'s flag discipline (`memory-cassette.ts:40-46`) intact, and that no cassette-side condition (`hasTape()`) is needed given D6.
- **DQ-2 (FR-003) — where does the consistency check live?** A test-level pin on the help sentence + emitted behaviour, or a script gate alongside `scripts/check-rubric-citations.mjs`? If BD-001 lands option (b), check whether a crosslayer carve-out in the shared `memory-cassette.ts:30` string distorts the promise for the other three registered commands (memory, memory-utilization, sop).
- **DQ-3 (scope) — should the `--static-only --replay` silence (D6) be recorded as a follow-up** in `docs/rubric/recorded-gaps.md` (RG-entry discipline) rather than fixed here? C-003 keeps it out of this mission; the squad rules on the record-only disposition. Recorded wrinkle for the same entry (squad R1 finding, 2026-12-20): the static-only filter (`index.ts:1567`, `testClassFilter: "static"`) excludes behavioral cases without judging eligibility, so `--static-only --record` on a manifest that HAS behavioral cases prints "found no eligible cases" although eligible cases existed and were filtered; C-002 byte-pins the string (no reword), the promise's second clause still holds.

## Success Criteria

| ID | Criterion |
|---|---|
| SC-001 | `crosslayer run --static-only --cassette <dir> --record` on a static-only manifest matches the documented promise after the fix: option (a) prints the one stderr diagnostic, preserves the verdict and exit code, and creates no cassette file (with or without `--force`); option (b) leaves no over-promise in help or docs on that surface. Tests cover the run. |
| SC-002 | The pin test fails before the fix for the right reason (silent stderr where the help promises a diagnostic) and passes after; the existing crosslayer pins (`crosslayer.test.ts:82-83`, `:107-117`) still pass. |
| SC-003 | The rubric/help consistency check passes on the fixed tree and goes red on a planted drift (removed diagnostic or reworded promise). |
| SC-004 | The full offline suite passes on the mission branch. |

## Legal

No AI Act surface: this mission changes CLI diagnostic behaviour, help/docs wording, and a consistency check. Evidence fields: none applicable to this surface; legal analysis pending should the squad find any legal-relevant surface. No AI Act role or high-risk claims are made. Credential handling, cassette content guards and report redaction are untouched (C-001/C-002).

## Done when (issue #232 acceptance, verbatim)

- [ ] Either extend the diagnostic seam to the static-only early return or narrow the help wording for crosslayer; whichever is chosen, add a pin test and a rubric/help consistency check.
- [ ] Offline suite green; no recording-policy or cassette-format change.

## Mission source (Issue #232, key passages)

> `crosslayer run --static-only --record` exits before the no-eligible-cases diagnostic seam (`src/cli/index.ts:1637-1639`), so the self-contradictory flag combination prints nothing while the shared `--record` help promises a diagnostic on that surface. Pre-existing, unpinned, and outside M49's acceptance scope (recorded in `kitty-specs/cli-recording-diagnostics-01M9ZMJC/tasks.md` Ruling R-9). Found by the PR #231 landing squad (correctness lens, sev2).