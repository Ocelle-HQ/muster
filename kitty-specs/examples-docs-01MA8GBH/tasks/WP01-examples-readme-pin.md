---
work_package_id: WP01
title: FR-004 examples README docs-accuracy pin (red-first)
dependencies: []
requirement_refs:
- FR-004
planning_base_branch: dev
merge_target_branch: dev
branch_strategy: Planning artifacts for this mission were generated on dev. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into dev unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
history: []
agent_profile: implementer-ivan
authoritative_surface: tests/scripts/
create_intent:
- tests/scripts/examples-readme.test.ts
execution_mode: code_change
model: sonnet
owned_files:
- tests/scripts/examples-readme.test.ts
role: implementer
tags: []
tracker_refs: []
---

# WP01 — FR-004 examples README docs-accuracy pin (red-first)

## ⚡ Do This First: Load Agent Profile

Use the `/spk-charter-profile-load` skill to load the agent profile specified in the frontmatter (or any user-defined profile), and behave according to its guidance before parsing the rest of this prompt.

- **Profile**: `implementer-ivan`
- **Role**: `implementer`
- **Agent/tool**: `omp`

If no profile is specified, run `spec-kitty agent profile list` and select the best match for this work package's `task_type` and `authoritative_surface`.

**Reviewer** (independent; re-runs every proof itself): `reviewer-renata` / Opus.

## Objective

IC-01 (plan.md): the FR-004 docs-accuracy pin — the non-vacuity ratchet for FR-001..FR-003 (PD-1, PD-2, PD-3). One new offline Vitest file, `tests/scripts/examples-readme.test.ts`, pinning `examples/README.md`'s command-table completeness and live/static classification against the `examples/` tree on disk, so the README and `examples/` cannot drift silently again (spec Edge Cases).

The TDD order is inverted by design: this WP's deliverable IS the red test. It must fail on the unmodified README with the contract's five-way co-failure signature, and that failure output is the evidence (contract "Red-first evidence"; ground rules: show it failing for the right reason first). The green side lands in WP02 — do NOT fix the README here (C-001: this WP owns the test file only).

## Context & Constraints (read first)

- **Contract of record**: `kitty-specs/examples-docs-01MA8GBH/contracts/examples-readme-pin.md` — inputs, the five assertions, red-first evidence, failure signature, and the "Out of contract" list. Implement exactly that; add no assertions beyond it (no prose pins beyond the three truth claims — NFR-003; no install-line assertions; no cassette/manifest assertions — C-002).
- Plan PD-2 (placement/mechanism) and PD-3 (assertion semantics); spec FR-004, E1–E9 baseline evidence; spec Testing section (red-first requirement).
- Current stale surface: `examples/README.md` (57 lines) — command table at :9-21 (11 rows covering 10 dirs), the blanket graceful-skip claim at :5, the a2a row at :17 ("static-only"), the Endpoint setup section at :23-41, the file-layout block at :45-57 (10 dirs).
- `examples/` on disk: 21 entries = `README.md` + 20 directories (E1; verified at base `6e97eac`, which is this mission's code base).
- Placement: `tests/scripts/` is auto-discovered via the `tests/**/*.test.ts` include (`vitest.config.ts:5`). The pin is the FIRST script-less resident of that directory (PD-2): the convention header at `tests/scripts/check-rubric-citations.test.ts:1-9` documents tests of repo-maintenance scripts; this file documents the docs-consistency class in its own header comment.
- repoRoot pattern: `fileURLToPath(new URL("../../", import.meta.url))` (`tests/scripts/check-rubric-citations.test.ts:23`).
- Offline and deterministic: `node:fs` + string parsing only — no network, no endpoint, no child processes, no temp dirs (NFR-001; contract "Failure signature").
- Out of scope (C-001/C-002): `examples/README.md` itself (WP02), example manifests, cassettes, root `README.md`, any new `scripts/*.mjs` checker (PD-2 rejected that alternative), fixture copies (PD-2: the pin must read the real shipped tree).

## Subtasks

### T001 — Author the pin test

- **Purpose**: the ratchet (FR-004; contract assertions 1–5).
- **Steps**: create `tests/scripts/examples-readme.test.ts` implementing, in order:
  1. **Inputs** (contract §Inputs): enumerate `examples/` directories only (`readdirSync` with `withFileTypes`; `README.md` is a file, not a directory); read `examples/README.md` raw text; isolate the command table between the `## Commands` heading and the next `##` heading; parse the table rows (pipe-delimited lines, header and `|---|` separator excluded).
  2. **Assertion 1 — completeness**: every directory on disk appears in a command-table row via the separator-delimited path token `examples/<dir>/` somewhere in the row — any cell, command text included — never a bare-name substring (bare `memory` would match the `memory-utilization` row and bare `skills` the `skills-compare` row; the token closes that ratchet hole, since `examples/memory/` is not a substring of `examples/memory-utilization/…`). The failure message lists the missing directories.
  3. **Assertion 2 — a2a row truth**: the a2a row's live/static classification (assertion 4's column — the retained Mode cell still reads "static-only" and is not the predicate, PD-4) is not static-only and the row mentions both behavioral-yaml paths (`examples/a2a/behavioral-explicit.yaml`, `behavioral-persona.yaml`; E4). Red state: fails via the missing yaml mentions and the Mode cell reading "static-only" (T002 signature).
  4. **Assertion 3 — memory-utilization claim** (mechanically decidable predicate per contract §Assertions item 3): split the README into sentences (split at `.`/`!`/`?` or line end) and apply two checks — (a) forbidden: no sentence containing all of 'skip', 'gracefully' and 'exit 0' may exist unless the same sentence also names `memory-utilization` (as the exception); (b) required: the README contains a statement that names `memory-utilization`, states exit 1 with no graceful skip, and cross-references guide §3.
  5. **Assertion 4 — live/static classification**: a live/static column exists and each directory's classification matches E6 exactly — live-capable: `behave, skills, memory-utilization, a2a, skills-compare` (5); static-only: the remaining 15 directories.
  6. **Assertion 5 — cassette pointer**: the README contains a pointer to `fixtures/cassettes/` (E7; FR-002).
  7. File header comment: document the docs-consistency class and the first-script-less-resident note (PD-2).
