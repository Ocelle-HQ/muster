---
work_package_id: WP02
title: Build and smoke the pinned offline image
dependencies:
- WP01
requirement_refs:
- FR-003
- FR-005
tracker_refs: []
planning_base_branch: feat/wave-2-150
merge_target_branch: feat/wave-2-150
branch_strategy: Planning artifacts for this mission were generated on feat/wave-2-150. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/wave-2-150 unless the human explicitly redirects the landing branch.
subtasks:
- T005
- T006
- T007
history: []
agent_profile: node-norris
authoritative_surface: Dockerfile
create_intent:
- Dockerfile
- scripts/prepare-image.mjs
- scripts/smoke-image.mjs
execution_mode: code_change
model: gpt-6.2-astra
owned_files:
- Dockerfile
- scripts/prepare-image.mjs
- scripts/smoke-image.mjs
tags: []
agent: "codex"
shell_pid: "545602"
---

# WP02

Read the mission spec, plan, research and package/image contract. Work only in the claimed lane and owned paths. Use the pinned Node/pnpm and shared heavy test lock for scoped gates.

- **T005.** Verify the reviewed AMD64 child digest, cache the immutable base separately, verify cached Node floor, and implement production closure preparation from a supplied tarball, integrity and the exact frozen lock. Reject bad integrity before image assembly.
- **T006.** Copy only the prepared package and production closure into a no-network Docker build. Pin numeric UID/GID and exec CLI entrypoint explicitly. Bind image metadata to verified npm version, source SHA and tarball integrity.
- **T007.** Run actual no-pull/no-network container controls for version, identity and CLI check on a benign packaged Soul fixture with read-only input/writable report mounts. Validate written schema using host installed package and check no-port configuration. Record the base/runtime/image digests and CLI status.

T007 acceptance also retains the exact smoke-tested OCI artifact and the digest of its serialized AMD64 manifest in a receipt with package version, source revision and npm tarball integrity. A Docker image config ID alone cannot identify the registry manifest.

## Activity Log

- 2026-12-01T13:04:18Z – codex – shell_pid=530079 – Assigned agent via action command

- 2026-11-30 · delegated implementer · The actual digest-pinned image runs Node v22.22.0 as 65532:65532 offline. Read-only input and root filesystem, writable reports, CLI and schema checks passed. The exported archive, exact manifest, config and 21 layers were independently byte-verified. Bad integrity and label controls failed.
- 2026-12-01T13:09:36Z – codex – shell_pid=530079 – The actual digest-pinned image runs Node v22.22.0 as 65532:65532 offline. Read-only input and root filesystem, writable reports, CLI and schema checks passed. The exported archive, exact manifest, config and 21 layers were independently byte-verified. Bad integrity and label controls failed.
- 2026-12-01T13:09:39Z – codex – shell_pid=540427 – Started review via action command
- 2026-12-01T13:11:04Z – codex – shell_pid=540427 – Moved to planned
- 2026-12-01T13:11:07Z – codex – shell_pid=543085 – Started implementation via action command

- 2026-11-30 · delegated implementer · The correctly rehashed array-version tarball fails without producing a context. Two independent valid preparations have identical file and symlink inventories. The actual rebuilt image passes offline nonroot smoke, runtime imports and exact receipt checks.
- 2026-12-01T13:13:03Z – codex – shell_pid=543085 – The correctly rehashed array-version tarball fails without producing a context. Two independent valid preparations have identical file and symlink inventories. The actual rebuilt image passes offline nonroot smoke, runtime imports and exact receipt checks.
- 2026-12-01T13:13:05Z – codex – shell_pid=545602 – Started review via action command
- 2026-12-01T13:13:45Z – user – shell_pid=545602 – Independent exact re-review reproduced array type rejection with no destination. Two fresh contexts match across 1,505 content and symlink entries. Exact OCI manifest, config, 21 layers and archive passed, and the immutable nonroot offline container produced a valid report.
