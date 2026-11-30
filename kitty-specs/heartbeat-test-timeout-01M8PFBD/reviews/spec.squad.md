# Specification review — heartbeat fixture isolation

| Round | Outcome |
| --- | --- |
| R1 | Review identified missing resolver edge cases, incomplete restoration evidence, client construction versus chat activity, and ambiguity in the timeout proof. |
| R2 | Synthesis confirmed these findings against the shared resolver, fixture-suite tests and the reported defect. |
| R3 | Refutation confirmed each correction fits the test-only scope. No production or global test-budget change is required. |
| R4 | SC-002/003 now cover six endpoint states and the actual selected destination, exact presence/value restoration on return and throw, zero offline client construction and chat calls, and the same socket-free delayed case with only the budget varied and completed responses counted. |
| R5 | Independent verification passed all anchored criteria. |
| R6 | PASS. |
