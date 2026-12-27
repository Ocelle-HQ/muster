---
work_package_id: WP02
title: Evidence gate — assertion-evidence condition in classifyPair (FR-002)
dependencies:
- WP01
requirement_refs:
- FR-002
- FR-005
- NFR-001
- NFR-002
- C-001
- C-002
- SC-001
- SC-002
- SC-005
planning_base_branch: dev
merge_target_branch: dev
branch_strategy: Planning artifacts for this mission were generated on dev. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into dev unless the human explicitly redirects the landing branch.
subtasks:
- T006
- T007
- T008
- T009
phase: Phase 2 - Evidence gate
history:
- at: '2026-12-20T12:30:00Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: implementer-ivan
authoritative_surface: src/adapters/memory/
create_intent: []
execution_mode: code_change
model: sonnet
owned_files:
- src/adapters/memory/contradiction.ts
role: implementer
tags: []
task_type: implement
tracker_refs: []
---

# Work Package Prompt: WP02 – Assertion-evidence gate (FR-002)

## ⚡ Do This First: Load Agent Profile

Use the `/spk-charter-profile-load` skill to load the agent profile specified in the frontmatter, and behave according to its guidance before parsing the rest of this prompt.

- **Profile**: `implementer-ivan`
- **Role**: `implementer`
- **Agent/tool**: `omp`

If no profile is specified, run `spec-kitty agent profile list` and select the best match for this work package's `task_type` and `authoritative_surface`.

## ⚠️ IMPORTANT: Review Feedback

Check the `review_ref` field in the event log (via `spec-kitty agent tasks status`); if review feedback exists, address every item before completing, recording progress with `spec-kitty agent tasks add-history WP02 --note "..."`.

## Objective

IC-02 (plan.md PD-1): add the deterministic **assertion-evidence gate** inside `classifyPair`'s contradiction branch of `src/adapters/memory/contradiction.ts`, making WP01's red corpus suite green while the nine existing tests stay green unmodified. The mechanism is fully pinned by `contracts/contradiction-classification.md` §1–§3 and probe-validated (research.md P-2/P-3/P-5) — implement it as written; do not redesign.

Success = `pnpm vitest run tests/unit/memory/contradiction-precision.test.ts` fully green; `pnpm vitest run tests/unit/memory/contradiction.test.ts` green unmodified; corpus lint byte-stable across two runs; `pnpm typecheck`, `pnpm typecheck:tests` and the full offline suite (`pnpm test`) green.

## Context & Constraints (read first)

- **Normative contract**: `kitty-specs/memory-contradiction-precision-01MA8EMD/contracts/contradiction-classification.md` — §1 emission chain, §2 gate patterns + precedence + normalization + verdict, §3 ambiguous-pair treatment (fail-closed), §6 boundary examples, §7 documented limits. `data-model.md` §AssertionEvidence is the entity record.
- **Emission chain is unchanged except condition 4** (contract §1): `buildPairs` (`src/adapters/memory/contradiction.ts:119-137`), the `topicRelated` pre-filter (`:75-79` via `:220`), the supersession branch (`:152-167`, checked **first**), the identical-text exclusion (`:170`) and the UTF-16 ordering (`:226-231`) all stay exactly as they are (FR-005 ratchet).
- **Gate patterns** (contract §2, parsed on the lowercased, trimmed text; copula tried **first**, assignment only when the copula does not match):
  - Copula: `^(?:the\s+)?(.+?)\s+(?:is|are)\s+(.+?)\.?$` — subject = group 1 (optional leading "the"), value = group 2 (to the optional trailing period). Present tense only.
  - Assignment: `^([^:]+):\s*(.+?)\.?$` — key = group 1, value = group 2.
