# Worked operator flow for the shipped example

The example will live under examples/skills-diff. Run its scripted driver from a built or installed package. It uses predefined observations, verifies every offered description and writes two usable comparable tuning captures and two held-out captures. Keep the listener and model identity stable. Also ship deterministic saved evidence so offline comparison can be run independently.

For live collection, copy the complete packaged example directory to a writable location first. Preserve its directory structure so its manifests still resolve both skills. Set MUSTER_ENDPOINT to an OpenAI-compatible API base, optionally MUSTER_MODEL and MUSTER_API_KEY (or OPENAI_API_KEY). From the example directory run the following capture helper in a POSIX shell. It retains a completed report on a grading mismatch and propagates configuration or input failure.

```sh
capture() {
  rc=0
  muster skills compare "$1" --json > "$2" || rc=$?
  case "$rc" in 0|1) return 0 ;; *) return "$rc" ;; esac
}
```

1. Keep separate baseline and revision skill directories, with the same two skill names and offered order. Freeze tuning and held-out IDs, exact text, labels, repeats and assignments before editing. Use separate manifests referencing the respective candidate directories. Save baseline tuning via `capture baseline/tuning.yaml baseline-tuning.json`. Stop on capture failure.
2. Inspect tuning only and clarify where the parcel is travelling in revision descriptions. Capture revision tuning via `capture revision/tuning.yaml revision-tuning.json`. Compare using `muster skills diff baseline-tuning.json revision-tuning.json --splits tuning-splits.json`. In the scripted pair one query moves 1/3 to 2/3 and the other 2/3 to 1/3; locate the lost and gained skill selections beside each query. These are predefined observations.
3. Freeze the revision. Only now use `capture baseline/held-out.yaml baseline-held-out.json` and `capture revision/held-out.yaml revision-held-out.json` with the same reserved inputs. Stop if either capture fails. Read `muster skills diff baseline-held-out.json revision-held-out.json --splits held-out-splits.json --json`. Check the address abstention, ambiguous unscored query and direction paraphrases separately from tuning. A provider can return different results on subsequent samples.
4. Offline commands work after removing provider credentials. A valid comparison exits 0 even with regressions. A saved baseline recording reproduces baseline observations only. Revised descriptions require distinct exact-payload observations. The author decides whether a gain outweighs a loss.

From the installed package's examples/skills-diff directory, these are independent acceptance invocations:

```sh
muster skills diff saved/baseline-tuning.json saved/revision-tuning.json --splits tuning-splits.json
node scripted.mjs
```

For live captures, execute the workflow in a fail-fast shell script with `set -e` before the first capture and run each capture as a standalone command. The helper handles grading exit 1 internally. A configuration failure then exits the script before any dependent comparison. Use a plain HTTP(S) API base at root or literal /v1 (optional trailing slash) with no embedded credentials, query or fragment for usable attribution. Other deployment prefixes can produce a successful unscored diff with indeterminate identity. Inspect the shared reasons and split coverage.

The example includes pre-authored frozen held-out manifests for both directory versions. In the scripted chronology log/check freeze after revision tuning, then assert neither held-out payload was seen before that checkpoint and verify both held-out captures use exactly the frozen inputs.
