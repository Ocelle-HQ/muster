# Static findings in SARIF

Use `--report-format sarif` to write local SARIF 2.1.0 results from Muster's static findings. Each alert carries its rule, message, severity and fingerprint. A location can identify a line, a file, or a logical member such as a configuration key. Some findings have no location.

## Generate a report

From a built checkout, run this Bash example with Node 22. The bundled persona passes its offline check, so the final command prints zero results. The temporary directory is printed for inspection.

```bash
(
  set -eu
  work=$(mktemp -d)
  printf 'Reports in %s\n' "$work"
  node dist/cli/index.js check cts/fixtures/minimal/valid/Soul.md \
    --report "$work/layer" --report-format json,sarif
  node dist/cli/index.js report merge "$work/layer" --report-format sarif > "$work/merged.sarif"
  node -e 'const fs = require("node:fs"); const log = JSON.parse(fs.readFileSync(process.argv[1])); console.log(log.runs[0].results.length)' "$work/merged.sarif"
)
```

The check keeps its ordinary stdout and writes a JSON envelope and a sibling `.sarif` file. Merge reads the JSON envelope and emits one SARIF run on stdout. To write the merged projection as a side file, use `report merge <input-dir> --report-format sarif --report <output-dir>`. With `--output combined.sarif` instead, the destination is a direct child of the input directory. Merge retains the native exit status. These operations need no upload, provider or code-scanning configuration.

## Where an alert can point

| Report source | What appears in SARIF |
|---|---|
| Persona check (RFC-1) | File-level when the report records the checked argument. A member such as `composition.extends[1]` is a logical location. |
| CTS | Static conformance findings can identify a case’s source file. Test expectation mismatches and behavioral grading are excluded. |
| Heartbeat lint | A finding with a file and an observed line gets `region.startLine`. Without a line, the file has no region. |
| Tools and A2A lint | Source file when supplied; an attributable original manifest can give file-level context. Tools members may have only a logical path. Selection and interaction grades are excluded. |
| SOP | Suite lint can identify a file even when the suite also ran behavioral probes. Probe trials and judge results are excluded. |
| Spec Kitty profiles | An original manifest can provide file-level context. A reference such as `tactic-references[0].id` remains logical. |
| Skills | Static lint can identify a supplied file or logical member. Trigger grades are excluded. |
| Memory | The catalog rules `memory/staleness` and `memory/contradiction` identify static findings even when that same Memory case includes recall or privacy probes. They retain fingerprints and any waiver. Native source labels such as `MEMORY.md` do not establish a file location. Recall, privacy and unattributed mixed-case findings are excluded with a warning. |
| Declarative rule packs | A local Markdown or RFC-1 check can identify the checked file, a logical member and an observed section line. A missing heading has no source line. The JSON report binds the organization rule ID to the consumed pack digest. [Rule-pack guide](declarative-rule-packs.md) |
| Claude subagents | A supplied descriptor path gives a file-level alert; a field such as `name` can also be a logical location. |
| Cursor rules | The offline `cursor-rules check` command supplies the rule file and, when available, a logical field such as `globs`. These are file-level alerts without a line. |
| Crosslayer contradictions | Excluded with a warning. Two layer names and two clauses do not identify two source files. |
| Behave and memory utilization | Behavioral outcomes, including replayed grades, are excluded with a warning. |

A report-level manifest locates the input to an original check. It cannot pinpoint a cited member in another file. Merged reports retain attributable locations and never borrow the merged root’s location for an individual finding. Logical-only results have no physical URI. The renderer never substitutes line 1 or adds columns.

## Read the result

One SARIF run contains a driver rule catalog and results referring to it by `ruleId`. Each result carries the report’s normalized `error`, `warning` or `note` level and any supplied native severity in `properties.nativeSeverity`. The supplied fingerprint appears in `partialFingerprints["musterFinding/v1"]`. Moving a finding to a different line preserves its fingerprint; renaming its file may change it. Indistinguishable duplicate findings use occurrence ordinals, which can shift after deletion. [Report evidence model](../rubric/report-evidence-model.md)

An existing `baselineState` is copied. A waived finding stays visible with an `external` suppression, its reason in `justification`, and its owner and expiry in the suppression’s properties. The report makes no claim about a review system’s suppression status. The native report verdict can remain failed while the policy gate accepts the finding. [Baselines and waivers](baseline-and-waivers.md)

Mixed reports retain attributable static findings. Check `runs[].invocations[].toolExecutionNotifications` for warnings about excluded behavioral, crosslayer or ambiguous evidence. A behavioral-only run can have an empty result list and an exclusion warning. `executionSuccessful` indicates whether the native run completed without an operational error: exit 0 or 1 is true and exit 2 is false. It does not certify conformance.

A green run with no findings and an unrun check look alike in a findings-only view. Code scanning may omit invocation details and unlocated alerts. SARIF cannot replace the step summary. Keep JSON for lossless evidence and Markdown for the human-readable record. SARIF has no case hierarchy or pass/skip accounting. A case finding keeps its ID in `properties.caseId`, which viewers can ignore. Trials, transcripts, measurements and structured evidence are lost. [Markdown reports](report-markdown.md) · [JUnit status projection](report-junit.md) · [SARIF 2.1.0](https://docs.oasis-open.org/sarif/sarif/v2.1.0/os/sarif-v2.1.0-os.html) · [GitHub SARIF support](https://docs.github.com/en/code-security/code-scanning/integrating-with-code-scanning/sarif-support-for-code-scanning)

To regenerate the packaged golden projections from the repository root, run `pnpm exec tsx scripts/generate-report-sarif.mts`. Pass a temporary output directory as the final argument to compare generated files with `fixtures/report/`.
