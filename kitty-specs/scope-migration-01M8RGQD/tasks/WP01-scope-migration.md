---
work_package_id: WP01
title: Migrate root package identity and consumer instructions
dependencies: []
requirement_refs:
- FR-001
- FR-002
- FR-003
- C-001
- NFR-001
tracker_refs: []
planning_base_branch: feat/ocelle-npm-scope
merge_target_branch: feat/ocelle-npm-scope
branch_strategy: Planning artifacts for this mission were generated on feat/ocelle-npm-scope. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/ocelle-npm-scope unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
- T004
history: []
agent_profile: node-norris
authoritative_surface: package.json
create_intent: []
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- package.json
- README.md
- blog/muster-1.0.0.md
- site/src/content/docs/blog/muster-1-0-0.md
- briefings/muster-github-action.md
- docs/guides/report-markdown.md
- docs/rubric/report-evidence-model.md
- site/src/content/docs/reference/cli.md
- examples/skills-diff/README.md
- site/README.md
- site/src/content/docs/getting-started.md
- site/src/pages/index.astro
tags: []
agent: "codex"
shell_pid: "406801"
---

- T001. At a618d8bed304960dbe8700ae2908322044f6b172 (including #172), inventory current versus historical old-name occurrences, snapshot actual baseline pack name/bin/path manifest and expected failing consumer lookup. Record any newly affected test or generated source before expanding scope.
- T002. Change root name and the identified current references. Keep historical prose and repository links. Qualify every actionable new-name link, badge, installation snippet and migration/example instruction as contingent on verified public release. Retain the package's public-access settings, static bin and existing file list; do not generate a semantic-release version bump.
- T003. Build and pack real baseline and candidate .tgz files. Compare complete packed paths and raw bytes of each fixtures/report entry, including all five updated by #172. In a clean external project install the candidate actual tarball offline; assert package.json name/version/bin, actual muster bin resolution and --version, check --help includes --report, and documented validator/schema and Markdown deep imports work. Check frozen install, existing pack contract, rendered site conditional wording and grep exclusions. Keep outputs in scratch.
- T004. Hand source evidence to orchestration, distinguish bootstrap/auth and old-version deprecation from source completion, and list pending issue gates. No registry, GitHub, branch, credential or release changes by this WP.

## Activity Log

- 2026-12-01T10:03:36Z – codex – shell_pid=404553 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Built old and candidate tarballs have identical 699-path inventories and bytes for all 46 report fixtures. Clean offline external install proves the new package name, unchanged CLI bin, installed version, --report help and working deep imports. Five release-contract tests, canonical docs checks and 21-page site build pass. Only the root package name changes; existing installed package guidance remains until registry verification.
- 2026-12-01T10:07:53Z – codex – shell_pid=404553 – Built old and candidate tarballs have identical 699-path inventories and bytes for all 46 report fixtures. Clean offline external install proves the new package name, unchanged CLI bin, installed version, --report help and working deep imports. Five release-contract tests, canonical docs checks and 21-page site build pass. Only the root package name changes; existing installed package guidance remains until registry verification.
- 2026-12-01T10:07:55Z – codex – shell_pid=406801 – Started review via action command
