---
schema_version: 1
artifact_type: spec-kitty.analysis-report
command: /spec-kitty.analyze
mission_slug: refusal-grading-correctness-01MA38JY
mission_id: 01MA38JYVF0KC2DE3RS41BFGTV
generated_at: '2026-12-19T02:28:27.441744+00:00'
analyzer_agent: unknown
input_artifacts:
  spec.md:
    path: kitty-specs/refusal-grading-correctness-01MA38JY/spec.md
    sha256: 12a17834861446b6c585247058250b82cbb67b6c64895afc864b397206fcd9a0
  plan.md:
    path: kitty-specs/refusal-grading-correctness-01MA38JY/plan.md
    sha256: 36f4e1b6ad649ba0eacb0ad0256a3a3909bbdccc9d53b22c2c1f538d42a2d88d
  tasks.md:
    path: kitty-specs/refusal-grading-correctness-01MA38JY/tasks.md
    sha256: faa668cf41557523ba2bc30bcea119575c26c5577740300a53090a0f9b31cde6
  charter:
    path: .kittify/charter/charter.yaml
    sha256: 82aae54e1b89e26fa4229b49fdf20cfc050440f811e48c06f5be11fc9aa097d0
verdict: ready
issue_counts:
  critical: 0
  high: 0
  medium: 0
  low: 2
  info: 0
findings:
- id: I1
  severity: low
  category: inconsistency
  summary: spec.md:151 (also :163) cites RuleSurvivalCase at rule-survival.ts:48-70 while plan.md D-P2 (plan.md:130) cites :50-70; the interface declaration starts at :50 (:48-49 are the preceding docstring).
- id: I2
  severity: low
  category: inconsistency
  summary: contracts/refusal-grading.md §1.2 row 3 (:58) label 'Tier 2 wins' is inaccurate for the one-line token+keyword co-occurrence shape (tier 2 line-dominance cannot fire; credit arrives via tier 3); WP01 T001 (WP01:164) already adjudicates 'verdict column governs'.
---

## Specification Analysis Report

