# Baselines and waivers for static findings

Use `--write-baseline <file>` to record the actionable findings in a complete
static check. Review the file, then pass `--baseline <file>` to accept those
findings while gating on new ones. Use `--waivers <file>` for exceptions that
need an owner, reason and UTC expiry date. Conventional filenames are
`muster-baseline.json` and `muster-waivers.yaml`.

Policy applies to actionable findings attributed to the selected offline check.
An unrelated conformance failure can still fail the gate. Use the same command,
arguments and project root when generating a baseline and evaluating it. The
baseline records a fingerprint scheme. If an upgrade rejects your scheme,
regenerate with the upgraded CLI from the same reviewed inputs and review the
diff before accepting the new baseline.

## Try it locally

Run from the checkout root with Node.js and `muster` on your PATH. This example
uses the offline Heartbeat lint check. It builds a baseline from a short
checklist, then checks the longer bundled example at the same path.

```bash
(
  set -eu
  unset MUSTER_ENDPOINT MUSTER_BASE_URL MUSTER_A2A_ENDPOINT
  work=$(mktemp -d ./.muster-policy-demo.XXXXXX)
  trap 'rm -rf -- "$work"' EXIT
  expect_status() {
    expected=$1
    shift
    actual=0
    "$@" || actual=$?
    [ "$actual" -eq "$expected" ] || {
      printf 'Expected exit %s, got %s\n' "$expected" "$actual" >&2
      return 1
    }
  }

  printf '# Project heartbeat\n\n- Review open work\n' > "$work/HEARTBEAT.md"
  muster check "$work/HEARTBEAT.md" --adapter heartbeat \
    --write-baseline "$work/muster-baseline.json"

  cp examples/baseline-and-waivers/HEARTBEAT.md "$work/HEARTBEAT.md"
  expect_status 1 muster check "$work/HEARTBEAT.md" --adapter heartbeat \
    --baseline "$work/muster-baseline.json" --report "$work/new"

  # Review the new advisory before recording the longer checklist.
  muster check "$work/HEARTBEAT.md" --adapter heartbeat \
    --write-baseline "$work/reviewed-baseline.json"
  expect_status 0 muster check "$work/HEARTBEAT.md" --adapter heartbeat \
    --baseline "$work/reviewed-baseline.json" --report "$work/unchanged"

  fingerprint=$(node -p 'require(process.argv[1]).fingerprints[0]' "$work/reviewed-baseline.json")
  cat > "$work/muster-waivers.yaml" <<WAIVERS
waivers:
  - fingerprint: "$fingerprint"
    owner: documentation
    reason: Keep the long checklist until the next editorial review
    expires: 2030-01-02
WAIVERS

  expect_status 0 muster check "$work/HEARTBEAT.md" --adapter heartbeat \
    --waivers "$work/muster-waivers.yaml" --as-of 2030-01-02 --report "$work/waived"
  expect_status 2 muster check cts/fixtures/state/trigger_unknown_state/Soul.md \
    --mode permissive --waivers "$work/muster-waivers.yaml" --as-of 2030-01-02 --prune-waivers
  expect_status 1 muster check "$work/HEARTBEAT.md" --adapter heartbeat \
    --waivers "$work/muster-waivers.yaml" --as-of 2030-01-03
  expect_status 1 muster check "$work/HEARTBEAT.md" --adapter heartbeat \
    --waivers "$work/muster-waivers.yaml" --as-of 2030-01-03 --prune-waivers

  mkdir "$work/merge"
  cp "$work/unchanged/"*.json "$work/merge/unchanged.json"
  cp "$work/waived/"*.json "$work/merge/waived.json"
  expect_status 1 muster report merge "$work/merge" > "$work/combined.json"
  node -p 'const r = require(process.argv[1]); ({exitCode: r.exitCode, waivedFindings: r.waivedFindings})' \
    "$work/combined.json"
)
```

The first long-checklist report marks the advisory `new`. The reviewed baseline
marks it `unchanged`. The waiver attaches suppression metadata and reports one
waived finding. Both accepting commands exit 0 while their side reports retain
the check's native `exitCode: 1`, failed case, and visible advisory. The merged
report also has native exit 1 and `waivedFindings: 1`. The CLI prints both the
gate and native exits on stderr. A side report is optional.

## Maintain waivers

A waiver names one fingerprint or a `ruleId` and project-relative `path` glob.
Keep selectors narrow and use one waiver per matching finding. Review reasons
as report-visible text. Expiry includes the stated date. By default the CLI
uses the current UTC date. Use `--as-of YYYY-MM-DD` for repeatable CI runs.

Use one waiver file per intended complete command and project-root population.
An expired waiver or a selector with no eligible match is stale and fails the
gate. Run `--prune-waivers` only with the full static population, then review the
file diff. In the example, prune removes the expired waiver and still exits 1
because the advisory is now uncovered. RFC checks require strict mode for pruning. Filters and incomplete
runs can prevent pruning. Policy application alone leaves both policy files
unchanged. Overlapping waivers and invalid configuration fail with exit 2, as
do execution errors and failures to write requested reports or policy files.

## Consume a report

Validate the [report schema](../../schemas/report-v1.json) and use the package's
`validateReport` semantic validator. Findings and case counts describe the
native run. Check the original invocation's process exit for the gate decision.

For SARIF consumers, map `baselineState` to `result.baselineState` and preserve
the fingerprint in a named `result.partialFingerprints` entry. A waiver maps
to `result.suppressions[].kind` as `external`, with the reason as
`justification` and the owner and expiry in the suppression property bag. Omit
suppression `status` unless you have separate evidence of a workflow decision.
See [SARIF 2.1.0 §3.27.17, §3.27.23, §3.27.24 and §3.35](https://docs.oasis-open.org/sarif/sarif/v2.1.0/os/sarif-v2.1.0-os.html).
