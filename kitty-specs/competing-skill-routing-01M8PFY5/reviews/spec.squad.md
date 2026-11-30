# M21 specification review

R1 GPT seats: Reviewer Renata (feasibility), Architect Alphonso (CI/compatibility), Designer Dagmar (design). R2 Synthesizer Sam, R3 high/low refuters, R5 Reviewer Renata. R2: seven FIX (two sev4, three sev3, two sev2). R3: all seven retained with the shared packaging row narrowed. No Decision Moments.

| Finding | R5 | Revised spec evidence |
|---|---|---|
| 21-S1, sev4 | verified | FR-005 and acceptance distinguish absent, usable and indeterminate endpoints. Same-origin custom paths cannot imply comparable identity. Invalid and secret-bearing URLs are covered. |
| 21-S2, sev4 | verified | FR-003 and production-command acceptance distinguish body-read and parse errors, exercise redaction and continue the run. This targets the current [client](../../../src/core/behavioral/client.ts). |
| 21-S3, sev3 | verified | FR-003 applies refusal, legacy and completion checks before cardinality; explicit null is malformed. |
| 21-S4, sev3 | verified | FR-001 and acceptance isolate existing [name and description checks](../../../src/adapters/skills/validate.ts) and reject unknown manifest keys. |
| 21-S5, sev3 | verified | FR-005 covers escaped names, human totals, ambiguity, unavailable accuracy and absence. |
| 21-S6, sev2 | verified | FR-004 and acceptance pin pair ordering, distinct ordered IDs, repeat base, alias behavior and ambiguous errors. [Endpoint resolver](../../../src/core/endpoint-env.ts) |
| X-S1, sev2 | verified | Final acceptance requires shipped standalone worked inputs, the same manifest offline/live and the baseline CI gates. |

Fresh sweep against #134, downstream #135 and baseline 5d1855f found no new findings. R5 recommends PASS. This verifies the [specification](../spec.md); executable checks belong to implementation.
R6 PASS. All anchored findings verified. Follow-up items at severity 2 or lower carry to planning.
