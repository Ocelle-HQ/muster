# Feature specification — Unified report envelope

**Mission** `unified-report-envelope-01M8PCZ0` · **ID** `01M8PCZ0Z89037JDNFD3R96QPM` · **Type** software-dev · **PR branch** `feat/unified-report-envelope` · **Status** Specification review passed

> Give muster one report envelope.

A CLI user can request a portable JSON side file for a layer verdict. A downstream consumer can read its schema version, totals, rules and evidence without interpreting each CLI’s private result format. Existing users must receive the same stdout, stderr and process status. M10 is wave 1 of epic #91. M11, M12, M14 and M15 consume the frozen envelope; M13 consumes the released schema and fixtures from another repository. [Mission issue #92](https://github.com/Ocelle-HQ/muster/issues/92)

## Scope and current baseline

The twelve command groups below, including their static and behavioral variants, define coverage. Resolve, Markdown, merge/aggregation, JUnit, SARIF, action integration, new graders, severity changes and new source-location collection belong outside M10. Keep human formatter functions intact. The privacy contract applies to the new side file. Track any outstanding legacy JSON endpoint disclosure independently against #90 after checking current behavior.

The issue’s 21 historical expressions at 19 logical sites form the minimum comparison inventory. #58 and #59 have shipped. Discover the corresponding current branches and any additional verdict emit paths on the actual base, including recording/replay behavior where applicable. Pin original bytes from the untouched baseline before product edits. #109 overlaps discrimination-control work; preserve its tests and assertions, coordinate any shared files and repeat compatibility checks on the combined base if it lands. Historical source line numbers below identify the author’s observations.

## Functional requirements and constraints

