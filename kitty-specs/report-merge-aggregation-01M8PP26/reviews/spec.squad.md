# Specification review · #94

| Round | Disposition |
| --- | --- |
| R1 | Correctness found contradictory root verdicts in stock-valid inputs and independent final-validation controls missing. Boundary found a gap between file discovery and opened-file identity. Integration verified JSON-only merge and namespace compatibility with #93. |
| R2 | Preserve exit 2 and failed/false root verdicts for any population. Require controlled file identity, protective output handling, and separate source and final validation tests. |
| R3 | A singleton positive counterexample can be structurally valid despite a contradictory root. Existing hash-based layer writer cannot publish a named merge result unchanged. A malformed input alone does not prove the final boundary. |
| R4 | Author clarified FR-005/011, conservative precedence, separate red controls, selected stable root, no-follow open and matching handle identity, and prior-output protection. |
| R5 | Independent correctness and boundary rechecks cleared the revised specification and directory contract. |
| R6 | PASS. Carry verdict precedence, output boundary controls, and file identity into the plan. |