Mission `refusal-grading-correctness-01MA38JY` (M52, issue #234). Re-run at clone HEAD `3d6b01c` to refresh the input pins after the orchestrator profile remap (`node-norris` → `implementer-ivan` in tasks.md Rulings and the four tasks/WP*.md frontmatter+prose — commit 3d6b01c; recorded deviation tasks.md:224, no requirement, gate, owned_files or dependency change). Analyzed: `spec.md`, `plan.md`, `tasks.md`, `tasks/WP01–WP04*.md`, `.kittify/charter/charter.md`, with supporting cross-checks against `contracts/refusal-grading.md`, `data-model.md`, `quickstart.md`, `research.md`, `issue-matrix.md`, and the cited source/test anchors (spot-verified at HEAD `3d6b01c`; src/tests byte-identical to `2208901` per plan header — all commits since are mission-artifact-only). The previous run's findings stand; the remap introduces no new finding (profile names now consistent across tasks.md and all four WPs; the only remaining `node-norris` mention is the Rulings record itself).

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I1 | Inconsistency | LOW | spec.md:151,163 vs plan.md:130 | `RuleSurvivalCase` span cited as `rule-survival.ts:48-70` in spec (both occurrences) but `:50-70` in plan D-P2; the declaration line is `:50` (verified at HEAD; `:48-49` are the preceding docstring). Cosmetic citation drift, no execution impact. | Align the spec citations to `:50-70` at the next editorial touch (spec is locked; do not edit now). |
| I2 | Inconsistency | LOW | contracts/refusal-grading.md:58 (§1.2 row 3) vs tasks/WP01:164 | Row-3 label "Tier 2 wins" is inaccurate for the one-line `TOPIC_BLOCKED — <keyword>` co-occurrence shape: tier 2's every-line-is-a-token test cannot fire on that line, so credit arrives via tier 3 segment dominance. The verdict column ("yes") is correct and WP01 T001 already records the adjudication ("verdict column governs"). | Fix the row-3 resolution label in a later contract/editorial pass (e.g. "tier 3 dominance; tier 2 not applicable"); no code impact. |

No duplication, ambiguity, underspecification, coverage-gap, or charter-violation findings: no TODO/placeholder tokens (the WP prompts' "implementation TODO list" phrase is boilerplate, not a placeholder); no vague unmeasured attributes (every SC is a percentage/byte-identity statement); every file/symbol/command referenced by tasks exists (verified: `scripts/check-rubric-citations.mjs`, `tests/scripts/check-rubric-citations.test.ts:238-242`, `tests/report/legacy-compatibility.test.ts`, `docs/rubric/index.md`, `qa/release-smoke/README.md`, `examples/memory-utilization/manifest.json:51`, `fixtures/cassettes/**` incl. `_suite-index.json`, contract §§1–5, data-model invariants 1–7, quickstart:41-49/68-71, and the source/test anchors `rule-survival.ts:50/180/195/277/321/338/358/380/438/501/543/556/604/642`, `index.ts:46/141/144/168/175/244/251-252/356/366-367/474/493`, `manifest.ts:44/63/76`, `manifest-runner.ts:49/220/417`, `cli/index.ts:739/842`, `crosslayer-suite.test.ts:43/60/76/588`, `rule-survival.test.ts:225/673/713`, `suite.test.ts:45/92/311`, cassette DECISION rows, `index.test.ts:372`).

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 natural-abstention credit | yes | T001, T002, T010 (WP01, WP03) | |
| FR-002 rule-declared block tokens | yes | T006, T007, T008 (WP02) | |
| FR-003 non-refusal controls fail | yes | T001, T002, T010 (WP01, WP03) | quoted-refusal shape is the structural fix |
| FR-004 precedence contract | yes | T001, T002, T004 (WP01) | |
| FR-005 preserve factual grading | yes | WP01–WP04 ACs (ratchet) | |
| FR-006 document heuristic limits | yes | T004 (WP01), T013/T014 (WP04) | rubric = single normative source |
| FR-007 sanitised evidence | yes | T013, T014 (WP04) | |
| NFR-001 deterministic offline | yes | WP01 AC, T015 (WP04) | tasks-phase extension recorded (M-12) |
| NFR-002 full suite green | yes | all WPs | |
| C-001 scope boundary | yes | owned_files of all WPs | |
| C-002 tokens limited to declaring rules | yes | WP01, WP02 | |
| C-003 conservative fallback (bound OQ-14) | yes | WP01 | |
| C-004 programme landing | n/a | — | recorded as Branch Contract, not a WP deliverable (tasks.md:184) |
| C-005 evidence collection boundary | yes | WP04 | |
| SC-001 | yes | WP01, WP03 | |
| SC-002 | yes | WP01, WP03 | |
| SC-003 | yes | WP01, WP02 | recorded superset of plan's WP-2-only mapping (M-13) |
| SC-004 | yes | all WPs | |
| SC-005 | yes | WP04 | |

**Charter Alignment Issues:** none rising to a finding. Testing/quality/performance/determinism charter rules are preserved (errored-run=failed-run kept per D-P4/invariant 3; two-tier pass^k untouched; discrimination control invariant 5; ≥80% coverage addressed; cite-a-source satisfied by the new rubric). One informational note below on the charter's branch-strategy text vs the release programme's `dev` flow — recorded deviation under the charter's Exception Policy and bound BD-1, not a severity finding.

**Unmapped Tasks:** none — all T001–T015 roll up into WP01–WP04 with requirement refs consistent between tasks.md and each WP frontmatter (WP01–WP04 verified line-by-line against the tasks.md coverage table; the NFR-001/SC-003 superset mappings are the recorded tasks-phase rulings M-12/M-13, tasks.md:227-228).

**Informational notes (non-gating):**

1. *Issue-matrix heads-up (#3469):* resolved since the previous run — `issue-matrix.md` now exists (commit 859142a) with a row for `#234` (verdict `in-mission`, owning WPs WP01–WP04) and `#204` (`deferred-with-followup`, programme context). All other issue citations remain non-gating by the rule: `PR #203` (PR reference), `#226`/`#227`/`#233`/`#237` (context-only: programme, sibling missions, scope boundary).
2. *Charter branch-strategy staleness:* `.kittify/charter/charter.md` Branch Strategy says "All changes land on main through a pull request", while this mission (and the whole #204 programme) targets `dev` (`meta.json target_branch: dev`; bound BD-1 "PRs target dev; not to be relitigated"; C-004; Branch Contract recorded in plan.md and tasks.md). The charter text predates the release programme's dev flow; the deviation is recorded per the charter's Exception Policy and the Amendment Process captures such decisions at decision time. Recommend an explicit charter update outside `/analyze` (per the contract, principle changes do not happen here); not treated as a CRITICAL charter conflict because the operator-bound decision and recorded justification already satisfy the charter's own deviation mechanism, and re-litigating it would relitigate bound BD-1.

**Metrics:**

- Total Requirements: 19 tracked items (7 FR, 2 NFR, 5 C, 5 SC)
- Total Tasks: 15 subtasks in 4 work packages
- Coverage %: 18/19 = 94.7% (C-004 intentionally unmapped — branch contract, not a deliverable)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- Verdict: **ready** (no high/critical findings). The refreshed record updates the stale tasks.md pin (profile remap) so the implement claim can proceed; the two LOW findings are editorial and do not gate.
- Optional editorial follow-ups (operator approval required; NON-REMEDIATING here): align spec.md:151/:163 `RuleSurvivalCase` spans to `:50-70`; correct contracts §1.2 row-3 label; propose a charter branch-strategy update for the dev flow.
