---
work_package_id: WP02
title: Guard and verify new-scope releases
dependencies: []
requirement_refs:
- FR-004
- FR-005
- FR-006
- C-001
- NFR-001
tracker_refs: []
planning_base_branch: feat/ocelle-npm-scope
merge_target_branch: feat/ocelle-npm-scope
branch_strategy: Planning artifacts for this mission were generated on feat/ocelle-npm-scope. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/ocelle-npm-scope unless the human explicitly redirects the landing branch.
subtasks:
- T005
- T006
- T007
- T008
history: []
agent_profile: node-norris
authoritative_surface: .github/workflows/release.yml
create_intent:
- scripts/release-guard.mjs
- tests/scripts/release-guard.test.ts
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- .github/workflows/release.yml
- AGENTS.md
- scripts/release-guard.mjs
- tests/scripts/release-guard.test.ts
tags: []
agent: "codex"
shell_pid: "419583"
---

- T005. Freeze evidence and prove current false-green path using fake inputs only. Cover wrong package/scope/SHA, unsuccessful CI and unauthorized bootstrap.
- T006. Implement exact source selection, deterministic guard and semantic-release integration. Exercise latest releasable no-op (red), initially stale and late superseded (explicit summary), actual no-release, verified same-SHA retry, mismatched/wrong/absent provenance, failure and timeout. Use injected fake registry inputs for every unit test; no npm calls or external network. Verify the v1.3.0 baseline and the preserved v1.4.0 partial-release tag, and confirm the candidate against the actual configured analyzer.
- T007. Wire credentials only at the gated job step, pin actual npm, request provenance explicitly for bootstrap, enforce post-release latest/tag/tarball/source consistency and clean unpack/install smoke. Update workflow header and AGENTS files list. Preserve #154 and #150 ownership.
- T008. Independent review of workflow conditions, secret exposure, version forecast already approved, and all offline controls. Hand back to orchestrator with scoped first-publish checklist; keep hosted/registry proof pending. Do not dispatch the workflow, use credentials or publish as part of this WP.

WP01 runs independently and owns package identity/docs. No standalone release PR: fold both WPs before protected CI. Require explicit bootstrap dispatch instead of granting a potentially automatic first release access to this credential. Preserve owner decisions as above; do not mutate GitHub, npm or secrets.

## Activity Log

- 2026-12-01T10:03:43Z – codex – shell_pid=405044 – Assigned agent via action command

- 2026-11-30 · delegated implementer · The shared 1.5.0 lifecycle initially reproduced 14 version-sensitive report test failures. Test-only fix passed 29 focused tests at both versions and independent review. Offline release guard decisions and pinned npm provenance verification controls pass six grouped tests and strict test types. Scope, current SHA, configured version forecast, isolated bootstrap credentials and fail-visible partial release are enforced. Actual hosted release and ordinary OIDC proof remain pending.
- 2026-12-01T10:11:43Z – codex – shell_pid=405044 – The shared 1.5.0 lifecycle initially reproduced 14 version-sensitive report test failures. Test-only fix passed 29 focused tests at both versions and independent review. Offline release guard decisions and pinned npm provenance verification controls pass six grouped tests and strict test types. Scope, current SHA, configured version forecast, isolated bootstrap credentials and fail-visible partial release are enforced. Actual hosted release and ordinary OIDC proof remain pending.
- 2026-12-01T10:11:46Z – codex – shell_pid=410668 – Started review via action command
- 2026-12-01T10:13:26Z – codex – shell_pid=410668 – Moved to planned
- 2026-12-01T10:14:07Z – codex – shell_pid=418488 – Started implementation via action command

- 2026-11-30 · delegated implementer · Three red-first next-head cases now fail closed for absent GitHub Release, missing proof and wrong signed SHA. Prior metadata and cryptographically verified provenance are required before new publication, while full smoke remains on new publication and same-SHA retry. Nine focused guard tests and strict test types pass.
- 2026-12-01T10:14:31Z – codex – shell_pid=418488 – Three red-first next-head cases now fail closed for absent GitHub Release, missing proof and wrong signed SHA. Prior metadata and cryptographically verified provenance are required before new publication, while full smoke remains on new publication and same-SHA retry. Nine focused guard tests and strict test types pass.
- 2026-12-01T10:14:34Z – codex – shell_pid=419583 – Started review via action command
