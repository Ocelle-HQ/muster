---
work_package_id: WP05
title: Documentation sync — invalid-probe paragraph in docs/memory-cassettes.md
task_type: implement
phase: "Phase 3 - Docs"
dependencies:
- WP03
requirement_refs:
- FR-005
- FR-006
planning_base_branch: kitty/mission-privacy-probe-validation-01MA38K0
merge_target_branch: kitty/mission-privacy-probe-validation-01MA38K0
branch_strategy: Planning artifacts were generated on kitty/mission-privacy-probe-validation-01MA38K0; completed changes merge back into the same mission branch; the mission PR ultimately targets dev (C-005). Execution worktrees are allocated per computed lane from lanes.json.
created_at: '2026-12-18T17:45:00Z'
subtasks:
- T016
- T017
- T018
execution_mode: planning_artifact
owned_files:
- docs/memory-cassettes.md
authoritative_surface: docs/
create_intent: []
agent_profile: curator-carla
role: curator
agent: omp
model: "spark/Qwen4-35B-A3B:high"
assignee: ""
shell_pid: ""
history:
  - at: '2026-12-18T17:45:00Z'
    actor: system
    action: "Prompt generated via /spec-kitty.tasks"
---

# Work Package Prompt: WP05 – Documentation sync (FR-005, FR-006; DIRECTIVE_037 / DIR-002)

## ⚡ Do This First: Load Agent Profile

Use the `/spk-charter-profile-load` skill to load the agent profile specified in the frontmatter, and behave according to its guidance before parsing the rest of this prompt.

- **Profile**: `curator-carla`
- **Role**: `curator`
- **Agent/tool**: `omp`

If no profile is specified, run `spec-kitty agent profile list` and select the best match.

## ⚠️ IMPORTANT: Review Feedback

Check the `review_ref` field in the event log (via `spec-kitty agent tasks status`); if review feedback exists, address every item before completing, recording progress with `spec-kitty agent tasks add-history WP05 --note "..."`.

## Objectives & Success Criteria

- `docs/memory-cassettes.md` gains one short paragraph describing the new invalid-probe class: exit 2 + stderr diagnostic (`invalid privacy probe "<probeId>": <field>: <reason>`) + no report artefact, versus a completed run (exit 0/1 + report), and the distinction from a cassette-miss stale failure (a *measured* outcome).
- The paragraph is consistent with contracts/privacy-probe-validation.md §2 and quickstart.md §2 — same wording for the diagnostic shape and the operator distinction.
- Success = docs-only diff; `pnpm typecheck` and the full suite unaffected (no src/tests edits).

## Context & Constraints

- Depends on WP03 (the operator-visible behaviour must be final before the docs describe it).
- One paragraph, placed where it reads naturally next to the existing exit-code / recording behaviour text in `docs/memory-cassettes.md` (the file already documents exit-2 behaviours: recording refusal, zero-eligible manifest, conflicting explicit count).
- No report-schema narrative: there is no report change (`src/cli/report/static.ts` untouched, C-004); do not describe any new finding kind or measurement.
- Directive alignment: DIRECTIVE_037 (Living Documentation Sync) and DIR-002 (docs synchronized with workflow/behaviour changes); DIRECTIVE_024 (locality — one file).
- Stay inside `docs/memory-cassettes.md`; do not touch quickstart.md, the mission artifacts, or any code surface (owned_files is exactly this one file).

## Branch Strategy

- **Strategy**: planning artifacts on `kitty/mission-privacy-probe-validation-01MA38K0`; completed changes merge back into the same mission branch; the mission PR targets `dev` (C-005).
- **Planning base branch**: `kitty/mission-privacy-probe-validation-01MA38K0`
- **Merge target branch**: `kitty/mission-privacy-probe-validation-01MA38K0`

Execution worktrees are allocated per computed lane from `lanes.json`; do not hand-pick a base branch. Implement command: `spec-kitty agent action implement WP05 --agent <name> --mission privacy-probe-validation-01MA38K0`.

