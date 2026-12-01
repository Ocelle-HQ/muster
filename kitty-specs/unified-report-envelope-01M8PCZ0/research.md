# Research: unified report envelope

Initial source inventory used b30d4fd (endpoint alias PR #125). The authoritative pre-WP01 archive uses 37782d5c3391c9e99329546757e7bc242646ee56. Sources and evidence below predate product edits. Verified Node 22.23.5/pnpm 10.27.0; lockfile versions Ajv 8.20.0, Commander 15.0.0, TypeScript 6.0.3, tsx 4.22.4 and Vitest 4.1.9. Use frozen installation and integrity metadata. No new dependency, image or external action is proposed.

## Structural and semantic experiment

A minimal stock Ajv schema requiring a totals integer, a cases array and a rules array accepted all three shape-correct probe values. The positive value had total=1, one case with three runs, and a finding referencing the sole rule. Changing total to 3 or removing the referenced rule preserved structural acceptance. A supplement checking cases.length and rule membership returned true, false, false respectively. This demonstrates the two responsibilities in operator decision BD-001. The release validator must recurse through real report structures and enforce all outcome-counter identities. This was a miniature prototype, not validation of the eventual v1 schema.

## Raw legacy bytes under controlled time

Using the base examples/sop/manifest.yaml (zero probes) and the base source CLI from an isolated copy, preload Node test mock timers using:

```js
const { mock } = require('node:test');
mock.timers.enable({apis:['Date'], now: Date.parse(process.env.SOP_CLOCK)});
```

```sh
env -u MUSTER_ENDPOINT -u MUSTER_BASE_URL -u MUSTER_API_KEY -u OPENAI_API_KEY \
  SOP_CLOCK=2025-01-02T03:04:05.000Z node --disable-warning=ExperimentalWarning \
  --require ./freeze.cjs --import tsx src/cli/index.ts sop run examples/sop/manifest.yaml --json
```

Two independent processes yielded equal 234-byte stdout, SHA-256 49da5b319ee8939925fb127cd62a4bc3eb9df4975bd1799445cfe4b4420ebc39, zero-byte stderr and exit 0. Moving only the clock one second yielded SHA-256 0365ce835ae9d7012891b5816679302bfed3afb6a1d71e57b1741943a328bc3f. Only parsed ranAt differed. Keep raw byte comparisons for compatibility; parsed comparison here verifies the control specifically moved the clock. The completed 12-group pre-WP01 matrix is documented below. The advancing-clock graded SOP nested-timing control remains an implementation check.

## Current source seams

| Source at baseline | Observed legacy behavior |
|---|---|
| src/cli/index.ts 300, 309, 319, 345–356, 390 | Canonical checks, RFC check rendering, resolve failure/success formats, CTS. Resolve is excluded from flags. |
| 511–512, 560/565, 648 | Behave emits static rejection on stderr, special replay wrapper and human marker, bare standard/record verdicts and a separate fatal diagnostic. Replay all-error remains exit 1. Cassette indices include absolute suiteId and recordedAt. |
| 706, 962, 1018, 1085, 1124, 1228 | Memory, alias warning, utilization, shared crosslayer output, no-endpoint fallback stderr, heartbeat. Collect evidence from the real execution; honor existing fallback. |
| 1328/1330, 1342/1344, 1348, 1402 | A2A skipped, graded, all-error and static outputs. Current native control semantics include PR #120. |
| 1777, 1903, 2016, 2094, 2569/2572 | Skills, SOP, tools, skprofile and terminal execution errors. SOP includes retained judge reasons from #118. |
| src/crosslayer/manifest-runner.ts 80, 95, 348, 423 | Public result/summary types distinct from full findings and survival data. A separate evidence channel can preserve legacy serialization without stripping extra fields. |

Existing src/core/report.ts is the legacy RFC-1 vocabulary. Use explicit imports to distinguish the new report directory. src/core/canonical-json.ts provides the RFC 8785 serializer, and src/cli/index.ts already reads the package version. The existing CLI contract is kitty-specs/cts1-conformance-harness-01KTS86B/contracts/cli.md. Package files currently omit schemas and fixtures/report. The release check must inspect a real tarball, exercise the installed validator and resolve its schema in installed layout. The #125 CLI endpoint alias regression suite is tests/unit/cli-endpoint-alias.test.ts. Do not re-read endpoint settings solely to emit a legacy warning.

## Authoritative pre-WP01 stream archive

Session scratch report92-baseline contains the untouched product archive, 38 input rows by two modes (76 invocations), capture.sh, injected.mts, matrix.txt and matrix-extra.txt, toolchain.txt, revision.txt, summary.tsv and streams.sha256. Each raw entry records invocation, process exit status and both unmodified process streams. Node 22.23.5 / pnpm 10.27.0, frozen Date, fixed locale and UTC; fake clients and fetch keep network offline. The source revision is 37782d5c3391c9e99329546757e7bc242646ee56. Use the archived hashes and input/cassette layout. For future base upgrades record an explicit independent paired recapture before any candidate edit.

Replay paired baseline/candidate child processes at the identical absolute root for legacy comparisons. Commander's stderr and console.warn must flow into captured process streams. Do not substitute injected CLI sinks or strip absolute strings. For report-only portability, vary the roots. For graded SOP timing, drive two distinct scripts of advancing timestamps with different elapsed intervals and verify nested measurements change in native output while default report bytes agree. Only opted-in nondeterministic may differ. This graded control is designed, not yet verified.
