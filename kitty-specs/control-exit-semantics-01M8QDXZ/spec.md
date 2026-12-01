# Consistent discrimination-control outcomes

Issue #77 · product baseline `715ec67`

Skills currently treats the control's raw grading result as the suite outcome. A2A already treats a reached control verdict as a check of whether the grader can detect a known bad input. Adopt the latter intent at the Skills command boundary, using the existing #76 discriminator as the authority for acceptable evidence.

| ID | Requirement |
| --- | --- |
| FR-001 | In `skills run`, count a declared behavioral control as passed only when the existing `checkControlDiscriminated` accepts its raw verdict and cassette attempts have no staleness. Count a misbehaving control as failed even when the underlying grader reports a raw pass. |
| FR-002 | Preserve the raw boolean and full existing axis evidence for any control that reaches grading. Expose additive booleans `graderRawPassed` and `controlDiscriminated` only for declared controls that produce a raw verdict. `controlDiscriminated` equals `checkControlDiscriminated(raw).discriminated && !hasStale`. Omit both fields before grading, on skips and on undeclared cases. Native case `passed`, totals, human verdict and effective exit use the control outcome. The optional v1 report uses that same outcome and keeps raw evidence through named boolean measurements `graderRawPassed` and `controlDiscriminated` in the case’s `evidence.measurements`. Retain axis rates in the existing aggregate group. |
| FR-003 | Controls with zero observed runs on either axis, invalid thresholds, errors on either axis, stale replay, malformed dependencies, and a raw failure caused only by the near-miss axis cannot pass. An unavailable endpoint preserves the current skipped case, reason/shape, totals and exit. Other cases follow their established semantics. |
| FR-004 | Preserve the Skills grader's public raw verdict and warning, the direct CTS acceptance assertions (#76), and the fixture intent and data addressed by #73. A2A native and v1 outcomes remain unchanged, including #120's non-inversion of skipped, errored or inconclusive controls. |
| FR-005 | Document effective Skills control outcomes and the compatibility change to native `passed` and exit. Update only the affected legacy goldens, preserving exact unrelated bytes. |
| C-001 | No adapter or report schema changes, new flags, new transport, fixture migration, or other command changes. |
| NFR-001 | Tests run offline with deterministic native injection/fixtures. Cassette tests never reach network during replay. |

## Success criteria

- SC-001. Actual CLI red confirms a clean Skills control currently fails the suite, and a raw-pass control can leave the suite green. The correction yields native and v1 green for a clean discriminating control and red for a raw-pass control, with raw and axis evidence preserved. Assert v1 case status, case/suite/envelope counts and exit, case evidence booleans and original aggregate axis measurements. Human totals agree.
- SC-002. Missing/dead endpoint, targeted error on each axis, sparse observations, near-miss-only failure and stale replay cannot be credited as passed controls. Existing skipped, static and non-control evidence preserve established behavior.
- SC-003. Independent A2A controls demonstrate correct fail, raw false inversion, absence and error behavior are preserved, with native and v1 agreement. Direct Skills grader tests and #76 CTS remain raw. #73's fixture change can land independently.
- SC-004. Both strict checks, build, focused CLI/live-injected/fixture/report tests, exact legacy parity except authorized control rows, and canonical documentation gates pass. Hosted full tests and SonarCloud gate the exact head.
