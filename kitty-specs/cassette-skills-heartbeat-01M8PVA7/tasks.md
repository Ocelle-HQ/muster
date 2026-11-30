# Work packages

| WP | Dependency | Scope | Gates |
| --- | --- | --- | --- |
| WP01 | None | Skills and private cassette helper | FR-001/002/004/006, skills focused gates |
| WP02 | WP01 | Heartbeat cassette seam | FR-003/004, heartbeat focused gates |
| WP03 | WP01, WP02 | Synthetic fixtures, documentation and evidence | FR-005/006, SC-001–005 and exact consolidated CI |

Formal claims precede product edits. Work packages use independent review and hand back exact paths, commands and results.

## WP01 — Skills raw tool cassette and private session

Dependencies: none. [Work package](tasks/WP01-skills.md)

- [x] T001 Validate mode, counts, IDs and M16 metadata. Distinguish absent recordings from malformed or unexpected I/O. Use write-once staged exclusive publication, index-last commit, identity-guarded precommit rollback and postcommit cleanup warning with unchanged native verdict. Inspect raw JSON keys and values for credential, key environment name and full endpoint echo. Implement explicit replay source preflight.
- [x] T002 Decorate raw tool calls before the existing name mapper. Set effective run and stale results while preserving native grading and default factory/control behavior. Do not call a provider factory or read endpoint/alias/key in replay.
- [x] T003 Test exact raw tool and no-call round-trip, identical messages with different tools, an absent directory, a middle stale miss and later case, indexed count/conflict, invalid metadata and raw tool JSON key/value secret sentinel refusal. Inject one precommit publication fault after a case is linked. Prove owned additions are removed, foreign files and an existing suite are not changed, and an existing target cannot be replaced. Inject a postcommit cleanup fault and verify a safe warning plus unchanged native verdict and exit. Assert that --replay alone marks attempted behavioral playback in human and JSON output, including stale, and that static-only and no-flags outputs are unmarked. Use a near-miss query for which a no-call would otherwise be compliant and assert a miss fails it; compare an unaffected sibling’s native result. Run focused tests and both strict type checks and hand back the case-session API.

## WP02 — Heartbeat per-case session and effective outcomes

Dependencies: WP01. [Work package](tasks/WP02-heartbeat.md)

- [x] T004 Dispatch only the three behavioral families with per-case replay/record sessions. Keep one client across each grader's original sequential requests. Apply indexed counts through native threshold logic. Static and interval remain native.
- [x] T005 Bypass endpoint/provider/alias work for replay. Capture typed stale before native catch, keep observations, mark the effective case failed and non-skipped and continue. Preserve default paths and exact warning/skip bytes.
- [x] T006 Focused controls cover ordered responses for the three families, effective altered count, indexed conflict, static/interval byte parity, partial and empty replay, and no provider construction. Construct a quiet-ack case where the native threshold still passes despite one miss. Effective outcome must fail, and an unaffected sibling must retain its result bytes. Assert native human and JSON replay markers with --replay alone, including stale, and no marker for static-only and no-flags selections. Run focused tests and both strict checks.

## WP03 — Synthetic fixtures and acceptance evidence

Dependencies: WP01, WP02. [Work package](tasks/WP03-evidence.md)

- [ ] T007 Use actual CLI record against a scripted loopback provider for structured tool and no-call skills cases and all three behavioral heartbeat families with static and interval controls. Document the regeneration command, write-once destination rule and controlled provenance time. Generate twice under separate fresh roots with identical synthetic inputs and fixed time. Compare the exact relative path sets and bytes, including suite indexes.
- [ ] T008 Replay each twice with endpoint, alias and key absent. Assert exact verdict bytes, tool payload equivalence, order, effective count, absent/empty failure, middle stale failure and later-case execution. Assert unused transport, invalid input exit 2 and clean recordings including credential, env-name and endpoint sentinels. For each CLI verify native human and JSON replay markers without --report, including stale, and their absence in static-only and no-flags output. Retain evidence that a postcommit cleanup fault emits only a safe warning and preserves native verdict and exit.
- [ ] T009 Compare baseline and candidate no-flags stdout, stderr and status including alias warning and native skips. Compare heartbeat static/interval results. Run build, both strict checks, one full coverage run including NI and both canonical docs checks. Hand back exact commands and await hosted SonarCloud at consolidated head.
