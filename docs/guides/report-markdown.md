# Markdown reports

Add `--report <dir> --report-format md` to a report-enabled muster command
to write a human-readable report beside the command's existing output.
Request `--report-format json,md` for both artifacts with the same basename.
Without a format option, muster writes JSON. Artifact output preserves the
command's stdout and exit status. An artifact write failure adds a diagnostic
on stderr.

```sh
muster check cts/fixtures/minimal/valid/Soul.md --report reports --report-format json,md
```

The Markdown starts with the verdict, exit code and all outcome counts. Errors
and failures lead within each suite. Runs and transcripts stay beneath their
own case. The rule catalog groups findings and references their original suite
and case positions. For example, `Suite 1 / Case 2` points to `Case 1.2`, even
when sorting moves it or another case has the same ID. Files, logical paths
and observed coordinates are labeled separately.

Enable `--report-include-transcripts` for collapsed, sanitized transcripts
and `--report-include-timing` for measured timing. Missing native evidence
stays absent. An unavailable crosslayer group is labeled explicitly, and
an aggregate-only group displays only the recorded measurements. Input text,
including diagnostics and citations, appears as literal text.

## Render an existing envelope

Supply a privacy-projected report that passes both report-v1 validation
stages. The standalone renderer returns deterministic Markdown and performs
no I/O.

With version 2.0.0, use the public report entry points shown below.
Earlier `@garrison-hq/muster` installations use
`@garrison-hq/muster/dist/core/report/index.js` for validation and
`@garrison-hq/muster/dist/core/report/markdown.js` for Markdown.

```js
import { renderMarkdown, validateReport } from "@ocelle/muster/report/validate";

const result = validateReport(report);
if (!result.valid) throw new Error(JSON.stringify(result.issues));
const markdown = renderMarkdown(report);
```

There are two layer-specific render functions. Crosslayer survival exposes
its native configuration and observed precedence. Crosslayer contradiction
exposes its layer pair, clauses, winner and citation. All layers share the
location, measurement, trial, group, rule and finding renderers. [Report
evidence model, evidence composition table](../rubric/report-evidence-model.md#evidence-composition)

## Reruns and fixtures

The artifact footer records digests for the report identity and exact Markdown
body. A rerun may replace an intact report for the same identity. Existing
unrelated or edited files stay in place. With both formats selected, muster
checks both destinations before writing. A filesystem failure during
publication may leave a successfully published sibling.

Regenerate the twelve Markdown goldens from the shipped JSON envelopes with
`pnpm exec tsx scripts/generate-report-markdown.mts` from the repository root.
