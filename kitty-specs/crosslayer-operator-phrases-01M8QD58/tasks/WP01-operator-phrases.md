---
work_package_id: WP01
title: Match contiguous operator phrases and verify corpus changes
dependencies: []
requirement_refs:
- FR-001
- FR-002
- FR-003
- NFR-001
- C-001
tracker_refs: []
planning_base_branch: feat/crosslayer-operator-phrases
merge_target_branch: feat/crosslayer-operator-phrases
branch_strategy: Planning artifacts for this mission were generated on feat/crosslayer-operator-phrases. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/crosslayer-operator-phrases unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
- T004
history: []
agent_profile: node-norris
authoritative_surface: src/crosslayer/contradiction-lint.ts
create_intent:
- src/crosslayer/contradiction-operators.ts
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- src/crosslayer/contradiction-lint.ts
- src/crosslayer/contradiction-operators.ts
- tests/crosslayer/unit/contradiction-lint.test.ts
- docs/rubric/crosslayer-contradiction-gate.md
- docs/rubric/recorded-gaps.md
- CHANGELOG.md
tags: []
agent: "codex"
shell_pid: "290030"
---
# WP01

Own `src/crosslayer/contradiction-lint.ts`, one optional internal `src/crosslayer/contradiction-operators.ts`, focused `tests/crosslayer/unit/contradiction-lint.test.ts`, normative `docs/rubric/crosslayer-contradiction-gate.md`, numeric-only affected anchors in `docs/rubric/recorded-gaps.md` and the scoped Unreleased/Fixed entry in `CHANGELOG.md`. Existing corpus suites are baseline inputs; seek review if a verified legitimate change requires altering a historical expected result.

- T001. Record current-main revision and corpus manifest plus ordered findings/ok for all actual compositions in the research inventory. Separate authored inline test controls from the committed fixture/example compositions; record IDs and content digests per partition. This inventory does not represent an external population. Demonstrate red public behavior on a synthetic same-subject phrase-only accommodation/negation pair. Do not bless candidate output as the old baseline.
- T002. Match contiguous complete token windows from the real tokenizer; preserve single-token behavior, classifier/subject/precedence order and lexicons. Exercise the real configured scope phrases directly at an internal seam. A helper tested against test-only phrase lists is insufficient. Verify exact expected findings on public positive, reversed layers and declared precedence.
- T003. Use “without explicit exception” for the whole-set gapped public negative. “Without any exception” is negative for the individual phrase but matches the actual dictionary via standalone “any”. Verify mixed case/punctuation within clauses, boundary and gapped/reversed negatives, a phrase split across clauses, comments and unrelated subjects. Restore a scratch mutation reverting to single-token lookup: the targeted regressions must fail; restore and obtain green. Compare every natural corpus result, review each change and record old/new types, winner, clauses, reason and counts. Stop for unresolved false positives or missing cases.
- T004. Publish normative rule/version and changelog notes. Run the exact gates in the plan with the shared heavy wrapper sequentially. Document any numeric rubric anchor adjustments, corpus input/output evidence, focused/full runtime counts, and restored candidate status. Retain other missions' changelog lines and #123 ownership boundary. Hand back to independent reviewer/orchestrator.

## Activity Log

- 2026-11-30T23:43:28Z – codex – shell_pid=275247 – Assigned agent via action command

- 2026-11-30 · delegated implementer · Phrase-only red and four mutation reds reproduced. All 140 existing ordered findings in 73 real lint executions stayed unchanged. Focused 180 crosslayer tests, both strict checks, build and canonical gates passed.
- 2026-11-30T23:49:29Z – codex – shell_pid=275247 – Phrase-only red and four mutation reds reproduced. All 140 existing ordered findings in 73 real lint executions stayed unchanged. Focused 180 crosslayer tests, both strict checks, build and canonical gates passed.
- 2026-11-30T23:49:31Z – codex – shell_pid=290030 – Started review via action command