- **Normalization**: subject/key → the existing `contentWords` (`:51-58`; lowercased, length ≥ 3, minus the 58-word `STOP_WORDS` `:40-49`), **reused as-is** — no noise word re-admitted (R-6); words sorted and space-joined for comparison.
- **Verdict** (contract §2): finding iff both assertions parse, both normalized keys are **non-empty**, the key sets are **equal**, and the values **differ** (lowercased string inequality — negation like "is not available" vs "is available" is handled by value inequality; no separate polarity detector).
- **Ambiguous → no finding** (contract §3): either fact fails to parse, a normalized key is empty, or the keys differ. Precision-first, fail-closed.
- **C-002**: `src/adapters/memory/lint.ts` is NOT touched; `RUBRIC_CITATION` (`lint.ts:19-20`) is NOT redeclared; findings keep carrying it unchanged.
- **NFR-001**: the gate is a pure function — no `Math.random()`, `Date.now()` or locale collation; two regex matches per candidate pair on the static path.
- **No global overlap threshold** (contract §5; the issue forbids one without regression evidence — the gate makes one unnecessary).
- The WP01 corpus + red test exist on `dev` at the lane base: `tests/fixtures/memory/contradiction-corpus/` and `tests/unit/memory/contradiction-precision.test.ts` — read them, do not edit them (WP01's owned files; a genuinely broken corpus pin is a stop, reported).

## Subtasks

### T006 — Assertion-evidence parse helper

- **Purpose**: the contract §2 parse, as one file-local pure helper (e.g. `parseAssertion(text)`), next to `contentWords`.
- **Steps**: lowercases + trims the fact text; tries the copula pattern, then the assignment pattern (contract §2 precedence); normalizes the subject/key with `contentWords` (reused as-is), sorts the words and joins them; returns `{ pattern: "copula" | "assignment", subjectKey, value }` (data-model §AssertionEvidence; value = everything after the copula/colon with the trailing period stripped) or `undefined` when no pattern matches.
- **Files**: `src/adapters/memory/contradiction.ts`
- **Validation**: exercised through the corpus + CLI tests in T008 (the gate is a pure function → table-testable; no separate test file — WP01's suite is the test surface).

### T007 — Wire the gate into the contradiction branch

- **Purpose**: contract §1 condition 4 — the only behavioural change in the mission.
- **Steps**: inside `classifyPair` (`:144-182`), keep the supersession branch and the identical-text exclusion exactly as they are; inside the contradiction branch, emit the `ContradictionFinding` only when the evidence gate holds for the pair (both parse, both keys non-empty, key sets equal, values differ — contract §2 verdict); otherwise emit nothing (ambiguous → fail-closed, contract §3). Add a docstring on the gate citing the BRIEF.md `## Memory layer` section (`BRIEF.md#memory-layer`, §3.2 — the anchor `RUBRIC_CITATION` already cites; WP03 creates the section in the same mission PR, so the citation resolves at merge).
- **Files**: `src/adapters/memory/contradiction.ts`
- **Validation**: T008.

### T008 — Scoped green

- **Purpose**: prove the gate flips WP01 red → green without moving any existing pin.
- **Steps**:
  1. `pnpm vitest run tests/unit/memory/contradiction-precision.test.ts` → fully green (every labelled pair at its expected classification, library + CLI surfaces).
  2. `pnpm vitest run tests/unit/memory/contradiction.test.ts` → green, nine tests, **no edits** (P-3 verified the gate preserves all nine: the supersession pair never reaches the gate; the discrimination-control disjoint keywords are not topic-related; the pinned `memory-contact-method-0/1` IDs survive).
  3. `pnpm typecheck && pnpm typecheck:tests` → green.
  - **Stop condition**: any of the nine existing tests failing means the gate over-narrowed — stop and report; do not re-pin, do not touch that file.
- **Files**: none (evidence only).

### T009 — Determinism, full suite, transition evidence

- **Purpose**: NFR-001/NFR-002 mission gates + closing the intentional red window (tasks.md R-3/R-5).
- **Steps**:
  1. Determinism check (quickstart §Determinism): run the corpus lint twice on identical inputs (scratch `pnpm exec tsx` probe or the suite's own replay) and diff — byte-identical required (no clock/random/locale in the changed path).
  2. `pnpm test` → full offline suite green, zero endpoint calls (SC-005/NFR-002).
  3. Record via `spec-kitty agent tasks add-history WP02 --note "..."`: the red→green transition (WP01's failing false-alarm assertions now passing), the gate counts, the determinism result. Delete scratch probes.
- **Files**: none (evidence only).

## Test Strategy

- Vitest; scoped runs on the two contradiction test files, then the full suite once (no parallel duplicate runs; charter tactic).
- The gate is table-testable through the corpus fixture + the CLI surface; ≥80% new-code coverage is satisfied by the pure-function design (charter gate).

## Definition of Done

- The gate implemented exactly per contract §2–§3 in `src/adapters/memory/contradiction.ts`; supersession, pair selection, `topicRelated`, the identical-text exclusion and ordering untouched.
- WP01's suite fully green; the nine existing tests green unmodified; typechecks, determinism and the full offline suite green.
- Transition evidence recorded; `lint.ts` untouched; edits confined to `owned_files`.

## Risks & Mitigations

- Over-narrowing genuine conflicts outside the corpus (R-1) → contract §6 boundary examples are the pass list and §7 the documented limits; P-2/P-3/P-5 probe-validated the shapes; the nine-test ratchet is the guard.
- Gate placed outside the contradiction branch (e.g. pre-filtering pairs) → would change `topicRelated` behaviour and break the discrimination control; the contract §1 chain pins the location.
- Supersession regression → the branch is checked first and untouched; the corpus dated-update assertion (WP01 T003) is the ratchet.

## Rules

- Agents never commit, merge, rebase, check out, stash, reset or push — the orchestrator commits after scope + key checks.
- Edits confined to `owned_files` (`src/adapters/memory/contradiction.ts` only); nothing else in the tree may change.
- No network access; fully offline and deterministic.
- The contract is normative — implement §2–§3 as written; any deviation is a stop, not an improvement.
- Any pin drift outside the deliberate sets named above is a stop, not a re-pin.