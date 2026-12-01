# Skills discrimination-control near misses

Issue #73 · Product base `715ec67`

The rigged Skills control includes eight realistic should-trigger inputs. Each current near-miss input repeats the distinctive token in the rigged tool description. This gives a model a lexical cue unrelated to the purpose of the near-miss axis.

| ID | Requirement |
| --- | --- |
| FR-001 | Rewrite the eight committed near-miss inputs in `fixtures/skills/trigger-queries/rigged-impossible-queries.yaml` as realistic adjacent requests. Pair each with the corresponding existing should-trigger topic. |
| FR-002 | Keep the fixture identity, normative source, threshold and eight original should-trigger strings and order. The new near-miss inputs contain neither the distinctive control marker nor numbered placeholders. |
| FR-003 | Extend the existing offline fixture-backed CTS test to catch reintroduction of the marker while preserving its grader discrimination assertions. |
| FR-004 | Remove the obsolete explanation in the example YAML that identifies the canonical bad fixture as an outstanding issue. Preserve all example data and its explanation of lexical matching. |
| FR-005 | Route the existing deliberately misbehaving CLI test mock by membership in the canonical fixture’s should-trigger axis. Keep the rigged-tool guard and prove a genuine control pass and warning. |
| C-001 | Fixture, comment and existing test changes only. Do not change runtime code, CLI, grader, counters, tool description, examples data, report/cassette fixtures or dependencies. |
| NFR-001 | Proof runs offline with the existing injected no-call client. It demonstrates fixture shape and the grader's ability to fail, with no claim about live model discrimination. |

## Success criteria

- **SC-001** Eight unique realistic near misses appear in one-to-one topic order, with an explicit review of each pair. The fixture retains both axes at eight and all original non-near-miss values.
- **SC-002** The added assertion fails against the old fixture on marker overlap and passes after replacement. A disposable restoration of one marker-bearing input fails the same assertion.
- **SC-003** Under the fixed no-call client, the existing should-trigger result remains below threshold and the overall control remains false. Under the deliberately misbehaving CLI mock, the genuine control still passes, is marked as a control, and emits the existing warning. Confirm no runtime or example data diff.
