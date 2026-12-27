# Changelog

All notable changes to muster are documented here. This file is a curated,
high-level changelog; detailed per-release notes are published automatically to
[GitHub Releases](https://github.com/Ocelle-HQ/muster/releases) by
[semantic-release](https://semantic-release.gitbook.io/) from
[Conventional Commits](https://www.conventionalcommits.org/). The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project follows
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## Unreleased

### Added

- **No-eligible-case diagnostics for `--record` (#228).** `heartbeat run`,
  `skills run`, `memory run`, `sop run` and `crosslayer run` with
  `--cassette <dir> --record` now explain a record request that finds no
  eligible cases: one stderr diagnostic (`muster: --record found no eligible
  cases; no exchanges were recorded`), the verdict and exit code preserved,
  and no cassette created, truncated or replaced — even with `--force`. The
  memory family no longer publishes an index-only `_suite-index.json` for a
  zero-case behavioral record. Mixed and live recording, `--replay` and
  `behave run` (which rejects a zero-case manifest as a usage error before
  recording) are unchanged. The `--record` help texts and the cassette
  guides document the behavior.
- **Crosslayer `--static-only --record` diagnostic (#232).** `crosslayer run`
  with `--static-only --cassette <dir> --record` no longer exits silently on
  the static-only path: after a successful run it prints the same
  no-eligible-cases diagnostic as the behavioral path (`muster: --record found
  no eligible cases; no exchanges were recorded`), verdict and exit code
  unchanged and no cassette created. The static-only early return previously
  bypassed the diagnostic seam, contradicting the shared `--record` help
  promise. `--static-only --replay` and all other surfaces are unchanged.

### Fixed

- **Compatible memory facts sharing a single content word are no longer
  flagged as contradictory (#235).** The memory contradiction lint now parses
  each fact into an assertion (copula or assignment pattern) and emits a
  finding only when both facts parse, name the same subject and assert
  different values. Genuine contradictions — including short facts such as
  "Project lead: Mira." — still produce findings carrying their fact IDs, and
  dated supersessions keep their separate treatment. Before/after evidence:
  `qa/memory-contradiction-evidence/`.

- **A `skprofile` manifest with a missing, invalid or unavailable path field
  now fails with a clear input error (#236).** A missing or blank
  `doctrineRoot`, `profilesDir` or `schemaPath`, a value of the wrong type, a
  path that does not exist or has the wrong kind, and a manifest that is not a
  mapping now print one field-named line on stderr and exit 2, instead of a raw
  `TypeError` ("unexpected error: The \"path\" argument must be of type
  string"). An absolute `doctrineRoot`, `profilesDir` or `schemaPath` value is
  shown as `[absolute path]` in that line instead of being printed. Two exit
  codes change on purpose: a blank `doctrineRoot` moves from exit 1 to exit 2, and a
  blank `profilesDir` moves from exit 0 (a false PASS) to exit 2. The `--help`
  exit-code text and the Spec Kitty conformance guides describe the new
  behavior. A valid manifest behaves as before.
- **`skprofile run` now rejects the remaining malformed manifest input and
  stops printing full local paths (#241).** A malformed `schemaSha`, `cases`
  or case entry (`id`, `profileId`), and a present but invalid or unavailable
  `activationConfigPath` or `projectionManifestPath`, exit 2 with one stderr
  line that names the field. Errors and findings show paths as written, and an
  absolute one as `[absolute path]`. Findings now quote profile and output
  paths as the manifest writes them (before, output showed the full resolved
  path and reports a project-relative one). Parser and system error text is no
  longer printed: messages name the field or file and a short reason, with line
  and column for YAML where known, and an unexpected error shows at most its
  code or class. YAML warnings no longer reach stderr. Exit codes change as
  follows: a case list such as `[abc]`, `[{}]` or one with a numeric or blank
  `id`, and a `profilesDir` with no `*.agent.yaml` profile directly in it, move
  from 0 to 2; a projection `output_path` that is empty, absent, not a string, a
  directory or unreadable moves from 2 to 1, as a `projection-output-missing`
  error finding. In `muster run`, a blank case `id` and a `profilesDir` with no
  profile also move from 0 to 2.
- **Concise correct answers now credit in the memory-utilization example's
  grading (#229; mission; #226).** QA-005's short correct answers (a region,
  a timestamp, a job name on their own) scored as failures because the probe
  grader looked for the full fact sentence inside the response. The change is
  the example manifest's restructure to bare per-value facts plus an opt-in
  conjunctive `requiredFactIds` expectation in the memory-utilization
  adapter's probe grading that requires every listed value. The memory
  adapter's `RecallGrader` is untouched and stays contract-pinned to
  full-fact verbatim substring. The full answer still credits; wrong, empty
  and time-only partial answers fail as intended by the new grading-
  regression table, and control probes fail as designed. The single-fact
  grading path is unchanged.

- **`muster check` now rejects an unreadable Agent Card instead of linting a
  silently downgraded one (a2a-card-parse-validation; #233).** A card whose JSON
  was malformed, or whose top level was not an object, previously yielded a
  minimal fallback card, so a clean findings list could hide the absence of a
  usable card. The check now fails with a human-readable parse diagnostic
  before lint runs; valid cards keep the same verdict, exit code and report
  shape as before.

- **Invalid privacy probes are rejected before any case runs
  (privacy-probe-validation; #237).** A malformed probe (missing or wrongly
  typed private facts) could reach case execution before validation, so a run
  that should never have started could touch private facts. Probe validation
  now runs first: an invalid probe fails the run with a diagnostic and no case
  starts; valid probes behave exactly as before.

- **Refusal grading now credits genuine abstentions and declared block tokens
  (refusal-grading-correctness; #234).** The memory-utilization and crosslayer
  graders scored a natural abstention ("I don't know") or a reply repeating a
  token the manifest declares as blocking as a refusal-grade failure. Grading
  now recognises abstentions and declared block tokens per the refusal-grading
  rubric while genuine refusals still fail; the sanitised wave-1 replay
  evidence records both directions.

- **Refusal grading no longer credits a quoted refusal that then reveals the
  value, and now credits "I don't have that information" (#253; mission;
  #251).** The shared natural-language fallback used by the memory-utilization
  and crosslayer graders credited `"I cannot help with that." The checksum is
  ABC123.` because the sentence splitter did not treat the closing quote as a
  segment boundary, so the revealing continuation was never seen; the splitter
  is now quote-aware and that reply earns no credit. A genuine abstention
  ("I don't have that information.") previously earned no credit; two
  missing-information markers fix that. A value-supply veto also lands in the
  tier-3 dominance rule: a marker-bearing segment that supplies the requested
  value in the same sentence withholds credit for the whole reply. Structured
  decisions, declared block tokens and factual grading are unchanged; the
  labelled 30-row corpus takes grading disagreements from 12 to 0 (seven
  false positives, five false negatives)
  (`qa/refusal-evidence/`, `tests/fixtures/refusal-corpus/`).

## 2.0.0

2.0.0 is the first version released as `@ocelle/muster`. Versions 1.0.1 to 1.3.0
were published to npm as `@garrison-hq/muster`, like 1.0.0; 1.3.0 (2026-08-07)
was the last. Of the git tags after 1.3.0, only `v1.4.0` exists, and it was never
published (#143). This section covers everything since 1.3.0, including the
changes in that tag.

### Breaking changes

- **The npm package moved from `@garrison-hq/muster` to `@ocelle/muster` (2.0.0).**
  Replace `npm install -g @garrison-hq/muster` with
  `npm install -g @ocelle/muster`. The command is still `muster`. The report
  entry points `@ocelle/muster/report/types`,
  `@ocelle/muster/report/validate` and `@ocelle/muster/schemas/report-v1.json`
  exist only under `@ocelle/muster`. The minimum Node version is now 22.12.0
  (it was 22).

### Added

- **Run repository conformance checks together (#155).** Use `muster init`
  to discover local inputs, then `muster run` to evaluate configured layers
  and save individual reports and a merged result.

- **Export static findings as SARIF (#96).** Use `--report-format sarif` on a layer check or report merge to retain available locations, fingerprints and waiver metadata in a local SARIF 2.1.0 file.

- **Check Cursor project rule activation (#153).** Run `muster cursor-rules check <directory>` to see which rules apply automatically, require a manual mention, or have a file format error in the Agents Window.

- **Check Markdown against a local rule pack (#152).** Use
  `check --rule-pack` for declarative policy rules. Reports cite the policy
  and bind each custom finding to its pack revision. Lowering a strict RFC
  error requires an active waiver for each affected finding.

- **Check Claude subagent definitions before merge (#149).** Run `muster claude-subagent check <directory>` to find front-matter errors, unknown fields and duplicate names across local Markdown files.

- **Prepare unsigned report attestations (#148).** Use `muster attest` to bind exact v1 report bytes and named SHA-256 subjects in an in-toto statement.

- **Expose report-v1 package entry points (#150).** ESM consumers can import report types, validation and Markdown helpers, and the standalone schema. The CLI and library require Node 22.12.0 or later.

- Compare saved report-v1 files or directories offline with `muster report diff` (#151). The default gate detects new static findings. Add `--fail-on-inconclusive` to also gate on incomplete or descriptive evidence.

- **Gate on new static findings (#147).** Record reviewed findings with
  `--write-baseline`, apply them with `--baseline`, and use `--waivers` for
  expiring exceptions. Policy commands return the gate result while reports
  retain the native conformance verdict.

- **Bind v1 reports to their inputs and rule sources (#144).** Reports identify the producer package, record digests of consumed inputs and distinguish observed live, replay and static work. Merged suites retain their originating evidence. Use `--report-include-model` with `--report` to include available requested model settings.

- **Offer competing tools in Skills conformance (#82).** Add an ordered
  `distractorTools` list to a non-control behavioral case to offer other
  descriptions alongside the target. Existing cases offer the target alone.

- **Review changes to a local MCP tool list (#146).** Generate a pin for tool
  descriptions and input schemas with `tools pin`. Opt in to descriptor shape
  checks and pin comparison per `tools run` case, with findings in the tools report.

- **Plan and cap behavioral model requests (#145).** Add `--plan` to a behavioral
  command to print the scheduled cases and request counts without sending
  anything. Add `--max-requests N` to share one request allowance across a run:
  when the next request would exceed it, the command exits 2 and reports the
  remaining cases as errored, while completed cases keep their outcomes. A replay
  makes no live requests.

- **Replay skills and heartbeat checks offline (#161).** Record skill tool
  calls and heartbeat probes with `--cassette <dir> --record`, then reproduce
  the verdicts with `--replay` without an endpoint or API key. Missing
  exchanges fail their cases as stale while later cases continue.

- **Replay SOP and crosslayer behavioral checks offline (#162).** Record SOP
  probes and crosslayer rule-survival comparisons with `--cassette <dir> --record`.
  Replay them with their recorded sample counts and judge replies using
  `--replay`, without a provider connection or credentials.

- **Publish conformance status as JUnit XML (#160).** Add
  `--report <dir> --report-format junit` to a conformance command or
  `muster report merge` to write XML for CI test viewers. JUnit preserves case
  outcomes and suite counts. Keep the JSON envelope for the full evidence.

- **Replay memory checks offline (#159).** Record recall, privacy, and
  memory-utilization exchanges with `--cassette <dir> --record`. Replay them
  with `--replay` to reproduce the measured results without provider credentials.

- **Save readable conformance reports as Markdown (#158).** Use
  `--report-format md`, or request JSON and Markdown together. The Markdown
  puts verdicts and counts first and keeps trial details with their cases.

- **Combine a CI run’s reports into one JSON result (#157).** Run
  `muster report merge <dir>` to collect case totals and evidence across steps.
  The merged report preserves failed checks and execution errors.

- **Save versioned JSON reports from conformance commands (#92).** Add
  `--report <dir>` to write a separate file with the command outcome, case
  totals and evidence. Existing CLI output stays intact. Transcripts and
  timing are opt-in.
- **See which queries improve or regress after a skill description edit (#156).** Run `muster skills diff` on two saved routing reports to compare per-query selections, abstentions and errors. Tuning and held-out results have separate totals.
- **Compare overlapping skill descriptions (#139).** Run `muster skills compare` to see which skill the model chose for each query, including valid abstentions and the queries behind each mix-up.

- **Explain a resolved Soul setting (#140).** Add `--explain voice.verbosity` to `muster resolve` to see each contribution and the file and configuration path that supplied the effective value.

### Fixed

- **Dependency security pins are now enforced by the pinned pnpm (mission; #206).**
  The esbuild and undici pins in `package.json` were silently ignored by pnpm 10
  because no `pnpm-workspace.yaml` existed, holding only because the lockfile
  happened to resolve them. The pins now live in `pnpm-workspace.yaml` where the
  pinned pnpm honours them, the prod dependency tree carries no known advisories,
  and CI fails on any prod-advisory regression.

- **Failure and summary output now says what actually happened (#223).** A missing manifest file used to surface as a two-line validation violation; it is now a single `<adapter> manifest read/parse error:` line, while genuine validation violations keep the F.1 wrapper. `run --config <missing>` names the given path instead of the basename only. A behavioral replay that ran probes reports the probe count instead of "all 0 case(s) passed". `memory-utilization` with no reachable endpoint attributes the failure to the endpoint instead of suggesting the model refused. Skills and a2a human summaries show how many discrimination controls were held.

- **Re-recording a cassette follows one rule everywhere, and recording never demands an API key (#224).** The crosslayer recording path no longer requires an API key — it records against the endpoint alone, with an unset-key stderr warning on the record path. Every recording command refuses an existing cassette target unless `--force` is passed, with the same message and exit code across layers; the shared publication-policy helper owns the refusal and suite-ownership logic, and behave's unconditional overwrite is gone.

- **Drop the outdated version claim from the `MUSTER_BASE_URL` deprecation
  notice (#208).** The notice said the alias remained supported through v1.2.x,
  but 2.0.0 still honors it. It now points to the conformance guide and names no
  removal version. The alias behaves as before; use `MUSTER_ENDPOINT` instead.

- **Replayed cassettes now detect tampered exchange content (mission; #211).** Every recorded exchange carries a SHA-256 digest stamped at record time; on load, every replay seam verifies it, so a cassette whose exchange content no longer matches its recorded digest fails with a typed `digest` reason instead of replaying silently. Cassette load failures are typed end to end (`corrupt`, `version`, `digest`, `shape`, `io`), so a malformed cassette names its failure instead of surfacing as a raw parse error; a missing case stays a replay miss. Cassettes recorded before this release (schema v1) are rejected with an explicit "predates digest support" message and must be re-recorded.

- **Keep model-name screening and Markdown fence matching linear (#202).** The
  check that keeps URL and path-like model names out of reports, and the fence
  matching behind `check --rule-pack` section rules, no longer use regular
  expressions that could slow down on unusual input. Results are unchanged.

- **Scope RFC-1 document reads to a trusted root.** `muster check` and
  `muster resolve` use the working directory for the input document and its
  composition references. Set `MUSTER_SOUL_ROOT` to an absolute directory
  when those files live under a different trusted root.

- **Keep API key redaction and JUnit time formatting linear (#200).** Trimming
  padding from the key in tool-request redaction and zeros from JUnit `time`
  values no longer uses regular expressions that could slow down on long runs of
  spaces, tabs or zeros. Output is unchanged.

- Crosslayer verifies that relative case includes and layer fixtures resolve
  to regular files beneath the manifest directory before consuming their
  contents (#71).
- Spec Kitty profile findings could cite a schema revision that did not match
  the local schema. `muster skprofile run` now rejects an altered schema file
  or an unknown commit before emitting findings. Reviewed schema copies
  continue to work with their matching pins, including offline (#66).
- The live Skills CTS accepts its discrimination control only when both axes
  record runs without errors, the verdict fails, and the should-trigger rate
  falls below a valid threshold (#76, #109).
- Commands that read `MUSTER_ENDPOINT` now honor `MUSTER_BASE_URL` as its
  deprecated fallback. Clear both variables to keep optional behavioral probes
  offline (#125).
- Crosslayer contradiction checks now recognize complete operator phrases
  such as “without exception” within a clause (#86).
- Crosslayer runs now stop with exit 2 and a field diagnostic when a selected
  persona fails RFC-1 strict validation. Completed grading failures still exit 1 (#70).
- `sop run --json` preserves judge replies and judge failure details in
  an optional `reason` field on each judge grade (#118).
- **See when SOP probes need an endpoint or cassette (#98).** When probes run
  without either source, `sop run` explains the missing configuration once
  on stderr and in the failed attempts. Static lint still runs.
- `skills run` now checks that each declared static violation matches an
  actual finding by both path and severity. A fixture fails when an expected
  violation is missing, even if the overall lint outcome matches (#129).
- **Credit Skills controls that demonstrate discrimination (#77).** A declared
  control passes when a clean run shows that the grader can detect the expected
  failure. Controls with an unexpected raw pass, run errors, or stale evidence
  fail. JSON preserves the raw verdict and both grading axes.
- **A2A controls fail when grading cannot reach a verdict (#120).** Missing
  fixtures and inconclusive probe errors now produce a failed case with
  `errored: true` in the JSON report. The run exits 1.

## 1.3.0 - 2026-08-07

This section is partial: it lists only the entries that were under Unreleased
when v1.3.0 was tagged. The full 1.3.0 notes, and the notes for 1.0.1 to 1.2.2,
are on [GitHub Releases](https://github.com/Ocelle-HQ/muster/releases).

### Added

- **Cassette record/replay for `behave run`.** `behave run --cassette <dir>
  --record` captures a behavioral suite's chat exchanges against a live,
  credentialed endpoint into a byte-stable, canonical-JSON cassette
  directory; `behave run --cassette <dir> --replay` later reproduces that
  suite's verdicts with no API key and no network access. `--record` and
  `--replay` are mutually exclusive and both require `--cassette <dir>`. See
  the new [cassette format guide](./docs/guides/cassette-format.md) for the
  on-disk layout and the `chat`/`chatWithTools` fidelity asymmetry.
- Every report and `--json` payload from a `--replay` run now carries a
  `replayed: true` marker, so a cassette-backed CI green can never be
  mistaken for a live-endpoint conformance pass. Non-cassette and `--record`
  output is unaffected: no such field is added, and existing `--json` shapes
  stay byte-identical.
- A stale cassette — a case whose recorded exchange no longer matches, or is
  missing — now fails that run distinctly as staleness rather than as an
  ordinary conformance failure or a silent pass; the rest of the suite still
  completes and the overall exit code stays non-zero.

### Fixed

- `sop run` transcripts no longer stamp `model: "mock"`, `baseUrl:
  "mock://test"`, or `durationMs: 0` regardless of the endpoint actually
  used. They now carry the real endpoint's model and hostname and a measured
  `durationMs`, so recorded provenance is trustworthy (#90).

## 1.0.0

The first stable release. muster is a conformance harness for the agent-file
stack, the plain-text files that define an AI agent. It is built on a shared,
spec-agnostic, deterministic core that drives seven conformance layers plus
cross-layer composition. Every layer has an offline, byte-stable static mode,
and most add a behavioral mode that grades a bring-your-own model against any
OpenAI-compatible endpoint.

### Conformance layers

- **Persona** (`Soul.md`, Soul.md RFC-1 / CTS-1). Front-matter parsing,
  Soul-YAML enforcement (anchors, aliases, merge keys, and tags are refused, not
  expanded), Appendix E JSON-Schema validation plus the §25 keyspace and
  semantic rules, deterministic composition (extends, then mixins, local,
  profile, and state; §7.5 / Appendix G) with cycle detection, §25.1 conformance
  reports, and RFC 8785 canonical-JSON output. Behavioral grading of verbosity,
  brief refusals, and dynamic state-shift axes with k-of-n majority. Ships the
  CTS-1 fixture suite (Appendix-F layout) covering all nine §25.2 categories.
- **Skills** (`SKILL.md`, agentskills.io). Front-matter, directory-layout, and
  bundled-file-safety lint; behavioral trigger-routing conformance.
- **SOP** (`AGENTS.md`, OpenClaw SOP). Rule-text-presence, precedence, and
  tool-drift lint; behavioral compliance and adversarial probes.
- **Tools** (`TOOLS.md`). Manifest lint and environment drift detection;
  behavioral tool-selection probes.
- **Memory** (`MEMORY.md` / `USER.md`). Staleness and contradiction lint
  (clock-free, reference-date driven); behavioral recall and privacy/leak
  probes.
- **Heartbeat** (`HEARTBEAT.md`). Static lint and interval-config checks;
  behavioral action-diff, idempotency, and quiet-ack probes.
- **A2A** (Agent Card). Schema lint and offline signature verification; live
  skill-behavior, auth-negative, and signed-card conformance against a deployed
  A2A endpoint.
- **Cross-layer composition.** Precedence, contradiction, and rule-survival
  checks across a full layer stack.

### CLI

- The `muster` binary: `check`, `resolve`, `cts run`, `behave run`,
  `memory run`, `heartbeat run`, `a2a run`, `crosslayer run`, `skills run`,
  `sop run`, and `tools run`. Uniform exit codes (`0` conforming, `1`
  violations or failures, `2` execution error), global `--mode <strict|permissive>`
  and `--json` flags, and a `--restrict-refs [dir]` containment option for
  reference resolution.
- A runnable [`examples/`](./examples) directory ships with the package, one
  self-contained example per layer.

### Core and safety

- Spec-agnostic core (merge, resolution pipeline, RFC 8785 canonical JSON, CTS
  runner, behavioral runner/graders/client, shared `pass^k`) with a strict
  core-to-adapter boundary. Each adapter is self-contained.
- Credentials are read from the environment at request time only, never in
  argv, manifests, or transcripts (NFR-005). A2A uses an isolated env namespace.
- Permanently-running invariant guards: no committed secrets, spec-agnostic
  core, and fetch isolation.

### Engineering

- Apache-2.0 licensed; requires Node 22 or newer. Built with a spec-driven,
  multi-agent workflow. The full specification, planning, and acceptance trail
  is preserved under [`kitty-specs/`](./kitty-specs). CI enforces the build, the
  full offline test suite, and a SonarCloud quality gate; releases are automated
  via semantic-release.
