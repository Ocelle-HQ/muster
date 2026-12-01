---
version: "1.0.0"
date: "2026-11-30"
status: "normative"
---

# Report v1 evidence model

[MUSTER-OWN] This contract governs JSON report side files. The root identifies the contract with the string `schemaVersion: "1"`. The producing package version is `toolVersion`. `command` identifies the command and `inputId` is the portable identity of its input. `ok`, `summary`, and `exitCode` carry the native invocation decision. For example, a failed diagnostic case and a fatal invocation can have different exit codes. Report consumers must preserve that distinction.

## Validation

[NORMATIVE] The published `schemas/report-v1.json` uses JSON Schema Draft 7 and has the absolute ID `https://ocelle-hq.github.io/muster/schemas/report-v1.json`. The shipped validator loads its installed copy without resolving the ID over the network. Closed objects and alternatives constrain structure, including the structural separation between cases and trial evidence. Relational validation checks exclusive outcome counts at every case aggregation boundary, unique rule IDs, references from all findings, and run group labels. Both stages must pass. Consumers can use a stock Draft 7 validator for structure; the package's public function runs both stages in order. An invalid structure prevents semantic traversal. Diagnostics include the stage and an RFC 6901 instance path.

With version 2.0.0, use the public report entry points shown below.
Earlier `@garrison-hq/muster` installations use
`@garrison-hq/muster/dist/core/report/index.js` for validation.

```js
// TypeScript: import type { ReportV1 } from "@ocelle/muster/report/types";
// Standalone schema: import.meta.resolve("@ocelle/muster/schemas/report-v1.json")
import { validateReport, loadReportSchema } from "@ocelle/muster/report/validate";
import { readFileSync } from "node:fs";

const schema = loadReportSchema(); // The installed schemas/report-v1.json
const report = JSON.parse(readFileSync(process.argv[2], "utf8"));
const { valid, issues } = validateReport(report);
if (!valid) throw new Error(JSON.stringify(issues));
```

## Outcomes, counts and observations

[MUSTER-OWN] A suite owns an ordered list of top-level cases. A case has one status and one-hot counts: its total is one and exactly one outcome bucket is one. For a suite, each bucket counts its cases of that status. For a report, each bucket sums the corresponding suite buckets. At each boundary total equals passed + failed + skipped + errored. Empty suites and reports have zero counts throughout. Findings, observations, axes, runs and run groups never increment those counts.

Use native decisions: a case-level execution error is errored, an explicit skip is skipped, an ordinary negative decision is failed, and a completed positive decision is passed, in that priority order. A nested error alone does not turn a completed native k-of-n decision into a case-level execution error. Each observed trial carries its own status. Preserve useful failure messages after privacy projection. Severity does not replace the native case decision.

An observed group carries its ordered trials. Group pass rates are fractions in [0,1] of passed trials among attempted trials, including errored attempts in the denominator. Explicit skips are excluded. Preserve a measured native zero-denominator convention when supplied; otherwise omit the rate when the denominator is zero. Never replace a missing observation with a score of zero. Thresholds preserve native units: count (required passing runs), fraction, or another explicitly named native unit. Each threshold measurement supplies its name, value and unit. A threshold is absent when the producer lacks it. Durations, timestamps and host metadata belong solely in the opt-in root `nondeterministic.observations`, keyed by stable subjects. Endpoint identity and credentials remain excluded. Requested model and sampling metadata are available only with explicit report opt-in. Opted-in trial transcripts carry sanitized role/content turns only.

## Evidence composition

[MUSTER-OWN] Every row uses the common finding, rule reference, measurement and location structures when observed. A measurement records its native name and value; optional unit, threshold, passed and subject fields preserve its interpretation and parent identity. Repeated observations preserve their order. These structures describe the evidence available to the report, independently of the format in which it will be rendered.

