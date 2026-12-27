---
work_package_id: WP01
title: Publish static viability and projection loss contract
dependencies: []
requirement_refs:
- FR-003
- FR-007
- FR-008
- FR-011
- FR-012
tracker_refs: []
planning_base_branch: feat/wave-3-96
merge_target_branch: feat/wave-3-96
branch_strategy: Planning artifacts for this mission were generated on feat/wave-3-96. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/wave-3-96 unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
history: []
agent_profile: node-norris
authoritative_surface: docs/guides/report-sarif.md
create_intent:
- docs/guides/report-sarif.md
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- docs/guides/report-sarif.md
tags: []
agent: "codex"
shell_pid: "594876"
---

# Publish static viability and projection loss contract

- **T001** Verify every row of contracts/sarif.md against public projections/fixtures and write the per-layer viability table, including scoped exclusions and source vs report-context locations.
- **T002** Describe invocation notifications and operational exit semantics, mixed reports, green results, caseId loss and human/full artifacts. Cite OASIS, GitHub convention, #144 fingerprint and #147 suppression rubric.
- **T003** Provide runnable local static CLI and report merge examples, stdout/side-file behavior, and golden regeneration command. Mark no hosted upload or grading as part of this projection. Hand back to reviewer before emitter.

## Activity Log

- 2026-12-01T14:38:48Z – codex – shell_pid=592808 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Thirteen existing fixtures and mixed Memory and CTS exclusions inspected. The native CLI example passes without findings, guide links and Bash syntax validated. SARIF execution follows in later packages.
- 2026-12-01T14:40:38Z – codex – shell_pid=592808 – Thirteen existing fixtures and mixed Memory and CTS exclusions inspected. The native CLI example passes without findings, guide links and Bash syntax validated. SARIF execution follows in later packages.
- 2026-12-01T14:40:41Z – codex – shell_pid=594876 – Started review via action command
- 2026-12-01T14:42:33Z – user – shell_pid=594876 – Independent exact review verified native examples, exclusions, fingerprint and external suppression semantics and canonical citations.
