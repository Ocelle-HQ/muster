# Research

At product baseline 715ec67 (planning clone HEAD 73baee7), an independent offline probe called the real CLI with explicit Skills tool-client injection and an A2A transport sentinel. Evidence is in adjacent probe-77/results.log and the emitted v1 reports.

| Scenario | Baseline observed |
| --- | --- |
| Skills ordinary sibling healthy, control refuses all calls with zero errors | Suite exit 1; control raw false, should-trigger false and near-miss true; v1 counts 2 passed / 1 failed. |
| Skills tool called on should-trigger axis only | Suite exit 0; control raw true, both axes true and existing model-quality warning. |
| Skills tool called on both axes | Suite exit 1; should-trigger passes, near-miss fails; raw false does not prove expected control discrimination. |
| Skills configured synthetic transport throws | Suite exit 1 with failed cases and retained errors on both control axes. |
| Skills absent endpoint | Suite exit 0 with static pass and two skips; native skipped records retain their historically true passed flag, whereas v1 counts them as skipped. |
| A2A offline rigged controls, live endpoint absent | Exit 0; 2 effective passes preserve raw false and 3 live skips remain skips. |
| A2A healthy static card declared as a control | Exit 1; effective false preserves raw true. |
| A2A configured synthetic dead endpoint | Exit 1; static controls still pass and 3 live controls remain errored. |

`checkControlDiscriminated` already verifies observed runs on both axes, zero errors, finite rates, strict should-trigger under-threshold and raw false (#76). Reuse it rather than duplicating a raw negation or introducing independent acceptance. #73 adjusts test fixture content and the mocked should-trigger membership; its predicates and data should remain separate. Existing affected app-layer test assertions must be retargeted to effective and raw fields without undoing that work.

Legacy corpus contains two configured Skills rows affected by a clean control even where a non-control sibling remains failed. The skipped fixture reports use cleared environment and should remain byte-identical.
