---
work_package_id: WP01
title: Validate the comparison manifest
dependencies: []
requirement_refs:
- FR-001
- FR-002
- FR-005
- C-001
tracker_refs: []
planning_base_branch: feat/competing-skill-routing
merge_target_branch: feat/competing-skill-routing
branch_strategy: Planning artifacts for this mission were generated on feat/competing-skill-routing. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/competing-skill-routing unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
agent: "codex"
history: []
agent_profile: node-norris
authoritative_surface: src/adapters/skills/validate.ts
create_intent:
- src/adapters/skills/compare-manifest.ts
- tests/unit/skills-compare-manifest.test.ts
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- src/adapters/skills/compare-manifest.ts
- src/adapters/skills/validate.ts
- tests/unit/skills-compare-manifest.test.ts
role: implementer
tags: []
shell_pid: "11505"
---
# WP01 · Validate the comparison manifest

Load .claude/agents/node-norris.md and read spec.md, plan.md, research.md, data-model.md, quickstart.md and tasks.md before editing. Implement only in the orchestrator-materialized lane. Read the shared-file table, hand-back points and orchestration rules. Scope new files to create_intent and edits to owned_files. Use session scratch with m21-wp01 prefix for planted failures and logs.

## T001 · Pin manifest preflight

Write red-first tests with real SKILL.md directories from a temporary unrelated cwd. Plant a bad last label, duplicate IDs/names, unknown keys, reserved names, basename mismatch, invalid shape, missing file, invalid runs, and invalid optional metadata on an otherwise usable skill. Invalid cases fail with contextual diagnostics. The unrelated optional metadata case succeeds.

## T002 · Load candidates with shared rules

Read YAML version 1, ordered candidates and queries, and positive safe integer runs default 3. Resolve candidate directories from the manifest, parseSkill, and share the existing name and description rules with validateStatic without changing its results. Enforce exact string labels, case-sensitive IDs and reserved names per FR-001.

## T003 · Expose stable request inputs

Return ordered names, exact descriptions, SHA-256 lowercase hex fingerprints, original query IDs/text/expected and runs. Test known hashes against node crypto using a multiline parsed description, then change one description and verify only its fingerprint changes. Keep optional metadata, labels and IDs out of offered tools. Run existing skills validate/frontmatter tests and both strict type checks.

## Acceptance and hand-back

Report the red-first diagnostic, plant, restored green outcome, commands, affected files, and any deviations. Reviewer-renata independently replays the negative and positive proofs. Agents perform no Git/GitHub writes or state transitions. Orchestrator owns check, commit, review transition and integration.

## Activity Log

The orchestrator appends the implementer’s files, red-first proof, restored gate counts and decisions in this main-checkout log before independent review.
- 2026-11-30T15:22:56Z – codex – shell_pid=8559 – Assigned agent via action command
- 2026-11-30T15:26:30Z – codex – shell_pid=8559 – Ready for review
- 2026-11-30T15:26:32Z – codex – shell_pid=11505 – Started review via action command
- 2026-11-30T15:28:33Z – codex – shell_pid=11505 – Independent GPT review approved. Evidence in kitty-specs/competing-skill-routing-01M8PFY5/reviews/WP01-review.md.

## WP01 implementation hand-back

Implemented T001–T003 in lane-a. Owned changes:

- `src/adapters/skills/compare-manifest.ts`: `loadCompareManifest(path)` returns `{ candidates, tools, queries, runs }`. Candidates contain name, exact parsed description and lowercase SHA-256 fingerprint. Tools use the inherited function name/description payload. Queries retain exact ordered ID, text and expected strings.
- `src/adapters/skills/validate.ts`: extracted `validateNameAndDescription` and reused it in the existing static path after schema validation. Existing optional and profile checks retain their order.
- `tests/unit/skills-compare-manifest.test.ts`: temporary real skills and a separate cwd; exact ordered inputs and hashes, narrow required-field validation, strict labels and input diagnostics.

Before editing, the upstream agentskills.io pinned commit returned HTTP 200 using `curl -fsSL -o /dev/null -w '%{http_code}\\n' https://api.github.com/repos/agentskills/agentskills/commits/5d4c1fda3f786fff826c7f56b6cb3341e7f3a911`. Node v22.23.5 and pnpm 10.27.0. Each Node/pnpm run sourced the session environment first.

- Red: `heavy pnpm test tests/unit/skills-compare-manifest.test.ts` exited 1 because the suite imported the missing comparison manifest module.
- Plant: copied source, tests, package and Vitest config to a scratch directory, linked the existing dependencies, removed the exact-label membership guard, and ran `heavy pnpm test tests/unit/skills-compare-manifest.test.ts` there. The plant exited 1 with 2 tests failing, for a case-mismatched final label and a trailing-space final label. Both expected the loader to throw. Scratch copy removed.
- Green: `heavy pnpm test tests/unit/skills-compare-manifest.test.ts tests/unit/skills-validate.test.ts tests/unit/skills-frontmatter.test.ts tests/unit/frontmatter.test.ts` passed 95 tests in 4 files, including all 31 comparison manifest tests.
- `heavy pnpm typecheck` and `heavy pnpm typecheck:tests` both passed. `git diff --check` passed. Read-only status showed the three owned files.
- Charter context lookups for `section:terminology-canon` and `section:code-review-checklist` returned “No charter section found” in the lane, and no corresponding headings appeared in the checked-out charter files. Worked from the implement prompt bootstrap, repository AGENTS.md, node-norris profile and finalized mission documents.
- Per FR-001, invalid unrelated optional skill metadata is accepted. Comparison still rejects invalid required fields on real skills. Diagnostic list positions are one-based. No implementation scope changes or Git/GitHub writes.
- Targeted coverage: `heavy pnpm test:coverage tests/unit/skills-compare-manifest.test.ts --coverage.include=src/adapters/skills/compare-manifest.ts --coverage.reportsDirectory=/tmp/m21-wp01-coverage` passed 31 tests and reported 100% of statements, branches, functions and lines in the new loader.