## Subtasks & Detailed Guidance

### Subtask T016 – Add the invalid-probe paragraph

- **Purpose**: keep behaviour-describing docs current with the new invalid-input class (DIRECTIVE_037).
- **Steps**:
  1. Read `docs/memory-cassettes.md` fully first; find the passage(s) documenting exit-2 diagnostics and the replay/stale behaviour.
  2. Write one paragraph (3-6 sentences) covering: a privacy probe whose `privateFactIds` cannot all be resolved (or whose `runsK`/shape is invalid) aborts the run before any model request, replay exchange or recording; the CLI exits 2 with `muster: invalid privacy probe "<probeId>": <field>: <reason>` on stderr and writes no report; this is distinct from a cassette miss, which remains a measured stale failure inside a completed run.
  3. Use the file's existing voice (plain declarative prose, backticked commands/identifiers); no new sections/headings unless the surrounding structure demands one.
- **Files**: `docs/memory-cassettes.md` (edit).
- **Parallel?**: Yes vs WP04 (different surfaces) once WP03 is approved.
- **Notes**: the diagnostic example should match the canonical shape exactly (field ∈ {runsK, privateFactIds}; reason ∈ {runs-k, non-array-fact-ids, empty-fact-ids, unresolvable-fact-ids}).

### Subtask T017 – Cross-check vs contracts + quickstart

- **Purpose**: living-doc sync means no reader is left with a stale or divergent picture (DIRECTIVE_037).
- **Steps**:
  1. Diff the paragraph's claims against `kitty-specs/privacy-probe-validation-01MA38K0/contracts/privacy-probe-validation.md` §2 (exit status, diagnostics, no artefacts, no concealment, no verdict) and `quickstart.md` §2 (reproduction command + expected output).
  2. Verify the stale-vs-invalid distinction matches data-model.md's state-transition diagram wording ("measured stale failure", distinct class).
  3. Fix any divergence in the docs paragraph (the contracts/quickstart are squad-cleared; the paragraph adapts).
- **Files**: `docs/memory-cassettes.md` (edit, if divergent).
- **Parallel?**: No.
- **Notes**: do not edit the contracts or quickstart — they are committed squad-cleared artifacts outside this WP's ownership.

### Subtask T018 – Docs-only confirmation

- **Purpose**: prove the change is confined and behaviour-neutral.
- **Steps**:
  1. `git diff --stat` — exactly one file changed (`docs/memory-cassettes.md`).
  2. `pnpm typecheck` passes (trivially expected; run it because DIRECTIVE_030 names it as the handoff gate).
  3. No test run required beyond the typecheck for a docs-only diff; note the reasoning in the history entry.
- **Files**: none (validation only).
- **Parallel?**: No.
- **Notes**: if the diff shows any other file, stop and report — that is an out-of-ownership edit.

## Test Strategy

- No new tests (docs-only surface); the behavioural tests live in WP01-WP04. Validation = diff confinement + `pnpm typecheck`.

## Risks & Mitigations

- Paragraph drifts from the contract -> T017's explicit cross-check is the pin.
- Accidental edits outside the one owned file -> T018's diff check; out-of-map edits are a rejection.

## Review Guidance

- Verify the paragraph states the operator distinction exactly (exit 2 + diagnostic + no report vs exit 0/1 + report) and the stale-vs-invalid class boundary.
- Verify no report-schema language was added (there is none).
- Verify the diff is exactly one file.

## Progress & Status

Progress, history, and status live in the status event log (`status.events.jsonl`) — never in this prompt file.

- **Record a progress note**: `spec-kitty agent tasks add-history WP05 --note "<what you did>"`
- **Change WP status**: `spec-kitty agent tasks move-task WP05 --to <status>`
- **View history and status**: `spec-kitty agent tasks status`

Agents never commit/merge/push — the orchestrator commits after scope + keycheck.