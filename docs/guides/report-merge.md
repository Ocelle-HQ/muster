# Merge a report directory

Run `muster report merge <dir>` to combine checks from one CI run. It emits one canonical report-v1 envelope on stdout, without a final newline. An action can validate the result with the same validator used for the individual reports. Keep stdout redirection outside the input directory. To write inside that directory, use `--output stack.json`. File-output mode leaves stdout empty. Both modes support `--report-format json`.

From a built source checkout, the following offline example uses two checked-in source reports and verifies that a rerun produces identical bytes. The skills fixture passes. The check fixture records a conformance failure, so the final two invocations return 1 and still produce a valid stack report.

```sh
scratch=$(mktemp -d)
mkdir "$scratch/steps"
cp fixtures/report/skills.json "$scratch/steps/skills.json"
node dist/cli/index.js report merge "$scratch/steps" --report-format json > "$scratch/passing.json"
cp fixtures/report/check.json "$scratch/steps/check.json"
status=0
node dist/cli/index.js report merge "$scratch/steps" --output stack.json || status=$?
test "$status" -eq 1
cp "$scratch/steps/stack.json" "$scratch/first.json"
status=0
node dist/cli/index.js report merge "$scratch/steps" --output stack.json || status=$?
test "$status" -eq 1
cmp "$scratch/first.json" "$scratch/steps/stack.json"
```

## Directory convention

Give each producer the same report directory. The usual filename has the safe layer and command labels followed by a SHA-256 digest and `.json`. Renamed reports also work. Discovery considers only direct, regular, lowercase JSON files. Canonical digest filenames and objects carrying any of `schemaVersion`, `toolVersion`, `command`, `inputId`, `suites`, `rules` or `counts` must validate in full. Invalid JSON is an error even when a file was renamed. Unrelated JSON, Markdown, directories and symbolic links produce basename-only warnings on stderr. Discovery never descends into a child directory or follows an input link. Hidden sibling temporary and lock files are ignored. Keep unrelated JSON outside the directory when it uses report-like fields. Keep a single selected output name per directory; merged reports at other names are ordinary inputs and count again.

Use a trusted directory with stable ancestors and give concurrent writers distinct source names. Finish publishing source reports before merging. The supplied directory cannot itself be a symlink. `--output` accepts a direct-child name beginning with an ASCII letter or digit, containing only letters, digits, periods, hyphens and underscores, and ending in `.json`. A pre-existing output must be a single-link regular, validator-approved prior merge with the merge command and a merge-namespace digest. Unrelated files and source reports are protected. Cooperating writers lock the selected name. A busy destination returns an error; retry after its owner finishes. After a process crash, remove an abandoned lock only after confirming that its owner is gone.

## Verdict and provenance

Inputs are ordered by basename using UTF-16 code units. Suites and cases keep their native order. Suite and case IDs encode the source token (SHA-256 of the UTF-8 basename) and original IDs/ordinals; case IDs also retain the evidence layer. Matching rule records deduplicate; a conflicting definition fails with both filenames. One case with multiple trials still contributes one to the top-level counts. Timing survives only when every input supplies it. Missing evidence is never reconstructed. [Report evidence model](../rubric/report-evidence-model.md)

Exit 0 means the inputs passed or skipped. Exit 1 means a conformance failure and includes a valid report. A valid input carrying an execution verdict of 2 produces a valid merged envelope and exit 2, even when it has zero cases. Empty, unreadable, malformed or incompatible inputs and publication errors also return 2, with a diagnostic and no new result. Unrelated pre-existing output bytes remain intact. An unsupported schema diagnostic names the input version and the supported version.

## Regenerate the published stack

From a built source checkout, regenerate `fixtures/report/merged/stack.json` using the same command as downstream workflows. The thirteen top-level sources include five failed cases, so successful regeneration of this particular artifact returns 1. The control and merged subdirectories are ignored. The temporary file stays outside the inputs.

```sh
scratch=$(mktemp -d)
status=0
node dist/cli/index.js report merge fixtures/report > "$scratch/stack.json" || status=$?
test "$status" -eq 1
cp "$scratch/stack.json" fixtures/report/merged/stack.json
```

The package also ships four literal test controls in fixtures/report/merged/control. The k-of-n and errored-case inputs are valid. The bad-counts and dangling-rule inputs intentionally fail the semantic validator at a counter and a nested rule reference, respectively.


### Source bindings in merged reports

The top-level tool name and version identify the merger. Each originating suite keeps its own input ID, producer name and version, artifact digests, execution observations and rule revisions when present. An execution's zero-based case index still addresses the same position in its suite after merging, including a second merge. Cases skipped before dispatch have no execution observation.

Historical v1 inputs can be merged with newly generated reports. A historical suite with no binding retains that absence. Shared rule IDs must still have identical catalog definitions. Different source revisions can coexist in the suite bindings. A merged waiver total is available only when every contributing suite supplies a waiver count.
