---
work_package_id: WP01
title: Grade expected static findings
dependencies: []
requirement_refs:
- FR-001
- FR-002
- FR-003
- FR-004
- FR-005
- NFR-001
- NFR-002
- C-001
- C-002
tracker_refs: []
planning_base_branch: feat/static-skill-violations
merge_target_branch: feat/static-skill-violations
branch_strategy: Planning artifacts for this mission were generated on feat/static-skill-violations. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/static-skill-violations unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
- T004
- T005
agent: "codex"
history: []
agent_profile: node-norris
authoritative_surface: src/cli/index.ts
create_intent: []
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- src/cli/index.ts
- src/adapters/skills/schema.ts
- tests/skills/cli.test.ts
- docs/rubric/recorded-gaps.md
- site/src/content/docs/rubric/recorded-gaps.md
role: implementer
tags: []
shell_pid: "20151"
---
# WP01 — Grade expected static findings

Load node-norris using the resolved profile loader. Read the approved [spec](../spec.md), [plan](../plan.md), [probe](../research.md) and [task ownership and hand-back rules](../tasks.md). Work in the allocated lane. The orchestrator handles Git, external writes and state transitions. Independent review routes to reviewer-renata on gpt-6.2-astra. The authoritative seam is the completed static case in runStaticSkillCase.

## T001 — Establish red evidence (SC-001)

Record the baseline revision and versions. Activate the session toolchain in the lane shell. Use the orchestrator-supplied tools directory as SESSION_TOOLS and run:

```sh
export PATH="${SESSION_TOOLS:?session tools directory required}/node22/node_modules/.bin:$SESSION_TOOLS:$PATH"
node --version
pnpm --version
command -v heavy
```

Confirm Node 22 and pnpm 10.27.0, and use the frozen pnpm lockfile. If this sandbox exhibits the known WebAssembly memory reservation failure, retry the affected command with the local environment override `NODE_OPTIONS=--disable-wasm-trap-handler`. Keep that override out of tracked configuration. Run the research probe before grading changes. The current CLI returns 0 while its final shell assertion expects the CLI to return 1. In the existing CLI test file reproduce this with the temporary readable sample skill, correct false boolean and absent (layout)/warning pair. Confirm both fields exist separately. Use the existing CLI harness, temp directory cleanup and environment helper. Capture the canonical corpus and both register checker outputs using the T005 commands before changes.

## T002 — Grade the completed case (FR-001 through FR-005, C-001, C-002)

Type the array as optional, retaining unknown elements. Require boolean agreement and, for every declaration, an actual finding matching both path and severity. Guard non-null object shape before property access, ignore extra fields and allow each actual match to satisfy repeated declarations. Missing or empty list requires zero pairs. Preserve the complete actual findings array, existing execution-error catch, behavioral dispatcher and aggregation. Correct only the obsolete comparison comment in the schema file. Leave its runtime schema and the original CTS oracle intact.

## T003 — Verify comparison boundaries (SC-001, SC-002, SC-004)

Check wrong path, wrong severity, one missing pair among several, cross-pair, and correct findings with wrong boolean. Assert exit 1, failed totals, actual findings and absence of an execution-error flag. Independently parse the same fixture, invoke unmodified semantic and layout validation and deep-compare the concatenated ordered objects to the CLI result including messages, sections and duplicates. Exercise a passing reversed subset drawn from both finding sources, extra actual findings, duplicate declarations and differing messages/extra fields. Verify omitted and empty arrays for matching and mismatching booleans.

Exercise each of the six malformed entries in the specification on the same readable fixture with its correct false boolean. Append a following valid sibling using that fixture, false boolean and genuine (layout)/error pair. Assert ordinary failure for each malformed case and pass for the sibling. Assert that a non-array value yields manifest exit 2 before execution and that a missing fixture with expected false yields an errored failed case and exit 1.

## T004 — Preserve CLI behavior (SC-003, NFR-001, NFR-002)

