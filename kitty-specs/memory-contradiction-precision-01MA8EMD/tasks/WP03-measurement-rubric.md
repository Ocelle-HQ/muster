---
work_package_id: WP03
title: Measurement artefact + BRIEF.md memory-layer rubric + changelog (FR-003, FR-004)
dependencies:
- WP02
requirement_refs:
- FR-003
- FR-004
- FR-005
- NFR-002
- C-001
- C-002
- SC-003
- SC-004
- SC-005
planning_base_branch: dev
merge_target_branch: dev
branch_strategy: Planning artifacts for this mission were generated on dev. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into dev unless the human explicitly redirects the landing branch.
subtasks:
- T010
- T011
- T012
- T013
phase: Phase 3 - Measurement + rubric
history:
- at: '2026-12-20T12:30:00Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: generic-agent
authoritative_surface: qa/memory-contradiction-evidence/
create_intent:
- qa/memory-contradiction-evidence/comparison.json
- qa/memory-contradiction-evidence/README.md
execution_mode: code_change
model: sonnet
owned_files:
- qa/memory-contradiction-evidence/**
- BRIEF.md
- CHANGELOG.md
role: implementer
tags: []
task_type: implement
tracker_refs: []
---

# Work Package Prompt: WP03 – Measurement artefact + rubric (FR-003, FR-004)

## ⚡ Do This First: Load Agent Profile

Use the `/spk-charter-profile-load` skill to load the agent profile specified in the frontmatter, and behave according to its guidance before parsing the rest of this prompt.

- **Profile**: `generic-agent`
- **Role**: `implementer`
- **Agent/tool**: `omp`

If no profile is specified, run `spec-kitty agent profile list` and select the best match for this work package's `task_type` and `authoritative_surface`.

## ⚠️ IMPORTANT: Review Feedback

Check the `review_ref` field in the event log (via `spec-kitty agent tasks status`); if review feedback exists, address every item before completing, recording progress with `spec-kitty agent tasks add-history WP03 --note "..."`.

## Objective

IC-03 (plan.md PD-4/PD-5): the issue's WP-3 deliverables — (1) a fixture-level before/after comparison artefact covering **both error directions** (missed conflicts and false alarms) over the WP01 corpus (FR-003/SC-003; acceptance bullet 4), (2) the BRIEF.md `## Memory layer` rubric section documenting the classification contract with concrete boundaries and examples (FR-004/SC-004; OQ-15, BD-4/OQ-16(a)), (3) the CHANGELOG entry.

Success = `qa/memory-contradiction-evidence/{comparison.json,README.md}` complete with provenance; BRIEF.md heading greps to the `#memory-layer` anchor `RUBRIC_CITATION` already cites; CHANGELOG entry under Unreleased `### Fixed`; full offline suite green; C-003 copied paths untouched.

## Context & Constraints (read first)

- **Artefact shape is normative**: `data-model.md` §ComparisonRow — one row per labelled corpus pair (the full WP01 label table, per SC-003's every-labelled-pair scope; a pair surfacing in neither run still gets a row with `baseActual`/`postFixActual` = `none` and `errorDirection` = `none`): `pairId`, `label`, `expected`, `baseActual` (`finding|none|supersession-note`), `postFixActual` (same domain), `errorDirection` (`false-alarm-removed` | `false-alarm-remaining` | `missed-conflict` | `none`). `false-alarm-remaining` and `missed-conflict` **must be empty** (SC-003; plan squad fold item 5).
- **Run positions** (PD-4; quickstart §4): the base ("before") run is at the **post-WP-1/pre-WP-2 commit on `dev`** — WP01's merge commit, the earliest commit containing the corpus with the gate absent (`04c1e5c` predates the corpus); the post-fix run is at the post-WP-2 commit (your lane base). The orchestrator names both SHAs in your task at claim time.
- **Base-run recipe (R-6 — agents never check out)**: materialise the base module read-only: `git show <base-sha>:src/adapters/memory/contradiction.ts` into `.scratch/m53-wp03-base/`; verify `git diff <base-sha> <post-fix-sha> -- src/adapters/memory/lint.ts` is empty (C-002 guarantees WP02 touched only `contradiction.ts`); run a scratch `pnpm exec tsx` probe importing the scratch `ContradictionLinter` (its `./lint.js` import resolves to a scratch copy of the current `lint.ts` with the two `../../core/...` import lines rewritten to repo-relative — mechanical, recorded, scratch-only) plus the real `FactParser` output over the corpus; record findings + supersession notes. Repeat with the current (post-fix) module. **If the scratch harness cannot reproduce the base run faithfully, stop and hand back to the orchestrator for the base capture — never fabricate a verdict** (`qa/refusal-evidence/README.md` precedent: real runs, recorded commands, no hand-made records).
- **Expected shape** (P-5; counts re-derived over the corpus as built — corpus texts are authoritative): 18 base findings → 3 post-fix; 15 `false-alarm-removed` rows; 0 `false-alarm-remaining`; 0 `missed-conflict`; 1 supersession row (`memory-project-status-0 → memory-project-status-1`, unchanged by the gate).
- **Rubric surface** (PD-5; BD-4): new `## Memory layer` section in `BRIEF.md` — heading text exactly `## Memory layer` so it slugifies to `#memory-layer`, the fragment `RUBRIC_CITATION` already cites (`src/adapters/memory/lint.ts:19-20`). Content: **§3.1 Staleness tolerance** (`STALENESS_TOLERANCE_DAYS = 90`, `lint.ts:25`, reference-date driven, no clock on the static path) so the citation's §3.1 reference resolves; **§3.2 Contradiction classification** = the substance of `contracts/contradiction-classification.md` (§1 emission chain, §2 deterministic patterns + copula-first precedence + `contentWords`/`STOP_WORDS` normalization, §2 verdict, §3 ambiguous-pair treatment, §4 supersession precedence, §6 boundary examples, §7 documented limits). Insert before the final `## Positioning note` section. **No redeclaration of `RUBRIC_CITATION`** (C-002); `docs/rubric/recorded-gaps.md` RG-006 stays untouched; the carried observations (citation URL host `garrison-hq` vs origin `Ocelle-HQ`; RG-006 closes-when wording) are recorded, **not fixed here** (BD-4).
- **CHANGELOG**: insert one entry at the **top** of the existing `### Fixed` section under `## Unreleased` (newest-first house style; heading at `CHANGELOG.md:27`, insert before the first entry — `#236` at `:29`; anchor re-pinned after #236 landed), user-facing wording per the file's existing style, citing #235: compatible memory facts sharing a single content word are no longer flagged as contradictory; genuine contradictions (including short facts) still produce findings with their fact IDs; dated supersessions keep their separate treatment.
- **Do not touch**: `src/**`, `tests/**`, `docs/rubric/**`, `tests/fixtures/memory/consistent`, `fixtures/cassettes/memory` (C-001/C-003; `tests/repo/budget.test.ts:53-54` copies those two paths).

## Subtasks

### T010 — Comparison artefact + provenance

- **Purpose**: FR-003/SC-003 — both error directions evidenced from real runs at the two named commits.
- **Steps**:
  1. Perform both runs per the base-run recipe above (base = WP01 merge commit; post-fix = lane base).
  2. Write `qa/memory-contradiction-evidence/comparison.json`: one ComparisonRow per pair in the full WP01 label table (SC-003 covers every labelled pair — not only pairs surfaced in either run; duplicate/never-surfacing pairs get `baseActual`/`postFixActual` = `none`, `errorDirection` = `none`), with the WP01 test file's label table as the label/expected source; plus the aggregate counts (base findings, post-fix findings, per-direction row counts, supersession rows).
  3. Write `qa/memory-contradiction-evidence/README.md`: what the artefact is, the provenance header (base SHA, post-fix SHA, exact generation commands, capture sha256 per the `qa/refusal-evidence/` precedent), the re-derived count table vs the P-5 expected shape, and the direction of every non-`none` row.
  4. Assert in the README (not by hand): `false-alarm-remaining` = 0 rows, `missed-conflict` = 0 rows — any nonzero count is a stop (an incomplete fix or an over-narrowed gate), reported with the offending pair.
- **Files**: `qa/memory-contradiction-evidence/{comparison.json,README.md}`
- **Validation**: T013.

### T011 — BRIEF.md `## Memory layer` section

- **Purpose**: FR-004/SC-004 — the published rubric surface; OQ-15's "document the supported deterministic patterns and treatment of ambiguous pairs".
- **Steps**: insert the section per the constraints above (exact heading; §3.1 + §3.2; substance mirrored from `contracts/contradiction-classification.md` in BRIEF.md's own voice — concrete boundary examples included; zero undocumented classification paths in the changed code, SC-004); verify the heading slugifies to `memory-layer` (`grep -n "^## Memory layer" BRIEF.md`).
- **Files**: `BRIEF.md`
- **Validation**: T013 anchor grep + the §3.1/§3.2 cross-check against `lint.ts:19-25` and the contract.

### T012 — CHANGELOG entry

- **Purpose**: user-visible behaviour change gets a curated entry (repo convention).
- **Steps**: append one `### Fixed`-style entry under Unreleased per the constraints above; keep it high-level (what an operator observes), cite #235.
- **Files**: `CHANGELOG.md`
- **Validation**: T013.

### T013 — Verification gates

- **Purpose**: the WP's acceptance evidence + mission-level ratchet re-verification.
- **Steps**:
  1. Anchor check: `grep -n "^## Memory layer" BRIEF.md` hits; the section's §3.1 names `STALENESS_TOLERANCE_DAYS` (90) and §3.2 mirrors the contract's patterns/verdict/ambiguous treatment.
  2. Artefact regeneration (quickstart §4, idempotent): re-run both linter runs and diff against the committed `comparison.json` — identical.
  3. `pnpm test` → full offline suite green (docs/evidence-only WP; the suite must not move).
  4. C-003 check: `git status --porcelain` shows no change under `tests/fixtures/memory/consistent` or `fixtures/cassettes/memory`; `tests/repo/budget.test.ts` passes within the suite.
  5. Record via `spec-kitty agent tasks add-history WP03 --note "..."`: both SHAs, the re-derived counts, the anchor grep, the suite result. Delete `.scratch/m53-wp03-*` probes.
- **Files**: none (evidence only).

## Test Strategy

- No new test files (the corpus suite is WP01/WP02's); verification is grep + regeneration-diff + the full suite once.
- Fully offline; no new dependencies.

## Definition of Done

- `comparison.json` + `README.md` complete with provenance and zero `false-alarm-remaining` / `missed-conflict` rows; counts re-derived over the corpus as built.
- BRIEF.md `## Memory layer` present with §3.1 + §3.2; `RUBRIC_CITATION` not redeclared; RG-006 untouched.
- CHANGELOG entry under Unreleased `### Fixed`; full suite green; C-003 paths untouched; edits confined to `owned_files`.

## Risks & Mitigations

- Anchor drift (R-5) → heading pinned exactly; T013 greps heading + anchor before hand-back.
- Base-run fidelity → `git show` materialisation + `git diff` empty-check on `lint.ts` + the stop/hand-back rule; no fabricated verdicts.
- Count drift vs P-5 → corpus texts are authoritative (PD-2); the README records the re-derived table against the expected shape, and a mismatch in direction (not count) is a stop.

## Rules

- Agents never commit, merge, rebase, check out, stash, reset or push — the orchestrator commits after scope + key checks. (`git show`/`git diff`/`git status` reads are permitted; scratch files are deleted before hand-back.)
- Edits confined to `owned_files`; nothing else in the tree may change.
- No network access; fully offline.
- Every comparison row comes from a real run at a named SHA — never hand-fabricated.
- Any pin drift outside the deliberate sets named above is a stop, not a re-pin.