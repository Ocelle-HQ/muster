---
work_package_id: WP02
title: README endpoint table — four missing rows (FR-002)
dependencies:
- WP01
requirement_refs:
- FR-002
- SC-003
- C-002
planning_base_branch: dev
merge_target_branch: dev
branch_strategy: "Single-branch topology (`--topology single_branch`, meta.json `topology_source: explicit`): planning base and merge target are both `dev`; this WP's changes land on `dev` on the mission's single branch and the mission reaches its merge target by one pull request (plan.md branch contract). Shared-file protocol: `README.md` is edited sequentially by WP01/WP02/WP03 in disjoint sections; WP02 owns only the endpoint-table region (README L197-203)."
subtasks:
- T004
- T005
- T006
agent: omp
history:
- at: '2026-12-20T12:47:16Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: implementer-ivan
authoritative_surface: README.md
create_intent: []
execution_mode: planning_artifact
model: sonnet
owned_files:
- README.md
role: implementer
---

# WP02 — README endpoint table: four missing rows (FR-002, SC-003)

## ⚡ Do This First: Load Agent Profile

Use the `/spk-charter-profile-load` skill to load the agent profile specified in the frontmatter (`implementer-ivan`) and behave according to its guidance before parsing the rest of this prompt.

## Context

Mission `docs-completeness-01MA8GBH` (muster#209): the README behavioral-mode endpoint table (L197-203) lists only `behave`, `memory`, `heartbeat`, `crosslayer`, `a2a`. Four commands that read `MUSTER_ENDPOINT`/`MUSTER_MODEL` from the environment have no rows. This WP adds exactly those four rows, values taken from the endpoint-source map in `docs/guides/spec-kitty-conformance.md` (PD-2). Docs-only: no endpoint behavior change (C-002; BD-2 defers unification to #214, 3.0 horizon). Second slice of the sequential single lane — depends on WP01 (same file, disjoint region).

## Steps

### T004 — Add the four rows (PD-2, plan.md:103)

Append to the existing table (keep the column shape `| Layer | Endpoint variable(s) | Model variable | Default model |`), values from the guide's reader table at `docs/guides/spec-kitty-conformance.md` L144-151 (the plan cites L145-150; the squad's below-bar note points at L144-151 — read the whole span):

| Row | Endpoint variable(s) | Model variable | Default model |
|---|---|---|---|
| `skills` | `MUSTER_ENDPOINT` | `MUSTER_MODEL` | `gpt-4o-mini` |
| `sop` | `MUSTER_ENDPOINT` | `MUSTER_MODEL` | `gpt-4o-mini` |
| `tools` | `MUSTER_ENDPOINT` | `MUSTER_MODEL` | `gpt-4o` |
| `memory-utilization` | `MUSTER_ENDPOINT` | `MUSTER_MODEL` | `llama3.2` |

### T005 — Cross-check against the guide

- Diff each new row against the guide table (L144-151): readers, variables and defaults match.
- Confirm the existing rows (`behave`, `memory`, `heartbeat`, `crosslayer`, `a2a`) are byte-identical (`git diff README.md` shows only the four added lines).

### T006 — Read-neither set + scoped evidence

- Confirm the guide's read-neither set (`behave`, `memory`, `a2a`) gains no env-variable rows (US3 independent test, spec ruling 2 folded at `403105c`).
- Record the scoped evidence (diff output + guide citation) in the WP history via `spec-kitty agent tasks add-history`.

## Constraints

- Exactly four rows — no more, no fewer (NFR-001: ≤4 endpoint rows; the plan's PD-2 pins the set).
- No code change of any kind (C-002); no edits outside the endpoint-table region of `README.md`.
- C-004 mitigation (carried): if #154's install-line flip has landed on `dev`, rebase — the install lines stay untouched regardless.

## Acceptance criteria

- `skills`, `sop`, `tools`, `memory-utilization` each have a row whose variables and defaults match the guide (SC-003).
- Existing rows byte-identical; read-neither set gains no rows.
- `git diff README.md` confined to the table region.