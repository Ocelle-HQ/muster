# Consuming report-v1

Run a verdict command with `--report <directory>`. For example, `muster check Soul.md --report reports` preserves the existing console result and writes one JSON artifact. `resolve` has no report output. `--report-format json` is the supported format. `--report-include-transcripts` includes sanitized turns; `--report-include-timing` opts into the root nondeterministic observations. Model, endpoint identity and credentials are omitted even with both flags.

The default file is UTF-8 canonical JSON without a BOM or terminating newline. Its name is a lowercase safe layer label, safe command label and SHA-256 digest of the canonical JSON array containing layer, command and inputId, separated by hyphens and followed by .json. For project inputs the identity includes the project-relative path (normally relative to the invocation directory). External inputs use a distinct namespace, encoded basename and content digest; equal external names and bytes share an identity. Sensitive identities are hashed. Preserve logical paths and optional physical locations separately. Derive case counts from case outcomes and never recount child trials.

Install the package and use its published validator:

```js
import { readFileSync } from "node:fs";
import { validateReport, loadReportSchema } from "@garrison-hq/muster/dist/core/report/index.js";

const raw = JSON.parse(readFileSync(process.argv[2], "utf8"));
const { valid, issues } = validateReport(raw);
if (!valid) throw new Error(JSON.stringify(issues));
console.log(raw.schemaVersion, raw.exitCode, raw.counts);
```

The function checks stock Draft 7 structure then cross-item semantics, including outcome counts and unique/resolvable rule IDs. `loadReportSchema()` supplies the schema for independent structural consumers. The normative rubric describes layer mappings, missing observations, counters and field semantics. [Report evidence model](../../../docs/rubric/report-evidence-model.md)

The npm tarball ships schemas/report-v1.json and fixtures/report. The twelve top-level golden files correspond to the twelve report command groups. The two files under control/ are executable test inputs rather than report-v1 instances. sop-time.json describes a graded manifest, an offline reply and two advancing clocks; privacy-transcript.json supplies a synthetic endpoint, model, credential and assistant transcript. Their manifest paths are relative to the source checkout. Run the release-contract test there to replay the recipes, and validate the resulting side files. Only the twelve top-level JSON files are report-v1 goldens. From a source checkout, install the frozen lockfile and run `pnpm fixtures:report` to regenerate the twelve report files offline. Pass a directory as the command argument to generate into scratch instead; the command copies both canonical input recipes byte-for-byte to the destination. Compare the UTF-8 bytes directly. In the package, resolve fixtures through its package name, e.g. `require.resolve("@garrison-hq/muster/fixtures/report/check.json")`.