| Evidence layer | Composition and layer-specific interpretation |
| --- | --- |
| rfc1 | Case findings under native section IDs, with one `(unsectioned)` case per input when needed. Paths identify configuration properties. |
| cts | Case identity and native verdict. Measurements and findings describe check results where supplied. |
| behave | One observed composed group per executed behavioral case. Trials carry axis measurements including native limits, errors and optional sanitized turns. |
| memory | One synthetic case for the native aggregate result. Retain source fact identities in findings or measurement subjects. |
| memory-utilization | Paired outcomes and per-axis observations use trials and measurements; subject identifies the pair, control or axis. Preserve measured lift, contamination, abstention, null rendering and citations where supplied. |
| crosslayer | Contradiction findings retain ordered layer pair, both clauses, type, winner when known and citation. Survival evidence retains its rule, probe, configuration, verdict, optional attribution and declared-versus-observed precedence. These fields are needed to explain the native cross-layer decision. The case ID identifies its native survival case. Baseline, composed and adversarial groups occur in that order. An unexecuted adversarial arm is explicitly unavailable and carries no runs, rate or threshold. |
| a2a | Static findings or behavioral trials and measured outcomes, including skip and failure information. |
| heartbeat | Static action findings with native physical coordinates when available, or measured behavioral trials. On a transport exception, the native runner records a failed trial and discards the exception details. The report preserves that status. |
| skills | Static findings; an executed behavioral case has one composed group. If individual runs were discarded, use an aggregate group containing observed axis/query measurements, total/trigger/error counts, native trigger rates and thresholds with their axis identified in subject. Trigger rate is triggers divided by the native observation denominator; it is distinct from a group pass rate. Leave absent aggregate pass rate and threshold omitted. |
| sop | Probe trials with grade measurements, preserving swap position/grade identity in subject; retain sanitized diagnostics, including native judge reasons. |
| tools | Findings and selection/control trials with their measured outcomes. |
| skprofile | Whole-graph suite findings and case-local findings retain native profile identity. |
| claude-subagent, cursor-rules | Reserved common static evidence shapes. |

[MUSTER-OWN] Optional structured locations can identify the report input, suite, case, evidence, rule, finding, group, trial or individual measurement. Locations degrade by available information. `logicalPath` identifies a configuration property such as `metadata.count`. `uri` identifies an observed portable source file and `uriBaseId` its documented root. A region includes only observed 1-based lines or columns. Omit unavailable components. A rule table entry contains stable ID, name, short description, layer, default level and an optional normative help URI. All references resolve to exactly one entry. An emitted finding has a normalized level and message plus its stable fingerprint. Preserve any native severity string; omit it when the source has none. For RFC-1, A2A, crosslayer, skills, SOP and skprofile, map native error to error and warning to warning. Across all layers, advisory maps to warning and info to note, including heartbeat. For sources with no native severity, map a conformance failure or execution error to error, and an informational or successful observation to note. Preserve the native case decision independently.

[CONVENTION] The rule catalog and logical/physical location distinction follow SARIF 2.1.0's rule and result model. Fingerprint a canonical tuple of the layer, stable rule identity, portable source/logical location and stable native discriminator. Exclude translated messages, credentials, host paths and time. Order unordered collections by their stable identifiers in UTF-16 code-unit order; break otherwise equal keys using canonical projected bytes. Keep meaningful native order for cases in a manifest, observations, turns and findings. Use RFC 8785 canonical JSON, UTF-8 without a BOM or trailing newline. Relative source paths use forward slashes. Identical logical input must produce the same artifact identity across machines.

## Optional origin and execution binding

[MUSTER-OWN] The v1 schema accepts older reports without binding metadata.
Consumers must tolerate missing optional values. A report's optional
`toolName` and existing `toolVersion` describe the package that produced that
envelope. A suite's optional `binding` preserves its originating
`inputId`, `toolName`, `toolVersion` and ordered `artifacts` list, including
when a merger changes the envelope's tool identity.

