# Does a clearer shipping direction improve routing?

Compare the same frozen questions against two versions of the tracking and returns descriptions. The saved evidence and the loopback driver use predetermined observations. Both tuning totals are 3/6. On the outbound question, tracking gains one selection (1/3 to 2/3). On the returning parcel, returns loses one selection (2/3 to 1/3). The author decides which trade-off suits the intended users.

The installed-package commands below apply after the first public
`@ocelle/muster` release has been verified and installed locally. Until then,
use a source checkout with the bundled example and the built CLI. An earlier
`@garrison-hq/muster` installation can use the same commands with its package
path if that release includes this example.

From the consumer directory, run the bundled commands:

```sh
pkg="$(npm root)/@ocelle/muster"
muster="$(pwd)/node_modules/.bin/muster"
cd "$pkg/examples/skills-diff"
"$muster" skills diff saved/baseline-tuning.json saved/revision-tuning.json --splits tuning-splits.json
node scripted.mjs
```

The first command reads only local files. The driver starts one loopback endpoint, checks the exact query, model, offered names, descriptions, order and tool choice on every request, and saves four fresh native reports in the temporary directory it prints. After both tuning captures it freezes the revision and collects both versions on the reserved queries. The held-out delivery paraphrase gains a hit, the return paraphrase stays at 3/3, the address change earns 3/3 abstentions, and the ambiguous parcel question contributes zero scheduled slots to the score. Held-out totals are 8/9 and 9/9.

## Collect your own evidence

After verifying the new-scope release, copy the installed example from the consumer directory into a new writable directory. Preserve its layout so each manifest resolves the correct candidate directories. Set `MUSTER_ENDPOINT` to your OpenAI-compatible API base. Set `MUSTER_MODEL` to pin the model (default `gpt-4o-mini`) and, when required, set `MUSTER_API_KEY` or its fallback `OPENAI_API_KEY`. Keep the endpoint and model fixed for all four captures. A plain HTTP(S) origin with root or literal `/v1` path and optional trailing slash supports attribution. Credentials in the URL, a query, fragment or another deployment prefix can produce an indeterminate identity. A diff can exit successfully with all rows excluded. Inspect the reasons and split coverage.

Run each stage separately in the same POSIX shell session. Start in the consumer directory. The saved diff and scripted driver above use the ready-made edit. The stages below start a custom trial from the baseline descriptions. Keep query IDs, exact texts, labels, three repeats and split assignments fixed throughout the trial.

### 1. Capture and inspect baseline tuning

```sh
set -e
pkg="$(npm root)/@ocelle/muster"
muster="$(pwd)/node_modules/.bin/muster"
mkdir shipping-trial
cp -R "$pkg/examples/skills-diff/." shipping-trial/
cd shipping-trial
cp baseline/track-order/SKILL.md revision/track-order/SKILL.md
cp baseline/manage-return/SKILL.md revision/manage-return/SKILL.md
capture() {
  rc=0
  "$muster" skills compare "$1" --json > "$2" || rc=$?
  case "$rc" in 0|1) return 0 ;; *) return "$rc" ;; esac
}
capture baseline/tuning.yaml baseline-tuning.json
cat baseline-tuning.json
```

Inspect the outbound and returning parcel selections. In your editor, open `revision/track-order/SKILL.md` and `revision/manage-return/SKILL.md`. Change the front matter `description` in one or both files to clarify the shipping direction. Save your edits before starting stage 2.

### 2. Capture and evaluate your revision on tuning

```sh
capture revision/tuning.yaml revision-tuning.json
"$muster" skills diff baseline-tuning.json revision-tuning.json --splits tuning-splits.json
```

Decide whether the per-query gains justify the losses. If you change either description, repeat stage 2 to collect observations for the new text. Keep held-out inputs reserved while making this decision.

### 3. Freeze the chosen revision

When you choose the revision that produced the displayed tuning result, snapshot its manifests and skills together. Use this snapshot for the final capture.

```sh
mkdir frozen-revision
cp -R revision/. frozen-revision/
```

### 4. Measure held-out performance

```sh
test -d frozen-revision
capture baseline/held-out.yaml baseline-held-out.json
capture frozen-revision/held-out.yaml revision-held-out.json
"$muster" skills diff baseline-held-out.json revision-held-out.json --splits held-out-splits.json --json
```

Standalone capture calls and `set -e` stop the session on configuration or input failure (exit 2). Completed captures on exit 0 or grading exit 1 remain usable. Each changed description changes the request. Collect fresh responses or replay observations recorded for that exact payload. Reusing a baseline recording for revised descriptions cannot measure the edit. Live sampling can move counts in either direction.

## Read the comparison

Each operand is a completed version 1 `skills compare --json` report. Optional `--splits FILE` takes a JSON array such as `[{"id":"outbound","split":"tuning"}]`. Explicit values are `tuning` and `held-out`. Omitted IDs, including all IDs without a file, are unassigned. Unknown IDs and duplicate assignments are invalid. The mapping applies to both sides.

Hits use scheduled repeats as the denominator for eligible, labeled cases. Missing observations and errors earn zero and are shown separately. Ambiguous cases retain their route counts without contributing to either total. Compare each candidate and abstention count beside the text and label. Changes in those counts describe distributions across samples. Exit 0 means a valid comparison, including regressions or exclusions. Exit 2 indicates invalid input.
