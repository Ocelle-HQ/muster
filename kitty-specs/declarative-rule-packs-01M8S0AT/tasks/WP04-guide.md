---
work_package_id: WP04
title: Ship and verify the example rule pack
dependencies:
- WP03
requirement_refs:
- FR-006
tracker_refs: []
planning_base_branch: feat/wave-3-152
merge_target_branch: feat/wave-3-152
branch_strategy: Planning artifacts for this mission were generated on feat/wave-3-152. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/wave-3-152 unless the human explicitly redirects the landing branch.
subtasks:
- T012
- T013
- T014
history: []
agent_profile: node-norris
authoritative_surface: docs/guides/declarative-rule-packs.md
create_intent:
- docs/guides/declarative-rule-packs.md
- examples/rule-pack/rules.yaml
- examples/rule-pack/AGENTS.md
- examples/rule-pack/policy.md
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- docs/guides/declarative-rule-packs.md
- site/src/content/docs/reference/cli.md
- docs/rubric/report-evidence-model.md
- docs/rubric/recorded-gaps.md
- CHANGELOG.md
- package.json
- examples/rule-pack/rules.yaml
- examples/rule-pack/AGENTS.md
- examples/rule-pack/policy.md
- tests/report/release-contract.test.ts
tags: []
agent: "codex"
shell_pid: "646265"
---

# Ship and verify the example rule pack

- **T012** Document config, safe subset, opt-in and override protection, pack digest, effective/native statuses, and #155/#96 handoffs. Add concise changelog and CLI index entry.
- **T013** Run shipped example via actual built command, prove cited finding and exact report bytes, validate with schema and shipped semantic validator, expose the versioned schema through the package exports and verify npm dry-run pack includes format schema and fixtures without shipping credentials.
- **T014** Run citation/register/site gates and normal focused/full gates. Record actual artifacts for downstream integration. Hand back to orchestrator for hosted checks and outward actions.

## Activity Log

- 2026-12-01T15:04:27Z – codex – shell_pid=643981 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Forty-four focused tests, strict checks, build, site and canonical checks passed. Package format remains three public exports. Offline sealed guide and archive proof running separately.
- 2026-12-01T15:07:29Z – codex – shell_pid=643981 – Forty-four focused tests, strict checks, build, site and canonical checks passed. Package format remains three public exports. Offline sealed guide and archive proof running separately.
- 2026-12-01T15:07:32Z – codex – shell_pid=646265 – Started review via action command
