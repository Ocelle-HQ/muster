# Research

| Source | Baseline observation and decision |
| --- | --- |
| src/core/cassette/client.ts, types.ts, store.ts | M16 supports chat and raw tool overloads, case/request hash/ordinal identity, complete JSON tool results and canonical records. Store reads catch any read error; preflight at the CLI boundary distinguishes absent files and faults. Preserve core interfaces and semantics. |
| src/core/execution-source.ts | Cassette configured replay takes precedence over any endpoint. Use it before adapter endpoint lookup, key checks or client construction. |
| src/adapters/skills/trigger.ts and doSkillsRun | makeToolClient projects raw results to tool names, and the native scorer catches individual transport errors. Decorate below projection and observe typed stale before catch. Keep createDiscriminationControl live endpoint resolution intact. |
| src/adapters/heartbeat/index.ts and doHeartbeatRun | Repeated chat requests are sequential, single-message exchanges, with grader-specific prompt state where applicable. Test ordered responses across repeats without adding new dialogue. Threshold uses ceil(passThreshold × runs). |
| Current heartbeat skip text | The exact baseline names both MUSTER_ENDPOINT and MUSTER_BASE_URL, unlike the historical wording in #101. Compare against current bytes. |
| src/cli/memory-cassette.ts at baseline | Establishes safe run counts, metadata preflight and stale handling. It is a chat-only memory-owned integration. Reuse core primitives without editing memory's route or module. |

The baseline has no neutral reusable publication helper. The memory-specific custody code is outside this issue’s scope. A private write-once path can rely on exclusive publication of staged files and only clean up identities it published. Regeneration targets fresh roots and controls the clock at the process/test boundary so no timestamp override is exposed in production CLI. Synthetic loopback transport uses benign scripted raw responses. Offline replay clears endpoint, deprecated alias and key. An independent guard detects unintended live construction or requests. Follow the Ocelle workspace and squad references for isolation, handbacks and independent review.
