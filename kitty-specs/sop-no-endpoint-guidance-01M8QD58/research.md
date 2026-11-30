# Research

- Current main already recognizes the deprecated alias and SOP cassettes. Its help no longer uses the issue's original exact “skipped gracefully” sentence, but still instructs users to omit both endpoint variables “for static lint only”. Source comments and the actual unconfigured run error still describe skipping.
- src/cli/index.ts applies an unconfigured client in the default path and in the SOP enroll path if only a run override is supplied. The fallback's throwing chat is sufficient to observe actual demand without teaching the adapter about environment configuration.
- src/adapters/openclaw-sop/runner.ts materializes per-run errors and counts them as failures. It combines lint with case verdicts. The CLI exits 1 on a completed failing report. These behaviors satisfy the charter and do not require changes.
- tests/sop/cli.test.ts already has a static-only manifest and a small compliance probe fixture. Expand only this CLI boundary suite. The existing SOP cassette suite and fixture exercise replay independently from any #103 mock migration.
- The site's SOP CLI section already documents recording and replay. Clarify only the behavior when neither endpoint nor replay is available.
- Follow Ocelle ground rules, isolated lane and independent phase review. The design has no hosted actions or operator decisions beyond the already approved scope.

## Baseline CLI probe

With MUSTER_ENDPOINT, MUSTER_BASE_URL, MUSTER_API_KEY and OPENAI_API_KEY unset, the actual source CLI at 715ec67 printed “Omit both endpoint variables for static lint only” in help. For rule-manifest-runner-sc001.yaml it returned 1 and one failed run carrying “behavioral probes skipped (no-op client)”; stderr was empty. For rule-manifest-valid.yaml it returned 0 and zero probe verdicts. The checked-in SOP cassette replay returned 0 with replayed true and two probe verdicts.
