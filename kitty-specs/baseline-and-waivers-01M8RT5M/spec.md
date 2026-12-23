# Static finding baselines and dated external waivers

Issue #147 requests “the gate fails only on what is new” and permits explicit time-limited exceptions to individual static findings. Develop against dev 5eed91571eb553159a798150b1a7cba06756bc88 after #144. Use the requested recommendations of a CLI-boundary UTC date and coverage of all exit-affecting levels. [Issue](https://github.com/Ocelle-HQ/muster/issues/147)

| ID | Acceptance contract |
|---|---|
| FR-001 | Explicitly generate a deterministic JSON baseline of sorted unique actionable static fingerprints with scheme muster-finding-v2. Validate shape and scheme before use. Reject incompatible scheme at exit 2 with regeneration guidance. |
| FR-002 | Apply a supplied baseline to present eligible findings. Keep their evidence, tag new/unchanged and gate only uncovered findings plus independent native failures. No synthetic absent/updated findings. |
| FR-003 | Load external YAML with exactly one selector per entry and mandatory owner, reason and valid expiry. Reject malformed, ambiguous or prohibited selectors at exit 2 before applying any entry or writing any artifact. |
| FR-004 | Accept --as-of YYYY-MM-DD or sample UTC today once at the CLI boundary. Date before as-of is expired; equality remains active. Identify stale entries and fail normal evaluation. Explicit prune removes exactly expired/unmatched entries. |
| FR-005 | Write the #144 suppression fields and waivedFindings counts with no hidden findings or rewritten native case/trial status. Preserve behavior and native diagnostics with flags absent. |
| FR-006 | Deliver guide, runnable static example and #96 SARIF mapping. Support direct static checks and actually static parts of mixed manifests selected through an existing provably offline path. Reject policy modes before dispatch if the selected invocation can execute a live or replay transport. Behavioral grading, errored outcomes, skipped runs, crashes and independent causes are never waived. |
| C-001 | Use the landed fingerprint algorithm unchanged. No source comment exemptions, provider calls for design/tests, SARIF renderer, comparison service, external fixture discovery or unconditional default-file loading. |
| NFR-001 | Deterministic output and diagnostics, no evaluator wall clock, protect privacy, safe explicit file mutation, Node >=22 compatible without a new dependency unless justified. |
| SC-001 | With N existing eligible findings baseline re-run exits 0 and marks N unchanged; N+1 exits 1 with exactly one new. Native informational-only finding remains harmless. A Heartbeat advisory that natively fails the check is actionable. |
| SC-002 | Positive and negative exact/glob, ambiguous overlap, invalid calendar values, duplicates, unmatched and expired entries, banned behavioral/errored matches. Explicit policy-mode I/O failure, including a requested report side-file failure, wins at exit 2. Prune precisely removes stale entries from a complete, unfiltered policy population and is idempotent. |
| SC-003 | Verify baseline and waiver on the same finding, mixed true native failures, unchanged ordinary streams and four native outcomes, separately counted suppressed occurrences, portable schema and installed semantic validator. |
| SC-004 | Execute guide offline with fixed date; check targeted suites, production/test strict TS, real CLI exit and report, docs and full CI. No claiming final outcomes in design. |
