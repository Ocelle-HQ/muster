# Plan review · issue #92

| Round | Evidence and disposition |
|---|---|
| R1 · review lenses | Challenged product-base capture and stream scope, nested timing, semantic bucket validation and writer safety. The scratch baseline now covers 38 input rows × two modes on the exact product base. |
| R2 · synthesis | Consolidated concerns into five work items below. |
| R3 · refutation | Confirmed that injected output sinks miss external process writes, fixed timestamps alone do not vary nested durations, and a correct total can hide a wrong bucket. Retained the optional-arm and destination-preservation controls. |
| R4 · plan author | Updated plan and research with the dispositions below. |
| R5 · independent verification and fresh sweep | Verified all five dispositions and all 228 baseline hashes. No residual blocker. |
| R6 · orchestrator gate | PASS. |

| Finding | R4 disposition |
|---|---|
| Legacy baseline | Record base 37782d5, 76 process triples and toolchain. Compare paired subprocesses at identical absolute paths without stripping bytes. |
| Timing | Add graded SOP control with independent advancing clocks for nested measurements. Retain observed zero-probe control as separate evidence. |
| Semantic totals | Add fixed-total wrong-bucket mutation with mixed trial outcomes and top-level aggregator assertions. |
| Crosslayer arms | Separate all-three positive fixture and absent optional adversarial trials. |
| Writer | Preserve input/unrelated files and permit replacement only of a validated same-identity report. Test exclusive temporary creation and injected post-creation failure, cleanup and prior-destination preservation. |