| Suite binding field | Meaning |
| --- | --- |
| `artifacts` | Exact bytes consumed by the producer, identified by `role`, portable `id` and lowercase SHA-256 `sha256`. Roles are `manifest`, `fixture`, `checked-file`, `cassette` and `rule-pack`. Order triples by role, ID and digest in UTF-16 code-unit order. Collapse identical triples and retain distinct observed byte snapshots. |
| `method`, `executions` | `static`, `live` or `replay`. Give the suite a method when its observed execution is homogeneous. Mixed suites identify observed executions by unique pairs of zero-based `caseIndex` into that suite's ordered case array and `method`, ordered numerically by index and then by method. Case IDs may repeat and are independent of these references. A case skipped before dispatch has no entry. |
| `cassetteSha256` | Optional on replay executions. SHA-256 of canonical UTF-8 JSON over sorted pairs of logical filename and raw file SHA-256 for the tape files actually read, including the index when read. |
| `models` | With `--report-include-model`, an execution can identify a requested model or known requested sampling for `subject` and `judge`. Sampling can contain finite numeric `temperature` and `topP` and a safe-integer `seed`. Order by role and then by canonical JSON and collapse identical observations. Replay can carry recorded requested model provenance. Apply the same privacy policy to all emitted fields. |
| `ruleRevisions` | One entry per known originating rule, sorted by `ruleId` and resolving to the unchanged catalog. A revision carries at least one of `specVersion`, `rubricSha256`, `schemaSha256` and `rulePackSha256`. |

A case may carry a reason when skipped or errored. Findings may carry a
`baselineState` of `new`, `unchanged`, `updated` or `absent`, and an optional
suppression with `owner`, `reason` and a calendar-date `expires`.
`waivedFindings` is separate from case outcomes. With counts known for all
suites, the report-level value sums those counts. Old reports can omit these
fields, and merging does not manufacture origin, baseline or waiver facts.

An explicit static finding policy writes `new` or `unchanged` on actionable
findings when a baseline is supplied. An applicable waiver adds suppression
metadata and counts once per visible finding, including a finding also marked
`unchanged`. The report retains the native verdict. The CLI reports and returns
the separate gate result. Merging retains the annotations and the native
verdicts. Sum `waivedFindings` only when all merged suites supply it.

A SARIF consumer can preserve `fingerprint` in a named
`result.partialFingerprints` entry, copy `baselineState`, and represent waiver
metadata as an `external` suppression with reason in `justification` and owner
and expiry in the suppression property bag. Omit suppression `status` unless
there is separate evidence of a workflow decision. [SARIF 2.1.0 §3.27.17, §3.27.23, §3.27.24 and §3.35](https://docs.oasis-open.org/sarif/sarif/v2.1.0/os/sarif-v2.1.0-os.html)

A declarative rule-pack case references its own `rule-pack` catalog entries by
their organization rule IDs. Its catalog description cites the named policy.
The originating suite gives every emitted custom rule a `rulePackSha256`
revision matching the digest of its consumed declaring `rule-pack` artifact.
A built-in catalog entry keeps its existing authority. Reports retain the
unwaived verdict when an explicit rule pack or waiver changes the gate.

## Existing report mappings

| Native field | Memory utilization | Spec Kitty profile |
| --- | --- | --- |
| ok, summary, rubricDocPath, exitCode | Preserve at the root. | Preserve at the root, including exit 2. |
| cases | Each caseId becomes a case ID. Its ok determines the completed status. Native measurements, no-lift rendering, paired outcomes, contamination, scrambled control, all-refuse guard, abstention, cap-of-zero decision and citations become shared observations/measurements. | Each caseId becomes a case ID. The case's organizational findings remain case-local; profileId identifies the native subject when supplied. Derive case status from case-local error findings. |
| findings | Native findings attach to the case and reference the rule table. | The authoritative whole-graph array is preserved as suite findings, alongside the native case organization. Rendering either view must not increase case totals. |
| tool identity and counts | Add versioned producer metadata and derived case counts. | Add versioned producer metadata and derived case counts. |

[NORMATIVE] Machine-readable shape: `schemas/report-v1.json`. [JSON Schema Draft 7](https://json-schema.org/draft-07/), [RFC 6901](https://www.rfc-editor.org/rfc/rfc6901), [RFC 8785](https://www.rfc-editor.org/rfc/rfc8785), [SARIF 2.1.0](https://docs.oasis-open.org/sarif/sarif/v2.1.0/sarif-v2.1.0.html).
