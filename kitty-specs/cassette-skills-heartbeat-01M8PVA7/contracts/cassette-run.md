# Cassette mode contract

| Condition | Result |
| --- | --- |
| No new options | Existing bytes, exit status, alias warning and client behavior. |
| Invalid mode combination/count, malformed present metadata or unexpected I/O | Exit 2 before provider/graders. |
| Record with behavioral cases and no live endpoint | Exit 2 with no successful publication. |
| Replay with missing case or absent/empty directory and selected behavioral cases | Attempt selected cases and fail each miss, without marking skipped. Continue suite, exit 1. |
| Static or interval-only selection | Native result bytes. No behavioral playback or recording claim. |
| Present index count | Use per-case count. Reject differing explicit count. Otherwise explicit count then native declared/default count. |

Skills stores the full raw JSON tool response and tool definitions using v1 identity. Heartbeat preserves original requests and per-case sequence. Typed staleness is tracked before native error handling and changes the effective case verdict to fail, while existing attempt evidence is retained. Use stable safe cassette identities with no user messages, provider errors, paths, time or credentials in stale fields. Actual attempted behavioral playback is marked in native human and JSON output by --replay alone, including stale runs. No --report or other flag is needed. Static-only and no-flags runs carry no replay marker.

Record validates documents before publication. Inspect JSON property names and string values recursively, including raw tool responses, for the configured credential, API key environment name and full endpoint URL. Reject unsafe publication without truncating the response. Retain safe model/hostname provenance.

Record uses exclusive write-once publication. Any candidate case or index target already present, including same-suite files, causes a bounded setup or publication error. A precommit fault rolls back only this invocation's still-owned published files. Foreign entries and prior recordings retain their exact bytes. Index publication is the commit point. A postcommit cleanup fault yields a safe warning and preserves the grader's native verdict and exit status. Reruns require a fresh destination.

Fixture regeneration uses normal CLI transport with synthetic inputs and a process-scoped fixed clock. Two fresh output roots yield identical relative paths and file bytes. Live record uses its normal clock. Replay verdict bytes remain stable.
