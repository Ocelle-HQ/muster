# Compare saved reports offline

Run `muster report diff <base> <head>` to see which static findings appeared, disappeared or persisted and which behavioral observations changed. Differences are head minus base. Each input can be a saved report-v1 JSON file or a directory of completed reports. Directory discovery uses the same direct-child and ignored-file policy as `report merge`. Keep one copy of each original result per side. The same source appearing twice makes its identity ambiguous.

From a source checkout, compare the checked-in RFC report to itself, then inspect the observations from a behavioral report.

```sh
pnpm exec tsx src/cli/index.ts report diff fixtures/report/check.json fixtures/report/check.json
pnpm exec tsx src/cli/index.ts report diff fixtures/report/behave.json fixtures/report/behave.json --json
```

The first command reports the unchanged RFC finding. The second reports the observed pass and fail counts for each behavioral population. Both commands exit 0. The comparison reads saved files locally and prints to stdout. It requires no endpoint, API key or source artifacts.

Free-form input, case, model and rule names appear as stable opaque references in both output formats. Standard RFC and CTS rule labels remain readable. A finding location can show an artifact reference and a recognized document name when its originating binding identifies that artifact.

## Interpret the result

- A compatible finding fingerprint identifies a static observation within its source suite and case. A new finding can appear alongside a fixed one even when the totals match. Different rule definitions, unknown producer versions, missing cases and incomplete suites can prevent a conclusion.
- Matching Tools selection schedules and same-cassette Behave repeats support paired counts, a two-sided McNemar mid-p and a 95% Tango score interval. These are descriptive. Two Tools scenario files can contain the same prompt under different IDs. Behave repeats can replay one stimulus. Current report producers do not establish the independent stimuli required for directional confirmation or a minimum detectable effect. Zero discordance records agreement in the saved sample.
- Without a matched schedule, the comparison reports per-side observed proportions when available. Skills trigger-rate and memory-utilization mean probe pass-rate retain their native units. Skipped and errored trials remain separate. Model entries describe requested settings only. When the reports omit them, a model change cannot be ruled out.
- Exit 0 means the default gate passed. A comparable new static finding exits 1. Add `--fail-on-inconclusive` to also exit 1 for inconclusive observations, including descriptive behavioral comparisons and ambiguous or missing inventory. Exit 2 indicates an invalid input or read failure. Diagnostics go to stderr.
