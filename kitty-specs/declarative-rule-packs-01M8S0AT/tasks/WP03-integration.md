---
work_package_id: WP03
title: Bind rule packs to the offline check and report gate
dependencies:
- WP01
- WP02
requirement_refs:
- FR-003
- FR-004
- FR-005
- C-002
tracker_refs: []
planning_base_branch: feat/wave-3-152
merge_target_branch: feat/wave-3-152
branch_strategy: Planning artifacts for this mission were generated on feat/wave-3-152. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/wave-3-152 unless the human explicitly redirects the landing branch.
subtasks:
- T007
- T008
- T009
- T010
- T011
history: []
agent_profile: node-norris
authoritative_surface: src/cli/rule-pack.ts
create_intent:
- src/cli/rule-pack.ts
- tests/report/rule-pack-cli.test.ts
execution_mode: code_change
model: gpt-6.2-astra
owned_files:
- src/cli/rule-pack.ts
- src/cli/index.ts
- src/cli/report/static.ts
- src/cli/report/writer.ts
- src/cli/report/diff.ts
- src/cli/report/privacy.ts
- src/cli/report/policy-options.ts
- src/core/report/finding-policy.ts
- src/core/report/types.ts
- src/core/report/validate.ts
- src/core/report/markdown.ts
- schemas/report-v1.json
- tests/report/contract.test.ts
- tests/report/binding-contract.test.ts
- tests/report/rule-pack-cli.test.ts
tags: []
agent: "codex"
shell_pid: "642132"
---

# Bind rule packs to the offline check and report gate

- **T007** Add failing controls for absent CLI pack option and baseline-only bypass of an active RFC error downgrade; capture raw ordinary RFC check and report from the exact pre-change binary.
- **T008** Integrate explicit Markdown or RFC pack evaluation and preflight; share checked RFC primary bytes, keep ordinary native behavior, preserve existing report side-effect safety.
- **T009** Reuse policy evaluator as the single exact waiver authority. Add protected-candidate no-waiver, expired, baseline-only, active/overlap, unsupported/absent selector, warning promotion and residual failure offline controls. Preserve original errors and their attribution, require strict mode for override packs.
- **T010** Extend additive report layer, artifact role and revision contract; preserve exact organization rule IDs and citations through schema, validator, rendering, privacy and merge. Assert dynamic revision digests from original reads, including extends, no post-hoc digest read.
- **T011** Compare identical second report bytes and documented native/gate exits, validate exact pack and old report artifacts, run both compilers and focused checks. Report any required scope changes before editing.

## Activity Log

- 2026-12-01T14:50:09Z – codex – shell_pid=616615 – Started implementation via action command

- 2026-11-30 · delegated implementer · Independent native residual, waiver, baseline and report binding controls exercised. Forty-one focused tests and strict scoped build, canon and native parity pass. Numeric citation offsets scoped.
- 2026-12-01T15:00:39Z – codex – shell_pid=616615 – Independent native residual, waiver, baseline and report binding controls exercised. Forty-one focused tests and strict scoped build, canon and native parity pass. Numeric citation offsets scoped.
- 2026-12-01T15:00:42Z – codex – shell_pid=634684 – Started review via action command
- 2026-12-01T15:02:08Z – codex – shell_pid=634684 – Moved to planned
- 2026-12-01T15:02:12Z – codex – shell_pid=639371 – Started implementation via action command

- 2026-11-30 · delegated implementer · Previously schema-valid fake pack evidence and digest could refer to a native catalog rule. Exact controls now reject both pointers while historical fixture remains valid. Forty-two focused tests green.
- 2026-12-01T15:03:48Z – codex – shell_pid=639371 – Previously schema-valid fake pack evidence and digest could refer to a native catalog rule. Exact controls now reject both pointers while historical fixture remains valid. Forty-two focused tests green.
- 2026-12-01T15:03:51Z – codex – shell_pid=642132 – Started review via action command
- 2026-12-01T15:04:21Z – user – shell_pid=642132 – Independent exact archive reproduced spoofed catalog authority rejection and historical report validity. Twenty-nine focused checks pass. Earlier waiver, baseline and native parity evidence remains valid.
