---
affected_files: []
cycle_number: 1
mission_slug: examples-docs-01MA8GBH
reproduction_command: spec-kitty agent tasks move-task WP01 --to approved --mission examples-docs-01MA8GBH --agent reviewer:spark:reviewer
reviewed_at: '2026-12-20T14:11:22Z'
reviewer_agent: reviewer:spark:reviewer
wp_id: WP01
---

Approved by reviewer:spark:reviewer: approval:WP01

## Red-first evidence

Verbatim failure capture required by the contract §Red-first evidence: `pnpm vitest run tests/scripts/examples-readme.test.ts` against the unmodified `examples/README.md` (WP01 commit `b940d99946daf5f1c45f7d5239861c88d3dfb879`, before the WP02 rewrite) — `Tests 5 failed (5)`, all five assertions co-failing; transcribed verbatim from the W213Impl report:

```
AssertionError: command table names 10/20 directories via the examples/<dir>/ token; missing: baseline-and-waivers, claude-subagent, cursor-rules, memory-utilization, repo-run, resolve-field-provenance, rule-pack, skills-compare, skills-diff, skprofile: expected [ 'baseline-and-waivers', …(9) ] to deeply equal []
AssertionError: the a2a row carries no live/static classification: the command table has no live/static column (the predicate is that column, not the retained Mode cell); the a2a row does not mention examples/a2a/behavioral-explicit.yaml (E4); the a2a row does not mention behavioral-persona.yaml (E4): expected [ …(3) ] to deeply equal []
AssertionError: blanket graceful-skip sentence(s) without the memory-utilization exception (E5): ["Examples marked **needs endpoint** skip live grading gracefully and still exit 0"]; no statement names memory-utilization, states exit 1 with no graceful skip, and cross-references guide §3 (E5): expected [ …(2) ] to deeply equal []
AssertionError: the command table has no live/static column (header cells: ["Layer","Command","Description","Mode"]): expected -1 to be greater than or equal to 0
AssertionError: examples/README.md contains no pointer to fixtures/cassettes/ (E7; FR-002): expected false to be true // Object.is equality
```

Assertion 1's missing set is exactly the contract's 10 directories, listed alphabetically for determinism. Assertion 2's classification half follows the c87372a fold — the predicate is assertion 4's live/static column, not the retained Mode cell; red fails via the missing column plus both missing yaml mentions.