Clear both MUSTER_ENDPOINT and MUSTER_BASE_URL, restoring them after tests. Invoke an absolute temp manifest path from outside its directory with relative skill paths. Repeat the static-only invocation and compare verdicts and ordered findings. Assert JSON totals and human summaries/case lines for all-passing and failed runs (exits 0 and 1). For the mixed manifest with no endpoint, assert skipped behavioral cases contribute to total and skipped only. Reuse existing SKIP assertions and augment the JSON counts.

## T005 — Record resolution, verify and hand back (SC-001 through SC-004)

Add the same dated RG-010 resolution note and regression reference to both registers. Preserve their historical status enum and ensure canonical evidence resolves on the final source. For a citation made stale by this WP's CLI line shifts, locate the same symbol in the final source and update only the numeric line or range in the canonical recorded-gaps.md. RG-007, RG-010 and RG-011 are potential examples. Preserve historical text, symbol names and citation targets. If a repair requires anything broader, hand it back before the gate. Leave site baseline diagnostics intact. Complete this checklist from the repo root:

- [ ] `node scripts/check-rubric-citations.mjs --root docs/rubric` exits 0.
- [ ] `node scripts/check-register-schema.mjs docs/rubric/recorded-gaps.md` exits 0.
- [ ] `node scripts/check-register-schema.mjs site/src/content/docs/rubric/recorded-gaps.md` produces the baseline diagnostic set from T001. Check identical dated resolution notes.
- [ ] Optionally compare `node scripts/check-rubric-citations.mjs --root site/src/content/docs/rubric` before and after as an additional diagnostic. Record pre-existing errors separately.

 Run each gate in sequence using the existing heavy wrapper for heavy commands:

```sh
heavy pnpm exec vitest run tests/skills/cli.test.ts tests/cts/skills-suite.test.ts tests/scripts/check-register-schema.test.ts
heavy pnpm typecheck
heavy pnpm build
heavy pnpm test
heavy pnpm test:coverage
test -s coverage/lcov.info
```

Record gate exits, counts and the red-to-green transition. Isolate and report any pre-existing failures against the baseline. Return the scoped diff and evidence to the orchestrator for scope/key checks, commit and review. No generated coverage or dist files enter the commit.

## Activity Log
- 2026-11-28T22:45:57Z – codex – shell_pid=15092 – Assigned agent via action command
- 2026-11-28T22:49:38Z – codex (node-norris) – WP01 implementation hand-back. Baseline `700272309bfa92f562bd8a2547aabadb0570eeb7`, Node 22.23.5, pnpm 10.27.0, Vitest 4.1.9. With both endpoint settings cleared, the source CLI cross-pair probe initially exited 0 with one pass and then exited 1 with one ordinary failure and the same five ordered findings. Before the grader edit the CLI regression run exited 1 (10 failed, 53 passed). The four pair mismatch and six malformed-entry cases each returned 0 where 1 was expected.
  - Owned lane edits: `src/cli/index.ts`, `src/adapters/skills/schema.ts`, `tests/skills/cli.test.ts`, `docs/rubric/recorded-gaps.md`, `site/src/content/docs/rubric/recorded-gaps.md`. No out-of-map lane edits. Static matching uses strict equality for both fields of one actual finding and lets a finding satisfy repeated declarations. The schema's present non-array rejection and the existing missing-fixture execution-error test also passed.
  - Sequential heavy gates all exited 0: focused run 6 files, 121 passed, 2 skipped; typecheck; build; full test run 198 files, 3961 passed, 3 skipped; coverage run 198 files, 3961 passed, 3 skipped. All five instrumented lines in the new grader logic were exercised. LCOV nonempty (187261 bytes). `git diff --check` passed.
  - Both canonical checker scripts exited 0, including all 12 register entries. Canonical CLI citation corrections in RG-007, RG-010 and RG-011 changed numeric anchors only. RG-010 resolution paragraphs are identical. The site schema checker exited 1 with the same 18 baseline diagnostics byte for byte. The optional site rubric checker exited 1 with the same seven pre-existing diagnostics after stripping report locations. Its RG-011 report location moved from 113 to 115 with the new paragraph.
- 2026-11-28T22:50:26Z – codex – shell_pid=15092 – Local CLI plants, focused and full gates, and canonical checks passed.
- 2026-11-28T22:50:28Z – codex – shell_pid=20151 – Started review via action command
