---
work_package_id: WP03
title: Gate the versioned GHCR release
dependencies:
- WP02
requirement_refs:
- FR-003
- FR-004
- FR-005
tracker_refs: []
planning_base_branch: feat/wave-2-150
merge_target_branch: feat/wave-2-150
branch_strategy: Planning artifacts for this mission were generated on feat/wave-2-150. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/wave-2-150 unless the human explicitly redirects the landing branch.
subtasks:
- T009
- T010
- T011
- T012
history: []
agent_profile: node-norris
authoritative_surface: .github/workflows/release.yml
create_intent:
- .github/workflows/container-release.yml
- scripts/image-release.mjs
- tests/scripts/image-release.test.ts
execution_mode: code_change
model: gpt-6.2-astra
owned_files:
- .github/workflows/release.yml
- .github/workflows/container-release.yml
- scripts/release-guard.mjs
- scripts/image-release.mjs
- tests/scripts/release-guard.test.ts
- tests/scripts/image-release.test.ts
- README.md
- site/src/content/docs/getting-started.md
tags: []
agent: "codex"
shell_pid: "565525"
---

# WP03

Read the mission spec, plan, research and package/image contract. Work only in the claimed lane and owned paths. Use the pinned Node/pnpm and shared heavy test lock for scoped gates.

- **T009.** Read the authoritative existing npm guard and add offline red controls for no verification, version/source/tarball mismatch, prerelease and retry behavior. Preserve existing npm permissions and gates, including default latest verification.
- **T010.** Call reusable image workflow only after npm verified action provides version, source and tarball integrity. Use separate job-scoped packages write and immutable version tag only; pin actions; reconcile duplicate tags against immutable manifest/config claims and fail conflicts. Verify tag resolves to the expected digest after publication.
- **T011.** Offer explicit manual image-only retry from reviewed main workflow and exact published revision/version with equivalent trust/integrity checks and no npm publish credentials. Keep main/release guard restrictive and use mock receipts only for tests.
- **T012.** Document conditional usage, matching version/tag, mounts, architecture, minimum Node floor and retry/hold. Verify CI definitions offline and freeze without publication, remote writes or changes to release hold.

T009–T011 acceptance requires offline controls for equal labels with different manifest bytes, missing independent receipt for an existing tag, mismatched digest after a simulated push, and overlapping automatic/manual requests for the same version. Both entry paths use one shared version-keyed concurrency group. Verify that dev pushes and PRs cannot enter either publication path and that the guarded main-only workflow remains subject to the 2.0.0 release hold. A matching trusted manifest digest verifies a prior push. Conflicts and unverifiable prior tags stop without overwriting them.

## Activity Log

- 2026-12-01T13:13:50Z – codex – shell_pid=547684 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Seventeen focused tests, both typechecks, canonical docs checks, actionlint and site passed. Actual local Buildx and immutable OCI smoke succeeded. Pinned ORAS preserved the manifest digest across offline layouts. GHCR execution remains held and all registry behavior was exercised with mocks.
- 2026-12-01T13:24:54Z – codex – shell_pid=547684 – Seventeen focused tests, both typechecks, canonical docs checks, actionlint and site passed. Actual local Buildx and immutable OCI smoke succeeded. Pinned ORAS preserved the manifest digest across offline layouts. GHCR execution remains held and all registry behavior was exercised with mocks.
- 2026-12-01T13:24:57Z – codex – shell_pid=565525 – Started review via action command
