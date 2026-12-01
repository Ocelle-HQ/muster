# Request budgets and offline plans

Muster #145, programme #142, delivery dependency #143. An operator can inspect proposed traffic without an endpoint and enforce one live-model allowance across a command.

| ID | Requirement |
| --- | --- |
| FR-001 | One explicit nonnegative safe integer limit per invocation, shared by every live model, arm, worker, tool and judge. Reserve immediately before forwarding once. Rejected/failed forwarded attempts consume one; refused dispatches consume zero. Fresh invocation starts fresh. Unlimited default preserves behavior. |
| FR-002 | Register shared flags on behave, memory, memory-utilization, crosslayer, heartbeat, skills, sop and tools run, and skills compare. Tools selection is a model call even though its private sender uses FetchFn. A2A run offers plan only. Purely static commands and Skills diff retain their interfaces. |
| FR-003 | On first denied call stop the affected execution, retain final outcomes of completed cases; report the interrupted case and all remaining selected cases cut off by the budget as errored in original order with stable reason request-budget-exhausted. Never fabricate trial outcomes, downgrade the error to a vote, invert it for controls, or claim a completed cassette. Emit nonzero execution-error status. Reaching the exact allowance after the last required call succeeds. Independently skipped and filtered cases retain their existing semantics. |
| FR-004 | --plan runs local selection, input validation and enrollment without constructing a client, reading endpoint credentials, contacting a service, recording/replaying exchanges or grading. Count selected cases, effective runs, primary/tool/judge/A2A requests per layer and totals. Distinguish exact scheduled requests on normal completion from conditional ranges and zero live replay spend. No spurious execution report. |
| FR-005 | Replay contributes zero even with limit zero; missing, stale and malformed replay retain their existing diagnostics/dispositions and never fall back to live. Record mode counts live dispatches and preserves publication guarantees. No flag changes native output or report bytes when omitted. |
| FR-006 | Document both options, examples, units, conditional gates, replay, Tools selection and A2A scope; use the existing optional v1 reason when #144 is available, otherwise existing evidence.error. |
| NFR-001 | Keep sequential behavior, redaction, offline tests, cassette schema and core-imports invariant. No dependencies, new runtime network, retries, token accounting or pricing. |
| C-001 | Offline design/implementation permitted against pinned sources. Hold merge and publication for #143; reconcile #77/#70/#98, #100–102 and #144 contracts before integration. |

## Success criteria

- SC-001 Script five single-call cases with cap three. Observe three forwarded attempts, two identified errored cases, consistent report counters, exit 2. Repeat cap five, zero, omitted, malformed, and two invocations in one process. Force an ordinary provider failure and verify its original classification and spent attempt.
- SC-002 Plan and scripted full run agree exactly on a deterministic manifest, with throwing client constructors/fetch in plan; exercise every command and both ends of conditional plan intervals, preserving filters, option overrides, ordering and nonzero input diagnostics. No endpoint variables or real network.
- SC-003 Exhaust between SOP swapped judge votes, during a memory-utilization blinded judge and during Tools selection; cover Skills compare result API, nested crosslayer clients, multi-turn partial completion and inverted controls. Preserve original redaction and raw response paths.
- SC-004 Cap-zero successful replay, missing/stale replay, denied recording, disabled/static and exact-limit completion produce distinct expected output and artifact behavior. Validate generated v1 JSON including case/suite/report counts. Verify docs and independent source/CLI audit.

## R4 acceptance refinements

SC-004 includes successful capped record, denied fresh recording after at least one completed case, denied overwrite of a complete prior suite, and injected publication failure. Compare full directory inventories and file bytes before and after; assert no staging debris. Exercise capped legacy behave as well as an enrolled recorder. SC-001 checks native/v1 identities at their actual aggregate granularity, including the single memory case, repeated SOP probe IDs in distinct rules and native compare query counters. SC-002 verifies local input preflight and needed replay metadata under throwing factories, including a recorded population that differs from manifest defaults. The dispatch contract defines these assertions.