- **Files**: `tests/scripts/examples-readme.test.ts`
- **Validation**: `pnpm typecheck:tests` green (the file type-checks); `pnpm vitest run tests/scripts/examples-readme.test.ts` red — T002 proves it is the RIGHT red.

### T002 — Red-first capture

- **Purpose**: the contract's red-first evidence (contract §Red-first evidence; spec Testing; ground rules red-first bar).
- **Steps**: run `pnpm vitest run tests/scripts/examples-readme.test.ts` on the unmodified README. Expected signature — ALL five assertions co-fail:
  - assertion 1 lists exactly the 10 missing directories: `memory-utilization, skills-compare, skills-diff, repo-run, rule-pack, resolve-field-provenance, baseline-and-waivers, claude-subagent, cursor-rules, skprofile`;
  - assertion 2 fails (the a2a row at README:17 is static-only; no behavioral-yaml mention);
  - assertion 3 fails on both halves (the blanket sentence at README:5 carries skip + gracefully + exit 0 without naming memory-utilization; no exit-1 statement exists anywhere);
  - assertion 4 fails (no live/static column);
  - assertion 5 fails (no `fixtures/cassettes/` pointer).
  Capture the failing output; the orchestrator records it in the WP review record. The red interval never lands on `dev` (mission PR squash-merge, PD-1) — do not commit the README fix, do not touch the README.
- **Files**: none (evidence capture only).
- **Validation**: the run fails with exactly that signature. **Stop condition**: any other failure mode (a test bug, a crash, a different missing-dir set, fewer co-failing assertions) — stop and report; do not tune the test until the red "looks right".

### T003 — Gates + evidence

- **Purpose**: the WP's verification gate (plan cross-cutting acceptance).
- **Steps**: `pnpm typecheck` and `pnpm typecheck:tests` green; confirm offline/deterministic — two consecutive scoped runs produce identical output and the test reads files only (no network, no `dist/`); record the gate counts and the red-first evidence via `spec-kitty agent tasks add-history WP01 --note "..."` and the Activity Log.
- **Files**: none.

## Test Strategy

- Vitest; scoped runs on `tests/scripts/examples-readme.test.ts` only (the full suite is the WP02/mission gate — no parallel duplicate runs).
- No build needed: the pin reads repository files, never `dist/`.
- `pnpm typecheck:tests` after the edit; no new dependencies; fully offline (NFR-001).

## Definition of Done

- `tests/scripts/examples-readme.test.ts` implements the contract's five assertions exactly — no more, no fewer; matching per contract (path token with any-cell scope; sentence-split predicate; exact E6 set; cassette pointer).
- Red-first evidence captured with the contract's five-way co-failure signature; the failure output names the 10 missing directories.
- `pnpm typecheck` + `pnpm typecheck:tests` green; two consecutive runs deterministic; edits confined to `owned_files`.

## Risks & Mitigations

- Over-pinning prose (brittleness vs NFR-003) → structural assertions only, per the contract's "Out of contract" list.
- Bare-name substring ratchet hole → separator-delimited `examples/<dir>/` token matching (PD-3).
- Red for the wrong reason → T002's named signature is the stop gate; the independent Opus reviewer re-runs the red proof itself.
- Assertion-3 predicate ambiguity → the contract pins it mechanically (forbidden-sentence test + required exit-1 statement); implement the contract's wording — the reviewer checks the predicate against the contract, not against taste.
- Column-detection brittleness in assertion 4 → locate the live/static column by its header (e.g. a header cell matching `live/static`), not by position; the E6 set comparison is the substance.

## Rules

- Agents never commit, merge, rebase, check out, stash, reset or push — the orchestrator commits after scope + key checks.
- Edits confined to `owned_files`; nothing else in the tree may change (C-001).
- No network access; the pin is offline and deterministic (NFR-001).
- Any failure outside the contract's named signature is a stop, not a re-pin.
- Model routing stands as recorded: sonnet implement, Opus review; never Fable (TD-01).
