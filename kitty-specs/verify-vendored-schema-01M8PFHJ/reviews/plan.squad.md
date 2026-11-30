# Plan review · issue #66

| Round | Findings and disposition |
| --- | --- |
| R1 | Correctness, compatibility and boundary reviews support the four-pair matrix and once-per-run verified buffer. Verification asked for independent rejection of both annotated digests under c425, precise historical citation evidence, and complete raw baseline comparisons. The trust table's ownership and type needed to be explicit. |
| R2 | Preserve the digest results and existing failure ordering. Specify the immutable table, four accepted pairs, both historically unauthorized annotations, and parity for every unmodified T001 case. |
| R3 | The same canonical bytes legitimately validate under both known commits; content alone cannot select the citation. A test checking just one annotation would miss an accidentally allowed second variant. A normalized JSON diff would miss stream changes. |
| R4 | Plan now requires the full selected historical commit in a relocated raw-schema finding, separate fixture/example rejection under c425, readonly per-pin digest sets, and raw stdout/stderr/status comparisons in both modes for all T001 parity fixtures. The intentional tamper control has its own expected outcome. |
| R5 | Independent review confirmed complete digest binding, raw parity, and verification before profile discovery. |
| R6 | PASS. Offline provenance and adapter compatibility are covered explicitly. |
