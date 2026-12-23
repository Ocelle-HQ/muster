---
title: CLI reference
description: Every muster command, flag, and exit code, across all seven layers.
---

One binary, `muster`. The persona layer has four commands (`check`, `resolve`,
`cts run`, `behave run`); each other layer has one `run` command. The global
flags and exit codes below apply everywhere.

From a source checkout, replace `muster` with `node dist/cli/index.js`.

## Global flags

| Flag | Default | Meaning |
|------|---------|---------|
| `--mode <strict\|permissive>` | `strict` | Conformance mode. |
| `--json` | off | Machine-readable output on stdout; logs on stderr. |

## Exit codes

| Code | Meaning |
|------|---------|
| `0` | conforming, or all cases passed |
| `1` | violations found, or at least one case failed |
| `2` | execution error (unreadable file, bad manifest, endpoint down) |

## Repository configuration

Use `muster init` from the repository root to discover existing inputs and
write `muster.yaml`. Init can create static CTS, Skills, and Tools manifests.
It preserves existing files and requires no interactive input.

Use `muster run [--config <file>] [--report <directory>]` to run configured
layers sequentially. A complete run saves one JSON report per layer and
`merged.json` in a fresh directory under `.muster/reports/` by default.
Run exits with the highest effective layer status. The merged report retains
native verdicts, including failures accepted by a waiver. With no authorized
endpoint, static work still runs and declared behavioral work is counted as
skipped on supported routes.

## Save a report

Use `--report <dir>` to save a versioned report alongside the usual CLI output.
JSON is the default. Select Markdown, JUnit or SARIF with `--report-format md`,
`--report-format junit` or `--report-format sarif`. Combine unique formats in any order to write siblings with
the same basename.

```sh
muster check examples/soul/Soul.md --report ./reports --report-format json,md
```

The option is available on `check` and on `run` for `cts`, `behave`, `memory`,
`memory-utilization`, `crosslayer`, `a2a`, `heartbeat`, `skills`, `sop`,
`tools`, and `skprofile`. The `resolve` command produces a document and has
no report option. Combine `--json` and `--report` to keep the existing machine
output on stdout while saving separate files.

| Option | Effect |
| --- | --- |
| `--report-format json` | Writes a JSON report. This is the default. |
| `--report-format md` | Writes a Markdown report. |
| `--report-format junit` | Writes a `.junit.xml` test status projection for CI viewers. The JSON envelope retains the full evidence. |
| `--report-format sarif` | Writes a local SARIF 2.1.0 file of static findings. Behavioral and unattributed evidence is excluded with an invocation warning. |
| `--report-format json,md,junit` | Writes the selected siblings, publishing JSON first, then Markdown, then JUnit. |
| `--report-include-model` | With `--report`, includes available requested model and sampling settings for observed subject and judge calls. |
| `--report-include-transcripts` | Includes available sanitized transcript turns. Markdown keeps them collapsed under their trial. JUnit includes plain diagnostic text. |
| `--report-include-timing` | Includes available timing in the JSON `nondeterministic` field and the Markdown timing section. JUnit includes recorded suite timing when available. |

Markdown starts with the verdict, exit code and outcome counts. Within a
suite, errors and failures appear first. A case counts once even if it has
several trials. The rule catalog groups findings and points back to their
original suites and cases. Missing native evidence stays absent. The layer,
command and input identity determine the filename.

A write failure adds a diagnostic on stderr and preserves the command's stdout
and exit code. Muster checks all selected destinations before publishing any
file. If a later publication fails, an earlier published file can remain. Reruns can replace intact reports for the same input
and command. Unrelated or edited files stay in place.

