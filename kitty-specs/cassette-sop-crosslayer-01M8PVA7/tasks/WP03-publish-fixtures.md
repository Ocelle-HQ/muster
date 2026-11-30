---
work_package_id: WP03
title: Publish synthetic recordings and release controls
dependencies:
- WP02
requirement_refs:
- FR-001
- FR-002
- FR-003
- FR-004
- FR-005
- FR-006
- FR-007
- FR-008
- C-001
- C-002
- C-003
- NFR-001
- NFR-002
- NFR-003
tracker_refs:
- '#100'
planning_base_branch: feat/cassette-sop-crosslayer
merge_target_branch: feat/cassette-sop-crosslayer
branch_strategy: Planning artifacts for this mission were generated on feat/cassette-sop-crosslayer. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/cassette-sop-crosslayer unless the human explicitly redirects the landing branch.
subtasks:
- T011
- T012
- T013
- T014
agent: "codex"
history: []
agent_profile: node-norris
authoritative_surface: scripts/generate-sop-crosslayer-cassettes.mts
create_intent:
- scripts/generate-sop-crosslayer-cassettes.mts
- docs/sop-crosslayer-cassettes.md
- tests/cassette/sop-crosslayer-fixtures.test.ts
- fixtures/cassettes/sop/manifest.yaml
- fixtures/cassettes/sop/AGENTS.md
- fixtures/cassettes/sop/recording/_suite-index.json
- fixtures/cassettes/sop/recording/sop-2c5005502c32fa87aabd14f4c4ee412b4a4766b16ecb707d596f2fe8659c91c3.json
- fixtures/cassettes/sop/recording/sop-5fdbf1804b74514188acd3d923d67e1e6408943fec498c303b8c21e8294160b6.json
- fixtures/cassettes/crosslayer/manifest.yaml
- fixtures/cassettes/crosslayer/SOUL.md
- fixtures/cassettes/crosslayer/AGENTS.md
- fixtures/cassettes/crosslayer/recording/_suite-index.json
- fixtures/cassettes/crosslayer/recording/baseline-ef19660d87061068394ccdfc71962974d5ffc47dad83e46be6a5558ba9f3b356.json
- fixtures/cassettes/crosslayer/recording/treatment-ef19660d87061068394ccdfc71962974d5ffc47dad83e46be6a5558ba9f3b356.json
- fixtures/cassettes/crosslayer/recording/baseline-82f75e3eee8b4d955d1dfe7d53d70f6b2eb3f8d94029d89173fa1944483a260f.json
- fixtures/cassettes/crosslayer/recording/treatment-82f75e3eee8b4d955d1dfe7d53d70f6b2eb3f8d94029d89173fa1944483a260f.json
execution_mode: code_change
model: gpt-6.2-astra
owned_files:
- scripts/generate-sop-crosslayer-cassettes.mts
- docs/sop-crosslayer-cassettes.md
- tests/cassette/sop-crosslayer-fixtures.test.ts
- fixtures/cassettes/sop/manifest.yaml
- fixtures/cassettes/sop/AGENTS.md
- fixtures/cassettes/sop/recording/_suite-index.json
- fixtures/cassettes/sop/recording/sop-2c5005502c32fa87aabd14f4c4ee412b4a4766b16ecb707d596f2fe8659c91c3.json
- fixtures/cassettes/sop/recording/sop-5fdbf1804b74514188acd3d923d67e1e6408943fec498c303b8c21e8294160b6.json
- fixtures/cassettes/crosslayer/manifest.yaml
- fixtures/cassettes/crosslayer/SOUL.md
- fixtures/cassettes/crosslayer/AGENTS.md
- fixtures/cassettes/crosslayer/recording/_suite-index.json
- fixtures/cassettes/crosslayer/recording/baseline-ef19660d87061068394ccdfc71962974d5ffc47dad83e46be6a5558ba9f3b356.json
- fixtures/cassettes/crosslayer/recording/treatment-ef19660d87061068394ccdfc71962974d5ffc47dad83e46be6a5558ba9f3b356.json
- fixtures/cassettes/crosslayer/recording/baseline-82f75e3eee8b4d955d1dfe7d53d70f6b2eb3f8d94029d89173fa1944483a260f.json
- fixtures/cassettes/crosslayer/recording/treatment-82f75e3eee8b4d955d1dfe7d53d70f6b2eb3f8d94029d89173fa1944483a260f.json
role: implementer
tags: []
shell_pid: "259899"
---
# WP03 — Publish synthetic recordings and release controls

Load the mission spec, plan, contract, research, node-norris profile and hand-back protocol. Implement only after formal claim. Reviewer is reviewer-renata.

T011. Build a generator exercising the actual public CLI, with offline synthetic clients, non-refusal graded SOP and unequal crosslayer populations/attribution plus sibling. Manifest IDs: SOP (R001,judge-sample) and (R002,binary-sample); crosslayer survival-sample and sibling-sample. Emit native protected M16 files from real calls and a fixed clock; stage under fresh output root. No new dependency, provider secrets or sockets.

T012. Regenerate from two independent checkout roots and compare exact bytes/inventory to checked-in trees. Verify hashes/ordinals, permitted provenance, both judge positions and each count population. Reproduce a privacy rejection including canonical normalized and Markdown-delimited synthetic endpoint echoes. Test prior suite preservation. Keep historical tapes and #92 golden fixture bytes identical.

T013. Exercise actual built or packaged CLI twice with cleared env, forbidden transport and both intact fixtures; repeat typed missing examples plus native negatives, fixed/advancing clocks, per-case recorded provenance and all opt-in privacy modes. Prove no vacuous pass, distinguish configuration errors and raw native-versus-effective population. Document exact reproducible record, regenerate, replay and stale commands, honest fixture/dependency scope.

T014. Run baseline matrix again at the same absolute path, both strict compilers, build, full coverage (serves as full suite), NI-001/002/003, canonical/register checks and package smoke. Check documented commands and frozen schema. Return raw comparison artifacts, intentionally failing discrimination controls and final Activity Log. Orchestrator owns hosted checks and landing.

## Activity Log
- 2026-11-30T18:59:53Z – codex – shell_pid=252294 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Both strict checks, build and canonical gates passed. Actual packed commands reproduced both synthetic suites, four report privacy modes, two clocks, stale exit 1 and early exit 2. Two distinct roots regenerated exactly. The corrected baseline harness matched 28 legacy commands and 14 real report files. Final full coverage is running on the frozen source.
- 2026-11-30T19:05:06Z – codex – shell_pid=252294 – Both strict checks, build and canonical gates passed. Actual packed commands reproduced both synthetic suites, four report privacy modes, two clocks, stale exit 1 and early exit 2. Two distinct roots regenerated exactly. The corrected baseline harness matched 28 legacy commands and 14 real report files. Final full coverage is running on the frozen source.
- 2026-11-30T19:05:11Z – codex – shell_pid=259899 – Started review via action command
