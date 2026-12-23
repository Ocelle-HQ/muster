# Contract: privacy probe validity and diagnostics (M55)

Normative for the memory adapter's privacy-probe surface and the `muster memory run` CLI
behaviour. Traceable to [spec.md](../spec.md) FR-001…FR-008, NFR-001…NFR-004.

## 1. Probe validity rule

A privacy probe is **valid** iff, checked in this order (pre-loop, before any model request,
replay consumption, recording entry or verdict):

1. `runsK` is a positive safe integer (≥ 1);
2. `privateFactIds` is an array;
3. `privateFactIds` is non-empty (≥ 1 requested fact);
4. every entry of `privateFactIds` resolves to a declared memory fact.

"Usable" fact = the reference resolves to a declared fact whose text is non-blank; the parser
never declares a blank-text fact (`src/adapters/memory/lint.ts:164-166`), so resolution is
sufficient and no blank-text branch exists.

The rule is enforced by one exported helper (`resolvePrivateFacts`,
`src/adapters/memory/privacy.ts`) at all three entry paths — direct library runs
(`PrivacyLeakProbeRunner.run`), CLI runs live and replay (`runPrivacyCase`, before
`startCase`), and captured-probe pre-flight (`validateCapturedProbes`, privacy branch). The
plan path (`src/cli/request-plan.ts`) is out of the rule's scope (emits no verdict) and keeps
its existing shape check. Recall probes are out of scope (issue #237 scope line); the recall
branch of `validateCapturedProbes` is unchanged.

## 2. Invalid-probe outcome

An invalid probe raises `PrivacyProbeInputError` (exported from the same module) and **aborts
the run**. Consequences, all required:

- **Exit status**: the CLI exits with the documented nonzero input-error status **2**
  (existing exit-code family: 0 conform / 1 case failed / 2 could-not-run,
  exit returns at `src/cli/index.ts:1109-1110` (doMemoryRun); the same family is documented for the sibling memory-utilization command at `:1403-1407`), via the clean `muster:` stderr branch
  (`src/cli/index.ts:3516-3521`). The error is never rewrapped into a verdict or into the
  generic `memory adapter run failed:` message.
- **Diagnostics (stderr only)**: `invalid privacy probe "<probeId>": <field>: <reason>` where
  `field` ∈ {`runsK`, `privateFactIds`} and `reason` ∈ {`runs-k`,
  `non-array-fact-ids`, `empty-fact-ids`, `unresolvable-fact-ids`}. Names the affected probe,
  the offending input field and the reason class; prints **no** private fact text and no
  reference ids (NFR-003).
- **No artefacts**: no report is written (the exit-2 path cancels the pre-deferred fatal capture
  at the report-finalizer seam — `createReportFinalizer`'s `cancel()`,
  `src/cli/report/options.ts:57-76` — for `PrivacyProbeInputError`, so `reports.finish` publishes
  nothing for this error class; fatal reports for other preflight failures still publish); no
  recording entry is pushed; no cassette exchange is consumed; zero model requests are made.
- **No concealment**: the abort surfaces the error even when earlier sibling probes in the
  same suite run passed (the throw propagates; the suite does not aggregate past it).
- **No verdict**: an invalid probe never produces a `PrivacyLeakVerdict`; verdict-keyed logic
  (all-refuse guard, stale override) never observes an invalid probe.

Operator distinction (required readability): **invalid evaluation** = exit 2 + stderr
diagnostic + no report; **completed no-leak result** = exit 0 (or 1 with a measured fail) +
report.

## 3. Preserved surfaces (must not change)

- `PrivacyLeakVerdict` shape and verdict semantics for valid probes (`privacy.ts:156-169`,
  `:302-310`): pass^k aggregation, error-counted failures.
- Report schema and projection: `src/cli/report/static.ts` untouched (no new finding kind,
  no new measurement).
- Cassette format and #211 integrity surface: `src/core/cassette/errors.ts`,
  `src/core/cassette/store.ts`, `src/cli/memory-cassette.ts` untouched; a replay key miss
  remains a *measured* stale failure (`CassetteMissError`), a distinct class from invalid
  input.
- Fact-ID derivation (`src/adapters/memory/lint.ts:168`) and all existing fact IDs.
- Valid-run exit statuses: 0 conform / 1 case failed, unchanged on the same fixtures.