The [JUnit guide](https://github.com/Ocelle-HQ/muster/blob/main/docs/guides/report-junit.md)
describes how trial runs, warnings and grouped evidence appear in the XML.

### Add Markdown to a GitHub Actions job summary

After installing muster, use a fresh report directory. This step appends any
written Markdown even when the conformance check fails, then returns the
check's original status.

```yaml
- name: Check conformance and publish summary
  shell: bash
  run: |
    report_dir=$(mktemp -d "${RUNNER_TEMP}/muster-report.XXXXXX")
    status=0
    muster check examples/soul/Soul.md --report "$report_dir" --report-format md || status=$?
    for report in "$report_dir"/*.md; do
      [ -f "$report" ] || continue
      cat -- "$report" >> "$GITHUB_STEP_SUMMARY"
    done
    exit "$status"
```

### Gate on new static findings

Run an eligible offline check with `--write-baseline <file>` to record its
actionable findings, then use `--baseline <file>` to gate on new findings.
Use `--waivers <file>` for exceptions with an owner, reason and expiry.
Set `--as-of YYYY-MM-DD` to evaluate them on a fixed UTC date.
`--prune-waivers` requires a complete static population and strict mode for
RFC checks. Policy mode rejects live and replay routes.

The command exits with the gate result. A side report retains the native
verdict and makes policy decisions visible on its findings. Merging
reports uses the native verdicts. The
[baselines and waivers guide](https://github.com/Ocelle-HQ/muster/blob/main/docs/guides/baseline-and-waivers.md)
walks through a local example.

### Apply a declarative rule pack

Use `muster check AGENTS.md --adapter markdown --rule-pack rules.yaml` for
a Markdown file. This adapter keeps the checked document within the
project root, independent of `MUSTER_SOUL_ROOT`. The default RFC adapter
runs applicable pack rules alongside its native check. A strict RFC override that lowers an error needs
an active waiver for every affected finding. Reports retain the unwaived
verdict and identify the loaded policy revision.

The [rule pack guide](https://github.com/Ocelle-HQ/muster/blob/main/docs/guides/declarative-rule-packs.md)
shows an offline example and the supported matchers.

### Validate a JSON report

JSON consumers can read the root `schemaVersion` (currently `"1"`),
`toolVersion` and `exitCode`. The installed package provides
`schemas/report-v1.json` for structural validation. Its `validateReport`
function also checks totals and rule references.

With version 2.0.0, use the public report entry points shown below.
Earlier `@garrison-hq/muster` installations use
`@garrison-hq/muster/dist/core/report/index.js` for validation.

```js
import { readFileSync } from "node:fs";
import { validateReport } from "@ocelle/muster/report/validate";

const report = JSON.parse(readFileSync(process.argv[2], "utf8"));
const { valid, issues } = validateReport(report);
if (!valid) throw new Error(JSON.stringify(issues));
```

## Compare saved JSON reports

Run `muster report diff <base> <head>` on two local report-v1 files, report directories, or one of each. Use `--json` for structured output and `--fail-on-inconclusive` for a strict gate. A comparable new static finding exits 1. The strict gate also exits 1 for inconclusive evidence. Invalid inputs exit 2. The command needs no provider or credentials.

The comparison aligns original suite and case identities. For matched Tools schedules or same-cassette Behave repeats, paired counts, McNemar mid-p and a Tango interval describe the saved observations. Current reports cannot establish independent stimuli for a confirmed behavioral direction or power estimate.

```sh
muster report diff ./reports/baseline ./reports/revision --json
```

## Merge JSON reports

Use `muster report merge <dir>` after all steps in a CI run have finished writing
their reports. The command reads regular JSON files directly inside the directory
and combines their cases, rule definitions and verdicts into one report-v1 file.

```sh
muster report merge ./reports --report-format json > ./combined.json
```

JSON is the default merge format. Redirect stdout outside the input
directory. To keep the result alongside its inputs, use
`muster report merge ./reports --output stack.json`. This leaves stdout empty.
Use the same output name on reruns so the previous result is excluded. An
existing destination must be a valid prior merge with a single filesystem link.

For CI viewers, select the write-only JUnit status projection. It preserves case
outcomes and suite counters and carries selected diagnostics as text. Use the
JSON envelope for the full evidence.

```sh
muster report merge ./reports --report-format junit > ./combined.junit.xml
muster report merge ./reports --report-format junit --report ./ci-artifacts
muster report merge ./reports --report-format junit --output stack.junit.xml
```

With `--report`, Muster derives the filename from the merged input digest.
The directory can be separate from the input directory. Use `--output` for a
specific direct-child filename in the input directory instead. Both file modes
leave stdout empty and refuse to replace an existing XML file. Choose one file
mode per invocation. Without either flag, JUnit goes to stdout. The merge
command reads only JSON input reports.

For static alerts, use `muster report merge ./reports --report-format sarif`.
The merged projection goes to stdout. Use `--report ./ci-artifacts` for a side
file or `--output stack.sarif` for a direct child of the input directory.
A green run can have an empty result list. Keep the step summary and JSON
envelope for outcomes and evidence. The [SARIF guide](https://github.com/Ocelle-HQ/muster/blob/dev/docs/guides/report-sarif.md)
lists the locations available for each layer and explains baseline and waiver metadata.

From a source checkout, regenerate the JUnit fixtures with
`pnpm exec tsx scripts/generate-report-junit.mts`.

Use a trusted directory with stable ancestors and completed inputs. Discovery
skips symlinks and subdirectories. The result carries forward evidence already
present in its sources, including any saved transcripts. Apply the same access
and sharing controls to the combined report as to its inputs.

Exit 0 indicates a passing result, and exit 1 indicates a conformance failure.
Exit 2 can also accompany a valid report when a source recorded an execution
error, even with zero cases. Input validation or a publication failure before output returns 2 and writes a
diagnostic to stderr. If cleanup fails after publication, Muster reports the
cleanup warning and preserves the published output and merged verdict.

## Persona (Soul.md)

For RFC-1 `check` and `resolve`, the working directory bounds both the
positional document and recursive composition inputs. The host can set an
absolute `MUSTER_SOUL_ROOT` to choose a different trusted directory. Relative
arguments still resolve from the working directory. Contained aliases resolve
through their canonical paths. `--restrict-refs [dir]` can only narrow
reference loading. [Reference resolution](/muster/guides/reference-resolution/)

### `muster check <soul.md>`

Static conformance of one document. Emits a §25.1 report. Never touches the
network.

```sh
muster check examples/soul/Soul.md
muster check examples/soul/Soul.md --json --mode permissive
muster check examples/soul/Soul.md --profile concise --state cold_strict
```

Options: `--profile <name>`, `--state <name>`, `--restrict-refs [dir]` (confine
§7.2 reference loading; see
[Reference resolution](/muster/guides/reference-resolution/)), and
`--adapter <rfc1|heartbeat|a2a>` to statically lint a heartbeat or A2A file
instead of a Soul.md.

### `muster resolve <soul.md>`

Prints the effective configuration after full §7.5 resolution.

```sh
muster resolve examples/soul/Soul.md --output-format canonical-json
```

Options: `--profile`, `--state`, `--restrict-refs [dir]`, and
`--output-format <canonical-json|json|yaml>` (default `canonical-json`, the
byte-stable RFC 8785 form CTS-1 compares against).

Use `--explain <key.path>` to print one scalar (including null) or list and
the ordered assignments that determined it. Use case-sensitive dotted mapping
keys. Each key starts with an ASCII letter or underscore and may also contain
digits and hyphens. The declaration roots `profiles`, `profile_overrides`,
and `state` are reserved. The output shows the applied profile and state and
marks the winning assignment with its authored file and YAML path.

```sh
muster resolve examples/resolve-field-provenance/Soul.md --profile chat --explain voice.verbosity
```

The explanation is human-readable. Combining `--explain` with an explicit
`--output-format` or global `--json` is a usage error.

After successful resolution, a scalar or whole list, including an explicit
`null` scalar, produces an explanation on stdout and exits with status 0.
Lookup failures leave stdout empty, write the diagnostic to stderr, and exit
with status 1.

| Diagnostic | Meaning |
| --- | --- |
| `missing field` | The path is absent and has no earlier leaf assignment to report. |
| `unsupported field` with `mapping` or `list traversal` | The path selects a mapping or tries to descend through a list. |
| `unsupported reserved field` | The path selects a reserved root or any of its descendants. |
| `absent; no winning leaf` | A later assignment replaced an ancestor and removed a previously assigned leaf. The diagnostic includes the assignment history and the replacing ancestor's source and value. |
| `unsupported nonfinite value` | A value the explanation would display contains Infinity, negative Infinity, or NaN. The diagnostic identifies its authored source. |

### `muster cts run <manifest.yaml>`

Runs a CTS-1 fixture suite (Appendix F manifest). Reports per-case PASS/FAIL and
an aggregate.

```sh
muster cts run examples/cts/manifest.yaml
muster cts run examples/cts/manifest.yaml --filter 'merge_*'
```

Options: `--filter <glob>` (matches case ids).

### `muster behave run <manifest.yaml>`

Behavioral conformance against an OpenAI-compatible endpoint. Emits per-case
verdicts, with full transcripts under `--json`.

```sh
muster behave run examples/behave/manifest.yaml
muster behave run examples/behave/manifest.yaml \
  --base-url https://integrate.api.nvidia.com/v1 \
  --model meta/llama-3.1-8b-instruct --runs 3
```

Options: `--base-url <url>`, `--model <name>`, `--temperature <t>`,
`--runs <n>`. The API key comes only from `MUSTER_API_KEY` (fallback
`OPENAI_API_KEY`). There is deliberately no key flag.

## Adapter layers

Each adapter layer has a single `run` command that takes a manifest. Static
cases always run offline. Live behavioral runs use the configured endpoint.
Commands with cassette support can replay recorded exchanges offline. See
[The layers](/muster/reference/layers/) for what each adapter checks.

### `muster skills run <manifest.yaml>`

Lints `SKILL.md` front matter, layout, and bundled-file safety. Runs
trigger-routing conformance with a configured endpoint or a
[cassette replay](#cassette-options-for-skills-and-heartbeat).

A static case passes when the lint outcome matches `expectations.ok` and each
entry in `expectations.violations` matches the path and severity of one actual
finding. Extra findings are allowed. Omit the list or use an empty list to
check only `expectations.ok`.

A discrimination-control case passes when its raw verdict fails with
observed runs on both axes, zero run errors, and a valid should-trigger rate
below its threshold. Stale replay exchanges fail the control. Human totals,
JSON `passed` and the exit code use the control outcome. The raw grader
verdict and discrimination check remain available in `graderRawPassed` and
`controlDiscriminated` for graded controls. The axis details are preserved.
[Recorded finding RG-001](/muster/rubric/recorded-gaps/)

```sh
muster skills run examples/skills/manifest.yaml
```

For a non-control behavioral case, add an ordered `distractorTools` list
alongside `skillDir` and `querySetPath` to offer competing descriptions.

```yaml
distractorTools:
  - name: trip-planner
    description: Suggest itineraries and packing lists for a trip.
```

Names must be 1–64 ASCII letters, digits, underscores or hyphens. Each
description must contain non-whitespace text. Names must be unique regardless
of case and distinct from the target and `rigged-impossible-control`. A target
using that reserved name cannot opt in.

The skill under test stays first in the tool list. On should-trigger queries,
only selecting that skill counts toward its rate. On near-miss queries, an
accidental target selection counts as a false positive; other selections and
abstentions both count as target non-selections. Record a compatible cassette
after changing the offered tools or their order. Use `skills compare` to see
which competitor was selected and `skills diff` to compare revisions.

### `muster skills compare <manifest.yaml>`

Offer each candidate skill to the configured endpoint for each labeled query. The command prints observed routes, errors, and confusion pairs. Add `--json` for versioned per-attempt evidence. Run the bundled `examples/skills-compare/scripted.mjs` with Node for a credential-free example. [Comparison rubric and JSON contract](https://github.com/Ocelle-HQ/muster/blob/main/docs/rubric/skills-compare.md)

### `muster skills diff <baseline.json> <revision.json>`

Compare completed version 1 reports saved by `skills compare --json` offline. From the bundled `examples/skills-diff` directory, run:

```sh
muster skills diff saved/baseline-tuning.json saved/revision-tuning.json --splits tuning-splits.json
```

Add `--json` for structured output. The optional split file contains an array of entries such as `{"id":"outbound","split":"tuning"}`. Assign `tuning` or `held-out` once per known ID. Omitted IDs default to unassigned. A valid diff exits 0, including regressions and exclusions. Invalid input exits 2. Scored groups divide hits by scheduled repeats. Ambiguous rows retain their observations. Review exclusion reasons when either endpoint identity is indeterminate. The worked example covers the capture commands, grading exits and freeze checkpoint. [Shipping direction walkthrough](https://github.com/Ocelle-HQ/muster/blob/main/examples/skills-diff/README.md)

### `muster sop run <manifest.yaml>`

Lints an `AGENTS.md` SOP for rule-text presence, precedence, and tool drift.
Compliance and adversarial probes can use a configured endpoint or a saved
cassette. The adapter is named `openclaw-sop` internally.

Without `MUSTER_ENDPOINT`, its deprecated alias `MUSTER_BASE_URL`, or a
cassette replay, probes that attempt to run fail and the command exits 1.
Static lint still runs. Use a manifest without probes for a static-only check.

```sh
muster sop run examples/sop/manifest.yaml
```

From a built source checkout, replay the included probes and judge votes without
a provider connection, model setting, or credentials:

```sh
node dist/cli/index.js sop run fixtures/cassettes/sop/manifest.yaml --cassette fixtures/cassettes/sop/recording --replay --json
```

To record, set `MUSTER_ENDPOINT` and `MUSTER_MODEL` for your provider and use
`--cassette ./local-sop --record`. Supply exactly one cassette mode. Replay
uses the recorded count for each rule/probe pair. During recording, `--runs N`
overrides the manifest count for every selected probe. During replay, it must
match each known indexed count. A stale or missing exchange fails the affected
case (exit 1), even if its remaining judge votes reach quorum. A conflicting
count or corrupt metadata exits 2.

In `--json` reports, judge grades may include a `reason` with the judge's
reply, an error message, or an explanation when the judge was skipped. These
diagnostics can contain sensitive text from prompts, transcripts, or provider
responses. Review and redact sensitive content before sharing saved reports.

### `muster tools run <manifest.json>`

Lints a `TOOLS.md` manifest and checks it against an environment descriptor; runs
tool-selection probes when an endpoint variable is set. A case may set
`expect: "fail"` for a negative test.

```sh
muster tools run examples/tools/manifest.json
```

#### Offline MCP descriptor checks and pins

Set `mcp: {}` on a tools manifest case with `envDescriptorPath` to validate its
local MCP descriptor. Add `mcp.pinPath` to compare against an approved pin.
Relative descriptor and pin paths resolve from the manifest directory. Keep
selection scenarios out of that case.

```sh
muster tools pin examples/tools/mcp/baseline-tools.json --out proposed.pin.json
muster tools run examples/tools/mcp/manifest.yaml --report reports
```

Generate each proposed pin at a new path. The example reports one changed
description and exits 1. Add `--json` for structured findings. Tool shape checks
and pin comparison use only local files. [Reviewing a pin change](https://github.com/Ocelle-HQ/muster/blob/main/examples/tools/mcp/README.md)

### `muster memory run <manifest.json>`

Lints `MEMORY.md` and `USER.md` for staleness and contradiction. Add
`--behavioral` to run recall and privacy probes. Static lint remains the
default even when a cassette directory and mode are supplied.

```sh
muster memory run examples/memory/manifest.json
muster memory run fixtures/cassettes/memory/manifest.json --behavioral \
  --base-url http://localhost:11434/v1 --model llama3.2 --cassette ./memory-tape --record
muster memory run fixtures/cassettes/memory/manifest.json --behavioral \
  --cassette fixtures/cassettes/memory/recording --replay
```

Live behavioral runs use `--base-url <url>` and `--model <name>`, which default
to `http://localhost:11434/v1` and `llama3.2`. Recall uses the probe's
`runsN` and privacy uses `runsK`. Use `--runs N` to override the count for
both probe families.

### `muster memory-utilization run <manifest.json>`

Measures the effect of memory by comparing paired responses with memory,
without memory, and with scrambled memory. Every case is behavioral. Live
runs use `--base-url <url>` and `--model <name>`, then `MUSTER_ENDPOINT`
and `MUSTER_MODEL`, then the local defaults above. Each case declares its
sample count in `runsN`. An explicit `--runs N` applies to all cases.

```sh
muster memory-utilization run fixtures/cassettes/memory-utilization/manifest.json \
  --cassette fixtures/cassettes/memory-utilization/recording --replay --json
```

Run these fixture examples from the source checkout root. The bundled
utilization example exits 1 by design. Its judged case confirms lift and its
cap-of-zero case scores zero in all three arms. The control reports
`capOfZeroFailedAsDesigned: true`.

#### Cassette options for both memory commands

Supply `--cassette <dir>` with exactly one of `--record` or `--replay`.
Recording captures exchanges from the live endpoint. Replay needs no network
or credentials. The cassette index supplies the replay count for each case.
If the index lacks a count, replay uses the explicit `--runs N` or the
declared count. An explicit count that conflicts with an indexed count, or a
malformed recording, exits 2.

A missing exchange marks its case stale. Later cases still run, the measured
results remain available, and the suite exits 1. Add `--json` to inspect
stale case evidence or `--report <dir>` to save the versioned report.

### `muster heartbeat run <manifest.json>`

Lints a `HEARTBEAT.md` and its interval config. Runs action-diff, idempotency
and quiet-ack probes with a configured endpoint or a cassette replay. For live
runs, `MUSTER_MODEL` defaults to `default`.

```sh
muster heartbeat run examples/heartbeat/manifest.json
MUSTER_ENDPOINT=https://api.openai.com/v1 muster heartbeat run examples/heartbeat/manifest.json
```

#### Cassette options for skills and heartbeat

Supply `--cassette <dir>` with exactly one of `--record` or `--replay`.
Recording uses the configured live endpoint and requires fresh cassette targets.
Replay needs no endpoint or API key and marks behavioral replay in human and
JSON output. An indexed case count controls replay attempts per skills query
or heartbeat case. Without an indexed count, replay uses `--runs <n>` or the
manifest or default count. An explicit count that conflicts with the index
exits 2.

A missing exchange fails its case as stale. Later cases still run and the
command exits 1. Static cases and interval checks run as usual.

From the source checkout root:

```sh
muster skills run fixtures/cassettes/skills/manifest.yaml \
  --cassette fixtures/cassettes/skills/recording --replay --json
muster heartbeat run fixtures/cassettes/heartbeat/manifest.json \
  --cassette fixtures/cassettes/heartbeat/recording --replay --json
```

[Recording and fixture regeneration guide](https://github.com/Ocelle-HQ/muster/blob/main/docs/guides/skills-heartbeat-cassettes.md)

### `muster a2a run <manifest.json>`

Lints an A2A agent card and verifies signatures offline; runs live skill,
auth-negative, and signed-card checks when `MUSTER_A2A_ENDPOINT` is set.

For this manifest format, a discrimination control passes when its grader
completes and finds nonconformance. If a fixture read or probe error prevents
a verdict, the case fails and the `--json` result includes `errored: true`.
The command exits 1 when any case fails.

```sh
muster a2a run examples/a2a/manifest.json
MUSTER_A2A_ENDPOINT=https://my-agent.example.com muster a2a run examples/a2a/manifest.json
```

Legacy manifests with live cases use `MUSTER_A2A_ENDPOINT` and
`MUSTER_A2A_TOKEN`. Manifests with `kind: behavioral` default to those names
and can override them with `endpoint.env` and `endpoint.token_env`. The request
timeout uses `MUSTER_A2A_TIMEOUT_MS` (default `10000`).

### `muster crosslayer run <manifest.yaml>`

Checks composition, precedence, and rule survival across a layer stack. Static
cases always run. Behavioral rule-survival cases use the manifest endpoint
block when present and fall back to the endpoint variables.

```sh
muster crosslayer run examples/crosslayer/manifest.yaml --static-only
MUSTER_ENDPOINT=https://api.openai.com/v1 muster crosslayer run examples/crosslayer/manifest.yaml
```

If a selected persona fails strict RFC-1 validation, the runner stops at that
case, writes its field diagnostic to stderr, and exits 2. Later cases do not
run, and neither output mode prints a partial summary. A completed composition
that fails its grading expectations still returns a summary and exits 1.

Use `--static-only` to skip behavioral cases even when an endpoint is configured.
To replay behavioral cases from a built checkout, use the included recording.
Replay requires neither provider credentials nor a connection.

```sh
node dist/cli/index.js crosslayer run fixtures/cassettes/crosslayer/manifest.yaml --cassette fixtures/cassettes/crosslayer/recording --replay --json
```

To record, configure the endpoint and its API key, then use
`--cassette ./local-crosslayer --record`. Use exactly one cassette mode per run.
Each case records separate baseline and treatment counts. Treatment covers the
ordinary composed comparison and each enabled attribution leg. Without
`--runs`, replay uses both indexed counts even if manifest defaults change.
An explicit `--runs N` applies to both populations in every selected case.
On replay it must match every known count, so it cannot override unequal
recorded counts. A missing indexed count uses the explicit or manifest count.

A missing or stale exchange fails its case (exit 1). The remaining cases still
run, and the report retains the affected case’s native rule-survival verdict.
Count conflicts and corrupt metadata exit 2 before grading.

### `muster cursor-rules check <directory>`

Pass the rules directory explicitly, for example `.cursor/rules`. Muster checks local project rules recursively and prints each file's activation type or its ignored or indeterminate disposition. The vendor behavior described here applies to the Agents Window. Plain `.md` files in this directory are ignored by that surface.

From the source checkout, run the example from the repository root.

```sh
pnpm exec tsx src/cli/index.ts cursor-rules check examples/cursor-rules/rules --json
```

The example exits 1 with two errors and one warning. A manual-only rule produces a warning and can pass. Malformed frontmatter or an invalid glob list produces an error. Exit 2 indicates a directory or execution problem. No editor or provider is needed. Add `--report <directory>` to write the report; use an output directory outside the rules tree for Markdown. For local SARIF alerts, add `--report-format sarif` to the report options. The native invalid-glob diagnostic quotes the offending field. Shareable reports identify the field and the rubric without reproducing its value.

### `muster claude-subagent check <directory>`

Checks the front matter of regular `.md` files in the selected directory and its subdirectories. Duplicate names produce one error listing the affected files. Unknown fields produce warnings. Exit 0 means the directory passed, including warnings; exit 1 means it contains errors; exit 2 means the check could not complete.

```bash
muster claude-subagent check .claude/agents --json --report build/subagent-report
```

The check runs offline. JSON stdout contains `ok` and `findings`. The usual report formats record static findings and SHA-256 digests of files actually read. Markdown output requires a destination outside the checked directory so a later scan still sees only the source definitions. JSON, JUnit and SARIF output may be written inside it.

## Environment variables

For static-only skills, tools, and heartbeat runs, unset both
`MUSTER_ENDPOINT` and `MUSTER_BASE_URL`.

| Variable | Used by | Meaning |
|----------|---------|---------|
| `MUSTER_API_KEY` (fallback `OPENAI_API_KEY`) | all behavioral layers | API key, read at request time. |
| `MUSTER_ENDPOINT` | skills, sop, tools, heartbeat, crosslayer, memory-utilization | Canonical OpenAI-compatible base URL. |
| `MUSTER_BASE_URL` | Same readers as `MUSTER_ENDPOINT` | Deprecated fallback. A command warns when it selects this alias. |
| `MUSTER_MODEL` | skills, sop, tools, heartbeat, crosslayer, memory-utilization | Defaults to `gpt-4o-mini` for skills, SOP, and crosslayer, `gpt-4o` for tools, `default` for heartbeat, and `llama3.2` for memory-utilization. |
| `MUSTER_A2A_ENDPOINT` | a2a | Deployed A2A agent base URL. |
| `MUSTER_A2A_TOKEN` | a2a | Bearer token for the authorized auth probe. |
| `MUSTER_A2A_TIMEOUT_MS` | a2a | Request timeout in ms (default `10000`). |

## Attest a report

Use `muster attest --report <file> --subject <name>@sha256:<hex>` to emit an
unsigned in-toto Statement v1 for an existing report. Here `--report` names
the input file. Repeat `--subject` to bind multiple caller-supplied artifact
digests. The statement hashes the exact input report bytes. It goes to stdout
by default, or to a new file with `--output <file>` in an existing directory.
Successful emission exits 0 even if the input report records failed or errored
cases. Invalid input or a destination conflict exits 2.

The [predicate definition and signing examples](/muster/attestation/report/v1/)
cover independent verification and external signing.
