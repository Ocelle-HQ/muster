# M22 integrated pre-merge review

Reviewed feature base `0e1b89b` through `79ff761`, including the actual integrated collector consumer, scoring, CLI, tests, packed examples and user documentation against #135 and the signed design.

| Round | Evidence and scope |
| --- | --- |
| R1 | Three independent charter-loaded GPT-6.2 Sol reviewers. Architect Alphonso checked M21/CI/package compatibility (R1-L1.md), Reviewer Renata checked parsing, scoring and split summaries (R1-L2.md), Designer Dagmar checked terminal results and the installed walkthrough (R1-L3.md). |
| R2 | GPT synthesis seat applied the written Synthesizer Sam procedure with loaded Curator Carla consistency guidance because the installed doctrine lacks Sam. R2-merged.md. |
| R3 | Independent GPT-6.2 Sol refuters challenged proposed rejections and retained findings against signed requirements and executable behavior (R3-refute-A.md / R3-refute-B.md). |

R1 reported five severity-2 observations and one severity-1 observation. R2 merged them into three severity-2 and one severity-1 items. R3 upheld M1 and M2, overturned the proposed rejection of M3 after replaying the standalone driver, and rejected M4. The bundled walkthrough already identifies the predefined fixture outcomes. No changes were made inside the report-only rounds.

| Finding | Confirmed evidence before remediation |
| --- | --- |
| M1, sev2 | Human split summaries displayed zero scheduled hits as `0/0` without marking accuracy unavailable. Machine summaries correctly returned null. |
| M2, sev2 | Split summary error and missing counts covered eligible labeled rows. Their human label did not identify that cohort. Excluded and ambiguous-only cases correctly retained error and missing observations at row level. |
| M3, sev2 | The standalone scripted transcript printed the 3/6 tuning total twice without distinguishing the sources or showing the two opposite per-case expected-hit changes it had verified. |

# Integrated R5 · Reviewer Renata

Reviewed base 0e1b89b to HEAD 6f2084c7bf8a36cdbfb55599c63efa9bfec40ee2. Loaded reviewer profile and checked R2, both R3 refutations and the repair evidence against source and independent executions.

| Finding | Status | Evidence |
|---|---|---|
| M1 | Closed | src/cli/skills-diff.ts:99–102 labels null split accuracy. Independently ran the built public CLI on both the R3 ambiguous pair and an unchanged R3 labeled operand compared with itself. Each showed unavailable accuracy; each JSON unassigned baseline accuracy was null. |
| M2 | Closed | src/cli/skills-diff.ts:102 scopes coverage to scored eligible labeled rows; :88–89 keeps side coverage. Both independent public invocations showed zero scoped errors/missing while each raw side showed one endpoint_error and two missing. Comparator totals use the scored filter at src/adapters/skills/diff.ts:103–108. |
| M3 | Closed | examples/skills-diff/scripted.mjs:155–173 prints explicit fresh and saved phases, raw per-side skill counts and labels. Independently ran the driver, exit 0. Fresh tuning 3/6 to 3/6 showed both query texts and opposing 1/3→2/3 and 2/3→1/3. Freeze followed request 12. Fresh held-out 8/9→9/9 preceded separately labeled saved replay. Driver asserts 36 total requests. |
| M4 | Rejection upheld | README.md:101–102,127 and examples/skills-diff/README.md:3,15 identify the example's scope; standalone transcript explicitly identifies predefined replies. |

Fresh #135 sweep covered native validation and reconstructed counts (src/adapters/skills/diff-evidence.ts:57,101,141,174), scheduled eligible scoring, all row reasons, coverage, ambiguity and split mapping (src/adapters/skills/diff.ts:46–50,64–87,99–108,112–128), operator/BYOM and independent held-out manifests (examples/skills-diff/README.md:19,52,63–69), and exact request assertions (examples/skills-diff/scripted.mjs:119–125). Additional machine invariance check: took both shipped files, independently reversed their query, attempt and confusion arrays, and obtained byte-identical public JSON with the tuning split mapping. Original public JSON also matched the pre-repair squad binary byte for byte for the shipped pair. The diff probes ran with both credential aliases absent. Loopback observations are predefined and verify output and chronology only.

PASS. No fresh finding or residual severity. No repository or Git edits.

## R6 verdict

PASS at `6f2084c7bf8a36cdbfb55599c63efa9bfec40ee2`. The orchestrator routed all three confirmed findings to a separate remediation dispatch. Independent GPT-6.2 Astra Reviewer Renata verified every fix and conducted a fresh sweep. No residual findings or carry-forward items. No additional operator decision was needed.

Landing remains conditional on independent Ocelle landing approval and green CI, as authorized in [TD-1](../decisions/DM-01M8PMGAJ1DRVA0D867TK64EQY.md).
