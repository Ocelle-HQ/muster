# Tasks — Verify the vendored Spec Kitty schema

## WP01 — Verify schema provenance before profile discovery

One implementation lane, no dependencies. The verified schema closure and real adapter entry point ship in one green change. [Work package](tasks/WP01-verify-schema.md)

- [ ] T001 Establish baseline red and trust evidence (SC-001, SC-002).
- [ ] T002 Bind the four exact pin/digest pairs and compile one verified byte buffer per run (FR-001, FR-002, NFR-001, C-002).
- [ ] T003 Enforce adapter preflight and existing exit/citation contract (FR-002–004, C-001).
- [ ] T004 Prove tuple coverage, replacement, preflight order, restoration and output parity (SC-001–004).
- [ ] T005 Document trust updates and verify full distribution and test gates (FR-004, SC-005).

## Shared-file protocol

WP01 is the sole editor of its five owned product files. Node-norris on gpt-6.2-sol implements; reviewer-renata on gpt-6.2-astra reviews independently. Keep provenance references and red-probe logs in scratch, use the existing checked-in fixture bytes, and return evidence to the orchestrator. The orchestrator stages verified changes after scope/key checks, records activity and review state, integrates the lane, and records hosted results. The reviewer replays an unknown pin, a same-path change and both valid/invalid CLI behaviors independently. For an out-of-map requirement, return the exact dependency before changing it.

## Hand-back points

1. Report a scope conflict or missing substrate to the orchestrator before editing outside the declared paths. Keep unapproved changes outside the lane.
2. Once the restored candidate passes, return exact changed files, diff, gate counts, raw baseline/candidate status and stream evidence, trust-matrix results, and the two independent red mutations. The orchestrator records the Activity Log and starts independent review.
3. The reviewer independently checks the approved plan, both c425 annotated negatives, the historic citation, preflight ordering and saved parity. Hand back a clear verdict or precise blocking feedback. Hosted CI and Sonar belong to the clean PR head.

## Implement-phase orchestration

Materialize the finalized lane and bring coordination into it before WP01. Use heavy once per heavy command, sequentially. The orchestrator verifies the staged diff against owned_files plus any explicitly recorded allowance, and runs the staged key/path confinement check before committing and before integration. Reject private keys, private filesystem paths and personal email addresses in newly tracked evidence. The orchestrator owns status transitions, review feedback, staging, integration and GitHub actions. Fold temporary fixups and review changes into one green WP01 commit following the planning commit on fix/verify-vendored-schema; preserve the contributor's scoped changes. Regenerate generated mission state from authoritative Spec Kitty events using the supported CLI when needed. Keep scratch probes, raw logs, build products and coverage outside commits.
