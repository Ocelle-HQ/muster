# M22 specification review

The squad reviewed [spec.md](../spec.md) against #135 and M21 at base `0bd6bcb6`. Initial spec SHA-256 `11b2bb1f82a99003259d627936b5421dd5bee0b7b6a810be59fe2545753e81b2`. The phase author revised it to `c7a74d89f7907135c50090fedcb57193073172ee2784b780accbef92cd77ac0e`.

| Round | Independent seat and working source |
| --- | --- |
| R1 | GPT-6.2 Sol, Architect Alphonso (M21 compatibility, R1-L1.md), Reviewer Renata (observational validity, R1-L2.md), Designer Dagmar (maintainer workflow, R1-L3.md). All loaded their charter profiles. |
| R2 | Synthesis seat, GPT, checked M21 source against the three reports. The installed charter lacks Synthesizer Sam. Curator Carla supplied the consistency lens for Sam's synthesis role. R2-merged.md. |
| R3 | GPT-6.2 Sol, independent A and B passes. R3-refute-A.md and R3-refute-B.md. |
| R4 | Planner Priti, phase author. R4-dispositions.md. |
| R5 | Independent GPT-6.2 Astra, Reviewer Renata. R5-r1.md. |

R1 reported one sev4, seven sev3 and three sev2 observations. R2 merged these to one sev4, six sev3 and three sev2 rows, including one proposed rejection. R3 reduced A1 to sev2 because the existing spec already disallowed causal claims. It sustained B1–B7 with narrower readings, rejected B8's layout prescription and sustained B9's exit handling while rejecting a mandatory operand rename. No operator Decision Moments.

# R5 independent review · Reviewer Renata

Point-cut: kitty-specs/skill-description-comparison-01M8PKP0/spec.md (all line references below refer to this file). Loaded the reviewer-renata charter. Compared the R2 rows and R4 decisions directly with the current artifact.

| ID | Status | Verified evidence |
|---|---|---|
| A1 | Closed | spec.md:37 explicitly identifies predefined replies and limits interpretation to arithmetic. |
| B1 | Closed | spec.md:38 identifies the native global order, auto tool choice and empty sampling, and requires synthetic alternatives for incompatibility checks. |
| B2 | Closed | spec.md:38 distinguishes attempted from scheduled and diagnostic names from offered references. spec.md:40 pins the arithmetic. |
| B3 | Closed | spec.md:39 defines usable and unresolved identity shapes and requires tests against echoing malformed URLs. |
| B4 | Closed | spec.md:40 requires directly linked hit and error deltas and qualifies a recovery. |
| B5 | Closed | spec.md:41 exercises a wrong selection moving to abstention at equal expected-hit counts. |
| B6 | Closed | spec.md:42 gives flag, array schema, values, ID scope, and duplicate rejection. |
| B7 | Closed | spec.md:37 orders both held-out captures after the freeze with separate input manifests and an explicit chronology check. |
| B8 | Rejection upheld | spec.md:13 and spec.md:27 define required figures and per-query visibility. Issue #135 imposes no visual hierarchy. |
| B9 | Behavior closed, rename rejection upheld | spec.md:37 covers capture exits 0/1/2. spec.md:10 and spec.md:42 pin diff exit 0 despite a regression. Issue #135 prescribes no operand name. |

Fresh sweep against #135: the unchanged overall fixture, identifying texts and skill count exchanges appear at spec.md:27. Alignment and eligibility are covered at spec.md:11 and spec.md:28. Scoring, abstention, error and missing handling appear at spec.md:12–14 and spec.md:29–30. Exact-payload collection and credential-free comparison appear at spec.md:9–10 and spec.md:30. The BYOM operator example, held-out workflow and deterministic arithmetic appear at spec.md:15, spec.md:21, spec.md:27 and spec.md:37.

Fresh findings: none. No outstanding severity. PASS for the specification point-cut only.

## R6 verdict

PASS. All nine retained fixes verified. No residual findings above sev3. Carried to planning: decide terminal layout under FR-005 and SC-001. No earlier-artifact errata.
