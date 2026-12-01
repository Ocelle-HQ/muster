# Cassette record and replay for skills and heartbeat

Mission M18 / #101. Product baseline 9dc65d5. Depends on M16 / #99.

## User scenarios

An evaluator records skills and heartbeat suites, clears MUSTER_ENDPOINT, MUSTER_BASE_URL and MUSTER_API_KEY, and reproduces the recorded verdicts offline. Skills exercises complete tool-call and no-call payloads. Heartbeat exercises action-diff, idempotency and quiet-ack. Static-lint and interval-config result objects retain their native bytes. An evaluator replays a partial, empty or absent cassette and gets actionable failed verdicts and continued suite execution. Existing users receive their original output and transport decisions with no flags.

## Requirements

- **FR-001**: Register --cassette <dir> with exactly one of --record and --replay on the existing skills run and heartbeat run commands. Accept a positive safe-integer --runs with cassette modes. Validate before provider work. Use M16 execution-source precedence so replay reaches neither provider factory nor live alias/key resolver. Record requires live configuration when behavioral cases are selected.
- **FR-002**: Decorate the raw skills transport before native tool-name extraction. Persist the complete JSON response including a no-call result, in the existing M16 tool exchange variant. Identical messages with differing tools must yield different keys. Preserve current flags-free transport, factory and control behavior.
- **FR-003**: Bind a chat session per behavioral heartbeat case across its ordered response loop. Retain current graders and request order. Keep static and interval cases native.
- **FR-004**: Indexed case counts govern replay. Reject explicit conflicting counts. Missing index entries use explicit or native case counts so attempted missing exchanges produce typed staleness. Count each stale attempt as failed and force effective case failure even when the native threshold would pass. Preserve observations and continue later cases. Stale is distinct from skipped.
- **FR-005**: Preserve legacy native output, reasons, warning and exit status without new options. When behavioral replay is attempted, --replay itself marks cassette origin in native human and JSON output, without requiring --report or another flag. Static-only and no-flags output carry no replay marker. Replay bytes remain stable with timing disabled. The marker makes no claim of live equivalence.
- **FR-006**: Preserve M16 schema, hashing, canonical JSON and tool response fidelity. Distinguish missing evidence from malformed cassette input. Keep key, key environment name and full endpoint URL out of recordings, including nested payloads, and publish synthetic regenerable fixtures for both commands. Recording never replaces an existing target. Roll back this invocation’s publications on precommit failure and preserve native verdicts if postcommit cleanup requires a warning.

## Success criteria

- **SC-001**: Real CLI record/replay covers full tool-call and no-call responses plus different tools with identical messages.
- **SC-002**: No-env real CLI replay exercises all three behavioral heartbeat families and proves repeat order and byte-identical static / interval results.
- **SC-003**: Missing, empty and partial replay controls fail without skip or transport fallback and continue later work. Invalid flags, malformed input and count conflicts exit 2.
- **SC-004**: Two runs of each replay have identical verdict JSON. No-flags byte comparisons include native warning and skip text, and cassette files contain no sensitive sentinel.
- **SC-005**: Document synthetic regeneration and prove exact cassette trees regenerated independently under two fresh roots with fixed provenance time. Strict typing, full test suite, NI invariants, canonical docs and hosted SonarCloud pass.

Out of scope are M16 format/decorator/semantics, all other command groups, report schema changes, wider alias behavior, #76 control behavior and #103 mock migration.
