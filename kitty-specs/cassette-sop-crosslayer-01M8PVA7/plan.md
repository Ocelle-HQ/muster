# Implementation plan

Feature branch feat/cassette-sop-crosslayer, product 9dc65d5, final target main. The scope is M17 (#100). Execution follows independent design acceptance. The behavioral contract specifies the exact IDs, counts and failure semantics.

## Technical Context

**Language/Version**: TypeScript 6.0.3 strict on Node 22.23.5.
**Primary Dependencies**: Existing frozen pnpm 10.27.0 lockfile and Vitest 4.1.9. No new runtime dependency.

TypeScript 6.0.3 strict, Node 22.23.5, pnpm 10.27.0, Vitest 4.1.9, frozen lockfile and existing offline store. Reuse shipped Commander, yaml, SHA-256/canonical JSON, M16 makeCassetteClient and resolveExecutionSource, #102 CLI cassette session/publication, and #92 report projections. No new dependency, schema, image, action, endpoint or deployment. Constrain any shared-helper additions to neutral typed information needed by consumers. Synthetic providers and existing local fixtures only. Keep Git and hosted actions under orchestrator control.

## Implementation concerns

| Concern | Owner | Native seam and proof |
|---|---|---|
| IC-01 source/validation/identity | WP01 | In a new CLI-private SOP/crosslayer binding, reuse #102 register/validate/session/finish rather than copying filesystem or privacy logic. Factory receives an ordered plan of actual logical cases after existing native manifest/registry selection; preflight all counts/conflicts before grading/client construction. Digest physical IDs and keep mapping to raw native coordinates invocation-local. Grant read-only recorded provenance to the session if needed; coordinate exact helper lines with #101. |
| IC-02 SOP | WP01 | Optional scoped-session callback from doSopRun through runManifestSuite and dispatchProbeVerdicts; construct source once after registry load if eligible. Acquire per-(rule,probe) client and effective k, keep native sequential grading, direct client API, linting, existing report capture and #90 timing. Carry typed misses in private details for effective grade and human/v1 diagnostics without widening frozen shapes. |
| IC-03 crosslayer | WP02 after WP01 | Enroll selected eligible native cases once from runManifestWithEvidence after load/filter. Replay bypasses auto-fallback, endpoint-required validation and both key prechecks only for behavioral calls actually served by cassette. Record selects native manifest/env endpoint and validates real live requirements. Pass two explicit case-bound phase clients through runBehavioralCase/runRuleSurvival/runBaseline/runComposed/runAdversarialProbe; original API/default calls remain available. Inject normal public CLI test client factory on opted-in record. Validate before any case, including conflict on later treatment. Verify static cases remain native, behavioral arrays and attribution unchanged. |
| IC-04 truthful result | WP01 SOP, WP02 crosslayer | Reuse native case run/grade/evidence. A miss overrides effective result; always complete siblings. Preserve underlying native measurements, counts/summary, error/skip distinction and same-run #92 projection. Abstract only source plumbing; never move grading, source precedence or storage into M16. |
| IC-05 evidence | WP03 | Per-command real CLI recorder with synthetic sources, actual portable fixture inputs, frozen clock, two independent checkout/regeneration roots, direct binary in cleared environment with forbidden transport, missing subject/judge/phase data, malformed/config and inverted controls. Compare unchanged report and cassette fixtures, baseline OS triples and opt-in v1. |

## Boundaries and release

Before implementation WP01 captures historical same-root comparisons. For each package run its focused tests and both strict compilers. Final package builds and runs full coverage including NI-001/002/003, canonical citations and register, and pack smoke using checkout fixtures if outside the package whitelist. Capture original test failure and restored green for each new seam. No product HTTP changes, new package export or native rubric changes. If protected publisher reuse would require an incompatible signature or schema change, return the exact gap for coordination before edits. Independent implementation review, final CI and hosted Sonar are release gates.
