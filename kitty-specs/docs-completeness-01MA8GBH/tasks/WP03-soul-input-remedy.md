---
work_package_id: WP03
title: FILE_ERROR root-source remedy + CLI test + README troubleshooting note (FR-003, FR-004, FR-005)
dependencies:
- WP01
- WP02
requirement_refs:
- FR-003
- FR-004
- FR-005
- SC-004
- C-006
- NFR-003
planning_base_branch: dev
merge_target_branch: dev
branch_strategy: "Single-branch topology (`--topology single_branch`, meta.json `topology_source: explicit`): planning base and merge target are both `dev`; this WP's changes land on `dev` on the mission's single branch and the mission reaches its merge target by one pull request (plan.md branch contract). Shared-file protocol: `README.md` is edited sequentially by WP01/WP02/WP03 in disjoint sections; WP03 owns only the new `## Troubleshooting` region. Dependencies on WP01/WP02 are merge-order only (README hunks stay ordered, PD-6); the code/test surface is semantically independent (IC-02/IC-03)."
subtasks:
- T007
- T008
- T009
- T010
agent: omp
history:
- at: '2026-12-20T12:47:16Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: implementer-ivan
authoritative_surface: src/cli/soul-input.ts
create_intent:
- tests/unit/soul-input-error.test.ts
execution_mode: code_change
model: sonnet
owned_files:
- README.md
- src/cli/soul-input.ts
- tests/unit/soul-input-error.test.ts
role: implementer
---

# WP03 — FILE_ERROR root-source remedy + CLI test + troubleshooting note (FR-003/004/005, SC-004)

## ⚡ Do This First: Load Agent Profile

Use the `/spk-charter-profile-load` skill to load the agent profile specified in the frontmatter (`implementer-ivan`) and behave according to its guidance before parsing the rest of this prompt.

## Context

Mission `docs-completeness-01MA8GBH` (muster#209): `FILE_ERROR` (`src/cli/soul-input.ts:7`) — "Soul input is not a verified file inside the trusted Soul root." — never names where the trusted root came from or how to choose another. `makeSoulInput` resolves `capturedRoot ?? process.env["MUSTER_SOUL_ROOT"] ?? cwd` (`soul-input.ts:15`); `check` and `resolve` both surface the error through it (`src/cli/index.ts:2956`, `:2985`). In repo mode the captured repo root wins and `MUSTER_SOUL_ROOT` is never consulted (spec-squad R1 sev2, folded at `99ef34e`) — the remedy line must name the ACTUAL root source and mention `MUSTER_SOUL_ROOT` only for non-repo invocations. Last slice of the sequential single lane (merge-order dependency on WP01/WP02 only).

## Steps (TDD per DIRECTIVE_034 — red first)

### T007 — Red: CLI-level test, both modes (PD-4, plan.md:108)

New file `tests/unit/soul-input-error.test.ts`, driving the in-process `runCli(argv, {out, err})` seam (`src/cli/index.ts:3508`; `RunCliOptions.repo` injects the repo context at `:214`). Precedent: `tests/unit/soul-input-root.test.ts` (same seam, `vi.stubEnv("MUSTER_SOUL_ROOT", …)`, exit-2 assertions, `afterEach(vi.unstubAllEnvs)`).

1. **Non-repo** (`io.repo` unset): `vi.stubEnv("MUSTER_SOUL_ROOT", tmpRoot)` — the only mode where it is consulted — run `check` with an escaping input; assert the captured stderr contains `MUSTER_SOUL_ROOT` and the return code is 2. Same for `resolve`.
2. **Repo mode**: inject a minimal `NativeRepoContext` via `options.repo` with `root` set to a temp dir; assert the line names the repository root and does NOT contain `MUSTER_SOUL_ROOT`. Carried squad note: `NativeRepoContext` has NINE fields — `root`, `layer`, `collect` (`src/cli/repo-dispatch.ts:23-27`) plus `RepoInvocation`'s `baseUrl`, `model`, `operatorModel`, `apiKeyEnv`, `budget`, `asOf` (`:16-22`); construct the full object.

Run the file against the CURRENT constant first: it must FAIL for the right reason (the old message has no remedy clause). Record the failing evidence (`spec-kitty agent tasks add-history`).

### T008 — Reword FILE_ERROR (PD-3, plan.md:104-107)

`FILE_ERROR` becomes a function of the resolved root source inside `makeSoulInput`. Exact strings (wording is pinned — do not paraphrase):

- non-repo (no `capturedRoot`): `Soul input is not a verified file inside the trusted Soul root (the working directory by default; set MUSTER_SOUL_ROOT to choose another).`
- repo mode (`capturedRoot` set): `Soul input is not a verified file inside the trusted Soul root (the repository root).`

The base sentence stays identical in both; no absolute paths are interpolated (privacy-safe, byte-stable). `ROOT_ERROR` (`soul-input.ts:6`) is untouched; `src/crosslayer/manifest-input.ts:12` is a DIFFERENT message and out of scope (C-006). Exit codes unchanged (2). `check`/`resolve` share `makeSoulInput` — no CLI wiring change. Then the T007 file goes green (scoped).

### T009 — README troubleshooting note (PD-5, plan.md:109)

New `## Troubleshooting` section immediately before `## Contributing` (README L261 boundary), 3-5 lines: what the trusted-root error means; that `MUSTER_SOUL_ROOT` chooses the trusted directory for non-repo invocations; pointers to `SECURITY.md` (which already documents the variable at L64-67) and the site CLI reference. Satisfies FR-005's grep assertion (`MUSTER_SOUL_ROOT` hits in README — today it has zero) within NFR-001's one-note budget. Disjoint region: do not touch the Install section, the endpoint table, or the v2-highlights region (shared-file protocol).

### T010 — Gates

`pnpm typecheck`, `pnpm typecheck:tests`, `pnpm test` (full offline Vitest suite; NFR-003). Record the green evidence.

## Constraints

- The FILE_ERROR string is unpinned at baseline (verified); the reword must not require touching unrelated fixtures (C-006, no fixture churn).
- No changes to exit codes, `ROOT_ERROR`, RESTRICTION_ERROR, or any other message (C-006 byte-stability beyond FILE_ERROR).
- C-004 mitigation (carried): if #154's install-line flip has landed on `dev`, rebase — the install lines stay untouched regardless.

## Acceptance criteria

- `check`/`resolve` FILE_ERROR output names the actual root source; non-repo mode names `MUSTER_SOUL_ROOT`; repo mode names the repository root and never `MUSTER_SOUL_ROOT` (SC-004, FR-003).
- The new test fails against the old constant (red-first evidence recorded) and passes after the reword; full offline suite green (FR-004, NFR-003).
- README carries one `## Troubleshooting` note hitting `MUSTER_SOUL_ROOT` (FR-005); no fixture churn; no other message or exit-code changes.