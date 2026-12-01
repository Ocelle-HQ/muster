# SOP execution-source guidance

Keep the existing endpoint and cassette option spelling. Recommend this constant message for the missing-source chat and once-per-command stderr diagnostic:

```text
muster sop: behavioral probes require MUSTER_ENDPOINT, MUSTER_BASE_URL, or a cassette replay
```

| Invocation | Existing result preserved | New diagnostic behavior |
| --- | --- | --- |
| No live source or replay, unconfigured chat attempted | Lint and probe report, failed affected attempts and cases, exit 1 | Correct the existing run.error value and emit one stderr line |
| No probes run and lint passes | Exit 0 | Quiet |
| Only lint fails, or a manifest fails before dispatch | Existing lint or execution verdict | No missing-source diagnostic |
| Endpoint selected and request fails | Failed attempt and original transport error, existing exit 1 on probe failure | No missing-source diagnostic |
| Endpoint selected with alias | Existing alias precedence, warning and result | No missing-source diagnostic |
| Cassette record/replay | Existing counts, provenance, setup failures and replay staleness | No missing-source diagnostic attributable to endpoint-free replay |

For native JSON mode, stdout remains one parseable JSON artifact. Existing per-run error is still a string. Optional v1 projection continues to use the existing report renderer and schema. The emitted v1 JSON retains the failed case count and only replaces the old run error text in the evidence. Both plain options and a standalone run-count override share this diagnostic contract, independently in each invocation.
