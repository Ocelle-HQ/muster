---
work_package_id: WP01
title: Replace self-matching Skills near misses and guard the fixture
dependencies: []
requirement_refs:
- FR-001
- FR-002
- FR-003
- FR-004
- FR-005
- C-001
- NFR-001
tracker_refs: []
planning_base_branch: feat/skills-control-near-misses
merge_target_branch: feat/skills-control-near-misses
branch_strategy: Planning artifacts for this mission were generated on feat/skills-control-near-misses. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/skills-control-near-misses unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
history: []
agent_profile: node-norris
authoritative_surface: fixtures/skills/trigger-queries/rigged-impossible-queries.yaml
create_intent: []
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- fixtures/skills/trigger-queries/rigged-impossible-queries.yaml
- examples/skills/trigger-queries/rigged-impossible-queries.yaml
- tests/cts/skills-suite.test.ts
- tests/skills/cli.test.ts
tags: []
agent: "codex"
shell_pid: "274358"
---

# WP01

- **T001.** Read the rubric, existing canonical and example fixtures, and the fixture-backed CTS test. Add an exact axis-size guard and a distinctive marker absence assertion to that test. Record expected failure on the old inputs. Preserve the existing grader verdict assertions and mock. Reuse expendable uncited comment or blank lines to keep all CTS citation targets line-neutral, and run the canonical citation checker immediately. If line neutrality is impractical, hand back the exact required numeric offsets for explicit rubric scope approval before touching that file.
- **T002.** Write eight realistic and unique related but distinct near-miss requests in the corresponding topic order. Preserve identity, citation, threshold and should-trigger bytes. Remove the obsolete example tracking clause while preserving its methodology and parsed data. Route only the CLI test’s deliberately misbehaving mock through explicit canonical should-trigger membership; keep its tool-name guard, warning and control-pass assertions. Update its comment.
- **T003.** Record original red, one-entry mutation red and final green. Demonstrate the canonical HIGH-1 mock still passes the rigged control and emits the warning after fixture replacement. Run the scoped suite, strict checks and citation checker, verify parsed scope and document the topic pairs. Freeze and hand back to the orchestrator without Git or hosted writes.

## Activity Log

- 2026-11-30T23:40:38Z – codex – shell_pid=272973 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Original and mixed-case marker plants failed as intended. Three focused files passed 131 tests with two live checks skipped; strict typechecks and canonical citations passed. Canonical and example scopes verified.
- 2026-11-30T23:42:27Z – codex – shell_pid=272973 – Original and mixed-case marker plants failed as intended. Three focused files passed 131 tests with two live checks skipped; strict typechecks and canonical citations passed. Canonical and example scopes verified.
- 2026-11-30T23:42:29Z – codex – shell_pid=274358 – Started review via action command