| ID | Statement |
|---|---|
| FR-001 | `schemas/report-v1.json` ships in-repo and is the normative shape of a report. Every emitted report stamps `schemaVersion` **at the top level and nowhere else**, plus a `toolVersion`, so the action can read `schemaVersion` before interpreting anything else (D11). |
| FR-002 | **`report-v1` GENERALISES the two envelope shapes muster already has**, rather than being green-field: `MemoryUtilizationReport` (`src/cli/index.ts:635`) and `SkProfileReport` (`:1823`) are both `{ok, summary, rubricDocPath, exitCode, cases[]}` (skprofile adds `findings[]`). The two newest adapters converged on this independently — it is the house precedent. Decide deliberately whether `exitCode` stays *inside* the report (recommended: yes; it makes the artifact self-describing for M13's `mode: summarize`). |
| FR-003 | `src/core/report/` module: the envelope, the suite/case model, and the evidence union. Envelope construction is pure — no I/O and no clock reads except into the `nondeterministic` object of FR-018. |
| FR-004 | **Suite totals counting rule (D5):** a k-of-n behavioral case is **ONE case** with nested per-run children; a case with n children counts as **1**. Children are evidence, not cases. The portable schema separates cases from their nested evidence; the shipped semantic validator enforces counter arithmetic (BD-001). The canonical in-repo shape to model this on is `CaseVerdict` → `runs[]` → `axes[]` (`src/core/behavioral/types.ts:120`, `:102`). |
| FR-005 | **Explicit counters `{passed, failed, skipped, errored}` at every level.** `errored` is **new**: crosslayer currently computes `failed = total - passed - skipped` with no errored bucket (`src/crosslayer/manifest-runner.ts:592`) despite `CaseResult.error` existing (`:80`). JUnit has a first-class `<error>` distinct from `<failure>`, and a projection that has to recount nested children will disagree with itself. |
| FR-006 | **A run-level `rules[]` table** — `{id, name, shortDescription, helpUri?, layer, defaultLevel}` — with findings referencing it by `ruleId`. muster today repeats `citedRubric`/`source.normative` on every finding. Hoisting makes D4's per-rule grouping *structural*, makes M11's renderer a group-by, and is required by SARIF's `tool.driver.rules[]` indirection. |
| FR-007 | **A normalised `level` enum `error \| warning \| note`**, with a documented per-layer mapping from the four existing severity vocabularies (`error\|warning`, `advisory\|info`, `error\|info`, none). The layer's **native** severity string is retained alongside it in evidence. |
| FR-008 | **A structured `location` object, optional at every level:** `{ uri?, uriBaseId?, region?: {startLine?, startColumn?, endLine?, endColumn?}, logicalPath? }`. **`logicalPath` is where `composition.extends[1]` / `metadata.count` / `"profile-id"` go — do NOT overload `uri` with them.** That overloading is exactly the mistake `Violation.path` makes today (`src/core/report.ts:18` documents it as a *config* path). |
| FR-009 | **A stable per-finding `fingerprint`** (or the documented inputs to compute one). Cheap now, near-impossible to retrofit without churning every consumer's alert history. |
| FR-010 | `--report <dir>`, `--report-format <list>`, `--report-include-transcripts`, `--report-include-timing` on every in-scope layer command. `--report-format` accepts `json` only in this mission; downstream missions extend the enum. **Registering a format this mission cannot emit is forbidden — no lying flags.** |
| FR-011 | **Deterministic filenames** in the report dir, derived from layer + command + input identity; two runs write the same filename. The rule is documented, because M12's report-dir convention and M13's artifact upload both depend on it. |
| FR-012 | `--report` never changes stdout **or stderr**. With `--report`, output on both streams is byte-identical to a run without it. The report is a **side file**, not a replacement surface. |
| FR-013 | **Shared evidence sub-structures are a first-class deliverable (D14).** The union is per-layer, but variants are composed from a small designed set: the FR-008 location, the FR-014 run group, the FR-006 rule reference, a measurement/threshold, and a violation/finding shape. Union × 4 formats is the expensive combination; these are what keep the renderer near "4 shapes" instead of "9 × 4". |
| FR-014 | **`runGroups[]` is labeled, optional and additive (D15):** `baseline \| composed \| adversarial`, using the shared group shape. Preserve observed trials or native aggregates, report a supported pass rate, and include a threshold only when native grading uses it for those observations. `behave` and `skills` emit a single `composed` group; crosslayer-behavioral emits all three. Layers without groups emit nothing, so the JUnit/SARIF projections get a single "if absent, skip" branch. |
| FR-015 | `docs/rubric/report-evidence-model.md` published with `status: normative` front matter and the house `[NORMATIVE]/[CONVENTION]/[MUSTER-OWN]` source-tagging (precedent: `docs/rubric/memory-utilization-taxonomy.md`, `docs/rubric/sop-rule-taxonomy.md`). It normatively defines the shared sub-structures, labeled run groups, the FR-004 counting rule, the FR-007 level mapping and the location degradation rule. **Downstream missions cite this document, not the TypeScript.** |
| FR-016 | **Every in-scope layer command emits a report** when `--report` is given. Registrations at `src/cli/index.ts:1926` (check), `:1961/1964` (cts), `:1979/1982` (behave), `:2015/2021` (memory), `:2039/2046` (memory-utilization), `:2080/2086` (crosslayer), `:2114/2120` (a2a), `:2148/2154` (heartbeat), `:2173/2179` (skills), `:2205/2211` (sop), `:2235/2241` (tools), `:2267/2275` (skprofile). `resolve` (`:1940`) is out of scope per §4. |
| FR-017 | **The three emit-site special cases are decided explicitly, not by default:** (a) `check --adapter heartbeat` (`src/cli/index.ts:288`) and `check --adapter a2a` (`:302`) are **not `--json`-gated** — they always emit canonical JSON and have no human mode to preserve (recommended: emit a report like any other layer, leave the unconditional canonical JSON untouched); (b) `resolve`'s failure path (`:335`) and `behave run`'s static-gate abort (`:453`) emit to **stderr**, and `:453` then throws `ExecutionError` — the report writer must not assume the emitted artifact went to stdout, and must decide whether an aborted run still writes a report. |
| FR-018 | **A single designated `nondeterministic` sub-object** holding all timing, timestamps, durations and hostnames, **omitted entirely** unless `--report-include-timing` — not scattered optional fields, so the golden-fixture test is "assert key absent" rather than a field-by-field audit. **`SOPSuiteReport.ranAt` must be routed into it**: it is populated with `new Date().toISOString()` at `src/adapters/openclaw-sop/runner.ts:508` and `:652`, which makes `sop run --json` non-deterministic today and is the single concrete blocker to a golden-fixture-safe SOP report. |
| FR-019 | **`check` grouping (D4):** one report case **per rule/section**, violations attached as evidence — not one case per violation. `check` takes a single Soul.md (`src/cli/index.ts:1926-1937`). The grouping key is `ReportViolation.section` (`src/core/report.ts:27`), an RFC-1 citation like `"§8.1"`. |
| FR-020 | **`check` section-less fallback:** `section` is **optional** (`src/core/report.ts:21`, `:27`); coverage is high but not total (`section:` appears 26 times across `src/adapters/rfc1/*.ts` against ~24 violation construction sites). A synthetic `"(unsectioned)"` case is the recommended bucket. This is a **stated schema rule**, not an implementer's guess. See OQ-R1. |
| FR-021 | **Crosslayer parallel evidence channel (D13):** `dispatchCase` (`src/crosslayer/manifest-runner.ts:603`) returns `{ result, evidence }`; `runManifest` collects evidence into a **separate** structure alongside the existing `results` array (`:573`). `CaseResult` (`:80`) and `ManifestRunSummary` (`:95`) are **not modified — no new fields, no widened types** — so the existing public `--json` shape is preserved **without relying on a strip step**. The evidence carries what is dropped at `:326` and `:428`: full `CrossLayerFinding` (`contradiction-lint.ts:57`), `RuleSurvivalResult` (`rule-survival.ts:114`) with its baseline/composed/adversarial `RunResult[]` (`:74`) projected into FR-014 run groups, and `PrecedenceObservation` (`:97`). |
| FR-022 | **Amend the CLI output contract on the record.** `src/cli/output.ts:1-9` currently states normatively: *"Machine output (--json) never passes through this module: the CLI prints core data structures verbatim via JSON.stringify so the §25.1 report, CtsCaseResult[] and CaseVerdict[] shapes stay byte-honest."* An envelope contradicts a documented module contract. **Amend that comment AND `contracts/cli.md`** to record that `--json` keeps that guarantee while `--report` is a new, separately-versioned surface. Reviewers will look for this. |
| FR-023 | **Transcripts OFF by default (D6)** — present only under `--report-include-transcripts`. |
| FR-024 | **Active stripping of endpoint URLs and credentials from reports, even when transcripts are opted in.** `Transcript.baseUrl` is a **required** field (`src/core/behavioral/types.ts:86`, set at `src/core/behavioral/runner.ts:570`) flowing through `RunVerdict.transcript` (`:104`). Off-by-default is **not sufficient**: D6 is a stricter rule than muster's current behaviour, so the report builder must actively strip. Decide explicitly about `model` too. |
| FR-025 | **Packaging.** `package.json` `files` is currently `["dist","src","cts","souls","behave/voice-frontdesk.yaml","examples","README.md","LICENSE","NOTICE"]` — it **omits both `schemas` and `fixtures`**. Without adding them, the published JSON Schema (D11) and the checked-in fixture reports (D12's pinned cross-repo contract) never reach consumers. Add the top-level schemas directory and only the fixtures/report subtree to the npm files whitelist; verify unrelated fixture roots are excluded. |
| FR-026 | Checked-in golden fixture reports for every in-scope layer under `fixtures/report/`, regenerable by a documented command. Per D12 these are the pinned cross-repo contract consumed by M13 (garrison-hq/muster-action#4), whose tests render them and therefore need no muster install. |
| C-001 | **Existing `--json` output does not change by one byte** on any layer (D7). **Note: no byte-level guarantee exists today** — `src/crosslayer/manifest-runner.ts:568` is only a *comment*, and the existing crosslayer tests are field-wise. **This mission must CREATE the golden byte tests.** |
| C-002 | Exit-code contract unchanged: 0 pass/skip, 1 conformance failure, 2 execution error. Report writing never changes an exit code; a report-write failure is reported on stderr and never masks a conformance result. |
| C-003 | Reports byte-stable across runs by default (D10). No `Date.now()` outside FR-018, no `readdir` order dependence, no absolute paths, no locale-dependent formatting. Reuse `src/core/canonical-json.ts` (RFC 8785) for key-order stability rather than reinventing it. |
| C-004 | Existing invariants stay green: NI-001 (secret scan, extended over `fixtures/report/`), NI-002, NI-003 (network confined to the core client). |
| C-005 | No new network access. Report emission is pure local file I/O. |
| C-006 | `schemas/` is a **new top-level directory** per D11. Note adapter schemas today live in-tree (`src/adapters/rfc1/schema.json`, `src/adapters/skills/schema.ts`) — confirm placement against house preference before committing to the path. |
| C-007 | **`muster memory run` has no case identity at all** — `AdapterResult` (`src/adapters/memory/index.ts:115`) is `{ok, summary, findings[], lintReports[]}` with findings keyed by `factId`. Either synthesize cases or accept it as a findings-only layer with one synthetic case so counters stay honest. Decide explicitly (OQ-R6); do not invent cases silently. |

## Resolved reporting behavior

- Retain exitCode in the envelope. For RFC-1 check, group section-less violations under one `(unsectioned)` case per checked input. For memory use one synthetic case carrying its native findings and derive the case outcome from the actual adapter result.
- Heartbeat and A2A check always keep their canonical output and also write the requested side file. A behave static-gate abort writes an errored report carrying its execution-error exit code while preserving its existing stderr and thrown error. Resolve keeps its existing failure stream and has no report options.
- Omit the model identifier from report projections by default and with either opt-in. Project only the specified evidence fields. Strip endpoint and credential values recursively, including opted-in transcripts or nested evidence. Preserve normative help links and relative source locations where supplied. A location lacking a verified file, line or column omits the corresponding field.
- FR-012 applies when a side file can be written. On report-write failure C-002 permits a diagnostic on stderr and retains the underlying command exit code and stdout. Use the new top-level schemas/report-v1.json path and ship fixtures/report with it.
- The fixture validator must reject mismatched totals and dangling rule IDs. Ship the standard schema and semantic validator together, document how consumers invoke both, and prove rejection of negative fixtures; a descriptive comment alone does not enforce a constraint.

### Baseline and negative-control harness

SC-004 captures the raw stdout bytes, stderr bytes and numeric exit status from the untouched product base for each command/mode below. Compare both candidate invocations (with and without the side file) against the saved triples. Use identical frozen clocks, deterministic offline clients, input paths and environment for all three invocations. Preserve newlines, field order, legacy timestamps, warnings and empty streams verbatim. Verify baselines by running the harness before the first product edit.

| Commands | Current branches to pin |
| --- | --- |
| check, resolve | RFC-1 human/JSON and unconditional A2A/heartbeat canonical output; resolve success formats and stderr failure, with report-option rejection tested separately. |
| cts, behave | Filtered/pass/fail CTS; behave static-gate abort; live and record bare verdicts, replay wrapped verdicts, stale replay exit 1, all-error live result then stderr and exit 2. Preserve cassette side effects. |
| memory, memory-utilization, skprofile, tools | Existing aggregate JSON/human outputs and statuses, including memory findings without native case identity. |
| crosslayer | Static-only, linked and missing-endpoint fallback including stderr. Capture evidence from the single execution. |
| heartbeat, a2a | Heartbeat lint/behavior/skip; A2A static, behavioral skip, graded and all-error fatal paths, both stream modes. |
| skills, sop | Skills static/behavioral, skip/error; SOP legacy ranAt and retained judge reasons. |
| Shared paths | Endpoint alias-only, canonical plus alias and offline eligibility, existing alias warnings and final execution-error handler. Report emission reuses the resolved result. |

SC-007 independently varies two controlled clocks across otherwise identical commands in separate temporary roots. Default report bytes and filenames must match. With timing enabled, the SOP control must record the different clock values inside the designated object. Static fixtures with no measured timing may yield identical bytes with that flag. For every fixture, removing only the designated object must leave equal reports under both clocks. Canonical JSON uses UTF-8 with no BOM and no trailing newline. Sort unordered arrays by documented stable identities with deterministic tie-breakers; preserve semantically ordered turns, run positions and evidence sequences. Document filename collision handling for same-basename inputs. Fingerprints and filenames exclude working-directory prefixes, secrets, clocks and locale.

For SC-004/005, temporarily widen the typed CaseResult AND populate the new field on an actually emitted result. Require both compile-time exact-field-set failure and a legacy-byte mismatch against the unmodified baseline. Restore the mutation. For SC-008 exercise all four combinations of timing and transcript switches. Use distinct synthetic values for the hostname, complete endpoint URL and credential; plant them in structured fields, nested diagnostics and free text. Search the entire serialized file for each marker, including when timing permits unrelated host metadata. Verify useful permitted evidence survives. A disabled redactor must make the control fail.

WP01 must document native severity absence explicitly: retain a supplied native value and omit the native field when none exists; provide the normalized level via the published layer mapping. Define outcome precedence, counted population, rate units, numerator/denominator and zero-observation semantics in the rubric. For skills, distinguish actually retained individual observations from aggregate counts. Map its single composed group using only measured evidence, with explicit representation for aggregate-only data and unavailable runs/rates/thresholds; no invented trial, score or threshold. Freeze this mapping with the other layers at AC-9.

**BD-001 — Portable two-stage validation.** In Decision Moment `01M8PD35F3GJXQFSCT4BAF29SW`, the operator approved portable standard JSON Schema for structural validation plus a shipped semantic validator for counter arithmetic and run-level rule-reference integrity. Consumer documentation and fixture acceptance exercise both stages. Include structurally valid negative fixtures that fail semantic validation for each invariant.

## Nonfunctional requirements

| ID | Observable requirement |
| --- | --- |
| NFR-001 | Repeat runs with the same input produce identical canonical bytes and filename, including SOP. With timing enabled only the designated object may vary (FR-011, FR-018, C-003). |
| NFR-002 | Report generation runs locally after installation, omits transcripts by default, and prevents endpoint and credential disclosure with either opt-in (FR-023, FR-024, C-004, C-005). |
| NFR-003 | Downstream tools can consume the published versioned schema, source-tagged rubric and regenerable fixtures independently of internal TypeScript types (FR-001, FR-015, FR-025, FR-026). |

## Success criteria

The issue’s acceptance criteria are retained under matching SC identifiers. For AC-4 use deterministic fixtures and controlled clocks/clients to capture legacy bytes verbatim, including historically volatile fields, without normalizing the output under test.

- **SC-001** / AC-1 (FR-001, FR-004): `schemas/report-v1.json` exists; every valid fixture passes the standard schema and semantic validator (Vitest); a fixture whose k-of-n case has n children asserts `total` counts it as **1**, and the semantic validator rejects a structurally valid report whose totals count children as cases.
- **SC-002** / AC-2 (FR-002): a documented mapping shows `MemoryUtilizationReport` (`src/cli/index.ts:635`) and `SkProfileReport` (`:1823`) as instances of `report-v1`, field by field, with every divergence justified in writing.
- **SC-003** / AC-3 (FR-010, FR-016): `muster <cmd> --report <tmpdir>` writes a report for all 12 in-scope command groups (vitest, table-driven); `muster resolve --report <dir>` is rejected or not offered; no command accepts `--report-format md|junit|sarif`.
- **SC-004** / AC-4 (C-001 — **the contract test that does not exist today**): for every one of the 21 emit expressions, stdout/stderr is **byte-identical** to golden output captured before this mission's first commit, with and without `--report`. A byte comparison, not a deep-equal.
- **SC-005** / AC-5 (FR-021): `CaseResult` and `ManifestRunSummary` are structurally unchanged — a type-level test pins their field sets so a future field addition fails the build rather than silently moving the public shape.
- **SC-006** / AC-6 (FR-014, FR-021): a crosslayer-behavioral fixture with observed adversarial trials emits all three labeled groups. Verify their observed trials and rates, and the applicable native thresholds for baseline and composed grading. The composed-context adversarial group omits `threshold`; the SOP-alone attribution comparison against 1 remains a separate decision. The fixture preserves that attribution and carries full `CrossLayerFinding` / `RuleSurvivalResult` / `PrecedenceObservation` that are dropped at `:326`/`:428` today; a `behave` and a `skills` fixture each emit exactly one `composed` group.
- **SC-007** / AC-7 (FR-018, C-003): two consecutive runs of every fixture-producing command are byte-identical — **including `muster sop run`**, which is non-deterministic today via `ranAt`. Repeated with `--report-include-timing` to confirm the `nondeterministic` object is the only source of variation, asserted as "key absent" without it.
- **SC-008** / AC-8 (FR-024, C-004): with `--report-include-transcripts` against a mocked endpoint whose base URL and API key are synthetic sentinels, **neither sentinel appears anywhere in the report**. NI-001 green over `fixtures/report/`.
- **SC-009** / AC-9 (FR-013 — **the "9 × 4 guard"**): `docs/rubric/report-evidence-model.md` contains a table mapping **every** per-layer evidence variant to the shared sub-structures it is composed from; any variant introducing a bespoke sub-structure carries a **written justification**. This is D14's acceptance gate and the reason WP01 is gated.
- **SC-010** / AC-10 (FR-019, FR-020): a `check` fixture with violations spanning multiple `section` values **plus at least one with no `section`** produces one case per section plus the documented fallback case; violations appear as evidence, never as cases.
- **SC-011** / AC-11 (FR-006, FR-007): every finding references a `ruleId` present in the run-level `rules[]` table (semantic validator enforces membership and rejects a structurally valid dangling reference); every finding carries a normalised `level` and retains its native severity string when supplied.
- **SC-012** / AC-12 (FR-022): `src/cli/output.ts:1-9` and `contracts/cli.md` are amended in the same PR that introduces the envelope; review checklist item.
- **SC-013** / AC-13 (FR-025): `npm pack` output contains `schemas/` and `fixtures/report/` (asserted in a test or a release check, not by inspection).
- **SC-014** / AC-14 (FR-026): `fixtures/report/` contains a JSON report for every in-scope layer, all schema-valid, all regenerable by a documented command.
- **SC-015** / AC-15 (FR-015): the rubric ships with `status: normative` front matter matching house style.
- **SC-016** / AC-16: `pnpm test` and the SonarCloud gate green; NI-001/NI-002/NI-003 green.

## Discrimination controls

No grader is introduced, so BRIEF constraint 6's discrimination-control requirement does not apply in
its usual form (house precedent: muster#60 records `N/A — no grader introduced (the constraint applies
to graders, BRIEF constraint 6)`). The equivalent honesty controls for a reporting surface are three
rigged artefacts that **must fail** if the corresponding assertion is weakened:

1. **Determinism control** — `fixtures/report/control/` carries an input whose natural serialization
   would embed a timestamp (the SOP `ranAt` path is the live example). If the FR-018 routing is
   removed, **AC-7 must fail**.
2. **Public-shape control** — a test that deliberately widens `CaseResult` must break **AC-4 and
   AC-5**. This one matters most: there is no byte guarantee today, so without it a `--json`
   regression is silent.
3. **Credential control** — a transcript fixture carrying synthetic base-URL and API-key sentinels.
   If FR-024's stripping is removed, **AC-8 must fail**.

Why they must fail: a determinism test that passes without the scrubbing, a shape test that passes
after a field is added, or a secret test that passes with the stripping removed are each
indistinguishable from no test at all.

**WP04 review erratum.** The returned adversarial trials come from the composed context. The runner applies its comparison against 1 only to a separate SOP-alone trial set before returning the attribution boolean. [WP04 review cycle 1, finding 3](tasks/WP04-behavioral-evidence/review-cycle-1.md) · [Native runAdversarialProbe](../../src/crosslayer/rule-survival.ts#L498-L528)

## Normative references

- FR-001..015 → `docs/rubric/report-evidence-model.md` (`[MUSTER-OWN]`, published by this mission) — the citation target for all downstream report missions.
- FR-001 → `schemas/report-v1.json` as the machine-normative form; `schemaVersion` is the handle M13's gate reads.
- FR-006, FR-008 → SARIF's `tool.driver.rules[]` + `results[].ruleId` indirection and `physicalLocation`/`region` model, cited as `[CONVENTION]` prior art (M15 depends on both being present).
- FR-002 → `MemoryUtilizationReport` (`src/cli/index.ts:635`) and `SkProfileReport` (`:1823`) as the in-house `[CONVENTION]` precedent.
- C-003 → `src/core/canonical-json.ts` (RFC 8785, RFC-1 Appendix F.2).
- FR-022 → `src/cli/output.ts:1-9` and `contracts/cli.md` as the documented contract being amended.

## Design gate and delivery boundary

WP01 freezes the evidence sub-structures, schema, rubric, reference mappings and AC-9 composition table under review. WP02–WP05 follow this accepted gate in one dependent lane because CLI registration and emitters share files. Respect the existing core-to-adapter import boundary. If a layer cannot be represented, return to the gate and escalate to #91. If a split is necessary, core and layer coverage ship in the same release; expose flags only on commands that write their promised format. Consumers adopt the released contract after the freeze.

The scope’s historical cross-reference to FR-020 for redaction means FR-024. FR-020 covers the section-less fallback. The schema may describe optional region components for future evidence; emit only coordinates actually observed today.
