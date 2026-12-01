---
work_package_id: WP01
title: Install supported public report exports
dependencies: []
requirement_refs:
- FR-001
- FR-002
- FR-005
tracker_refs: []
planning_base_branch: feat/wave-2-150
merge_target_branch: feat/wave-2-150
branch_strategy: Planning artifacts for this mission were generated on feat/wave-2-150. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/wave-2-150 unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
history: []
agent_profile: node-norris
authoritative_surface: package.json
create_intent:
- src/report/types.ts
- src/report/validate.ts
- scripts/package-smoke.mjs
execution_mode: code_change
model: gpt-6.2-astra
owned_files:
- package.json
- src/report/types.ts
- src/report/validate.ts
- scripts/package-smoke.mjs
- docs/guides/report-markdown.md
- docs/rubric/report-evidence-model.md
- site/src/content/docs/reference/cli.md
- CHANGELOG.md
tags: []
agent: "codex"
shell_pid: "526978"
---

# WP01

Read the mission spec, plan, research and package/image contract. Work only in the claimed lane and owned paths. Use the pinned Node/pnpm and shared heavy test lock for scoped gates.

- **T001.** Capture exact-base tarball inventory, report fixture hashes, CLI help/version, and red controls using the actual sealed package name.
- **T002.** Implement exactly three exports and align declared Node floor to Commander. Verify actual offline scratch installation through a tarball-pinned frozen lock; run NodeNext compile plus ESM helper checks, schema byte equality, unsupported imports rejection and bin smoke. Retain all prior report fixture paths and bytes and list intentional façade artifacts.
- **T003.** Migrate live guide excerpts, retain historical guidance, and run scoped tests, strict TypeScript and applicable docs checks. Freeze before Git or hosted work.

## Activity Log

- 2026-12-01T12:52:19Z – codex – shell_pid=498919 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Sealed offline consumers compile and load all three public entries, reject private paths, and retain CLI output. Package inventory adds eight expected files. All 46 report fixtures and the schema match the baseline tarball. Canonical gates pass.
- 2026-12-01T13:03:08Z – codex – shell_pid=498919 – Sealed offline consumers compile and load all three public entries, reject private paths, and retain CLI output. Package inventory adds eight expected files. All 46 report fixtures and the schema match the baseline tarball. Canonical gates pass.
- 2026-12-01T13:03:11Z – codex – shell_pid=526978 – Started review via action command
- 2026-12-01T13:04:09Z – user – shell_pid=526978 – Independent exact review verified packaged ESM, NodeNext declarations, private import rejection, CLI version and all 46 fixture bytes. The two TypeScript checks, 28 tests, documentation controls and Astro build pass. Node 22.12 aligns with Commander.
