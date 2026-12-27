---
work_package_id: WP04
title: Publish static gate guide and downstream contract
dependencies:
- WP03
requirement_refs:
- FR-005
- FR-006
- C-001
tracker_refs: []
planning_base_branch: feat/wave-2-147
merge_target_branch: feat/wave-2-147
branch_strategy: Planning artifacts for this mission were generated on feat/wave-2-147. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/wave-2-147 unless the human explicitly redirects the landing branch.
subtasks:
- T013
- T014
- T015
history: []
agent_profile: node-norris
authoritative_surface: docs/guides/baseline-and-waivers.md
create_intent:
- docs/guides/baseline-and-waivers.md
- examples/baseline-and-waivers/HEARTBEAT.md
- tests/report/finding-policy-consumer.test.ts
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- docs/guides/baseline-and-waivers.md
- docs/rubric/report-evidence-model.md
- site/src/content/docs/reference/cli.md
- examples/baseline-and-waivers/HEARTBEAT.md
- tests/report/finding-policy-consumer.test.ts
- docs/rubric/recorded-gaps.md
tags: []
agent: "codex"
shell_pid: "579747"
---

# Publish static gate guide and downstream contract

- **T013** Write a self-contained offline user guide, report/exit distinction, scope of stale checks/prune, scheme regeneration, safe waiver handling, and executable example for existing static command. Cite SARIF sections and map baselineState, fingerprint and external suppression; no renderer.
- **T014** Run N/N+1 from temporary example copy, waived counter and schema plus shipped semantic validator, preserve merged native verdict/waived totals. Recheck docs citations if CLI lines shifted (numeric anchors only in recorded-gaps), ordinary raw triples, current docs register, TS and full tests.
- **T015** Provide reviewed fixtures and exact evidence for #96/#152/#155 coordination; orchestrator owns posting. Clearly distinguish local checks and hosted pending gates.

## Activity Log

- 2026-12-01T13:35:14Z – codex – shell_pid=577237 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Both strict checks, build, 38 focused tests, Astro 21 pages and both canonical validators pass. Exact offline guide produced exit 0/1/2 as documented. Schema-valid merged report keeps native exit and waived counts.
- 2026-12-01T13:39:22Z – codex – shell_pid=577237 – Both strict checks, build, 38 focused tests, Astro 21 pages and both canonical validators pass. Exact offline guide produced exit 0/1/2 as documented. Schema-valid merged report keeps native exit and waived counts.
- 2026-12-01T13:39:24Z – codex – shell_pid=579747 – Started review via action command
