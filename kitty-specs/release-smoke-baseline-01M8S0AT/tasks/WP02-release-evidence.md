---
work_package_id: WP02
title: Enforce same-candidate release smoke and retain measured QA evidence
dependencies:
- WP01
requirement_refs:
- FR-003
- FR-004
- FR-005
- C-001
tracker_refs: []
planning_base_branch: feat/wave-3-177
merge_target_branch: feat/wave-3-177
branch_strategy: Planning artifacts for this mission were generated on feat/wave-3-177. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/wave-3-177 unless the human explicitly redirects the landing branch.
subtasks:
- T004
- T005
- T006
- T007
history: []
agent_profile: node-norris
authoritative_surface: .github/workflows/release.yml
create_intent:
- scripts/release-smoke-evidence.mjs
- qa/release-smoke/pack-lock.json
- qa/release-smoke/requirements.lock
- qa/release-smoke/spec.md
- qa/release-smoke/tasks/WP01-cases.md
- qa/release-smoke/README.md
- tests/scripts/release-smoke-evidence.test.ts
execution_mode: code_change
model: gpt-6.2-astra
owned_files:
- .github/workflows/release.yml
- scripts/release-guard.mjs
- tests/scripts/release-guard.test.ts
- scripts/release-smoke-evidence.mjs
- qa/release-smoke/pack-lock.json
- qa/release-smoke/requirements.lock
- qa/release-smoke/spec.md
- qa/release-smoke/tasks/WP01-cases.md
- qa/release-smoke/README.md
- tests/scripts/release-smoke-evidence.test.ts
tags: []
agent: "codex"
shell_pid: "649288"
---

# Wire the real evidence gate

- **T004.** Record ratifiable QA exit criteria before execution; pin upstream repo, full commit, MIT license, exact two asset hashes and hash-locked Python dependencies. Cache outside test execution, verify before use; no unpinned network bootstrap. Use WP frontmatter requirement_refs and exact JUnit classname::name pairs. In a per-run directory call qa_result_ingest.py then qa_carrier_lint.py. Check exact cardinality, outcomes and coverage; generate accurate go/no-go test-report.md even on an unusable input.
- **T005.** Guard both existing semantic-release admission paths with current-run successful non-simulated SHA/version/tarball evidence, safe retained-artifact success, plus the formal native QA prerequisite for real publication. Isolate write tokens, OIDC/checkout auth and the controlled model key in separate steps/jobs. Candidate checkout cannot publish. Preserve existing verify-only and image handoff. Fail visibly for a skipped smoke while prospective release remains current. Artifact upload uses always() and an explicit allowlist; cancellation may prevent upload and always blocks publish.
- **T006.** In no-publish tests use the shared gate and injected publisher spy, never the real semantic-release function. Healthy candidate reaches only the rehearsal boundary; regressed candidate, disabled/missing native acceptance, failure, cancellation, skip, stale SHA/version, substituted tarball, missing upload and missing controlled enablement block official publish. Exercise controlled outcome validation using synthetic fixtures or a trusted test-only adapter, no model service. Verify original latest/provenance/hold semantics.
- **T007.** Re-run current release guard tests, both strict TS checks, focused tests and workflow lint, check PR CI remains offline. Give exact staged proof and explicit blocker to operator; do not write native preset state on behalf of an incompatible tool, enable Release, dispatch a workflow or close #177.

WP02 completion is the local/structural handback only: preserve both locally generated rehearsal bundles and tested upload conditions. List the still-pending hosted CI artifact pair in the handback. An authorized later nonpublishing rehearsal must retain the successful and regressed bundles; no live dispatch is permitted in this work package.

## Activity Log

- 2026-12-01T15:00:19Z – codex – shell_pid=633937 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Thirty-two focused tests and both strict checks pass. Actual pinned evidence tools scored healthy four of four and real simulated failures three of four. Actionlint passes. Native QA activation and hosted nonpublishing evidence remain blocked; no dispatch.
- 2026-12-01T15:09:19Z – codex – shell_pid=633937 – Thirty-two focused tests and both strict checks pass. Actual pinned evidence tools scored healthy four of four and real simulated failures three of four. Actionlint passes. Native QA activation and hosted nonpublishing evidence remain blocked; no dispatch.
- 2026-12-01T15:09:22Z – codex – shell_pid=649288 – Started review via action command
- 2026-12-01T15:10:26Z – user – shell_pid=649288 – Independent exact archive reproduced 31 staged offline tests and all eleven frozen paths. Current candidate, workflow and attempt checks, artifact custody, native prerequisite and publish hold verified. Hosted rehearsal evidence and native activation are still pending.
