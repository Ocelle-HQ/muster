---
work_package_id: WP01
title: README v2 highlights section — command groups + flag families + site-reference pointer (FR-001)
dependencies: []
requirement_refs:
- FR-001
- SC-002
- NFR-001
- C-001
- C-004
planning_base_branch: dev
merge_target_branch: dev
branch_strategy: "Single-branch topology (`--topology single_branch`, meta.json `topology_source: explicit`): planning base and merge target are both `dev`; this WP's changes land on `dev` on the mission's single branch and the mission reaches its merge target by one pull request (plan.md branch contract). Shared-file protocol: `README.md` is edited sequentially by WP01/WP02/WP03 in disjoint sections; WP01 owns only the new `## v2 highlights` region."
subtasks:
- T001
- T002
- T003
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

# WP01 — README `## v2 highlights` section (FR-001, SC-002)

## ⚡ Do This First: Load Agent Profile

Use the `/spk-charter-profile-load` skill to load the agent profile specified in the frontmatter (`implementer-ivan`) and behave according to its guidance before parsing the rest of this prompt.

## Context

Mission `docs-completeness-01MA8GBH` (muster#209): the README documents only the v1 command set; the v2 surface is discoverable only in the site CLI reference. This WP adds one curated section at the OQ-3-resolved depth (b) (BD-1): name every v2 command group once, name each flag family once, and point at the canonical site CLI reference for detail. You are the first slice of a sequential single lane (WP01 → WP02 → WP03); `README.md` is a shared file — your region is the new `## v2 highlights` section only, and no other WP may touch it.

## Steps

### T001 — Draft the section (PD-1, plan.md:102)

Insert a new `## v2 highlights` section after the layers table (the `## The layers` section ends at README L49; `## Install` starts at L51 — insert at that boundary), ~15-25 lines:

1. One sentence per command group: `init`, `run`, `attest`, `claude-subagent`, `cursor-rules`, `memory-utilization`, `report merge`/`report diff`.
2. One sentence naming each flag family once: `--report*`, cassette `--cassette`/`--record`/`--replay`, `--rule-pack`, `--baseline`/`--waivers`, `--as-of`, `--prune-waivers`. (`--write-baseline` is covered via the `--baseline`-family wording — spec Edge Cases.)
3. A single explicit pointer sentence to the site CLI reference (`site/src/content/docs/reference/cli.md`, already linked from README's Documentation section at L220) for full detail.

Under resolved (b), the flag-family clause is decidable only as "names each family once with a single explicit pointer" (spec ruling 1, folded at `d5105ea`); the pointer sentence satisfies it and per-flag in-package hits are explicitly NOT required — do not duplicate flags from the site reference (NFR-001, C-001).

### T002 — Grep oracle + tarball check

- Whole-word grep `README.md` for `init`, `run`, `attest`, `claude-subagent`, `cursor-rules`, `memory-utilization`, `report merge`, `report diff` and each flag token (`--report`, `--cassette`, `--record`, `--replay`, `--rule-pack`, `--baseline`, `--waivers`, `--as-of`, `--prune-waivers`): every hit resolves to in-package text or the pointer sentence (SC-002).
- `npm pack --dry-run` still lists `README.md` (NFR-002 — `package.json` `files` untouched).

### T003 — Read-only-guard verification

- `git diff README.md`: hunks confined to the new section; the Install section carries no diff hunk (C-004 — the install lines are #154 WP3's).
- `git status`/`git diff`: no changes to `package.json` or `site/src/content/docs/reference/cli.md` (C-001, NFR-002; SC-005 no-change guard — mission gate verifies both carry no diff).

## Constraints

- Docs-only: no `src/`, `tests/`, `package.json`, or site-reference edits.
- C-004 mitigation (carried from the plan-squad record): if #154's install-line flip has landed on `dev` since your branch point, rebase on it — and still do not touch the install lines.

## Acceptance criteria

- The new section exists at the PD-1 placement, ~15-25 lines, with all seven command groups and all six flag families named once and exactly one pointer sentence to the site CLI reference.
- T002 grep oracle passes at depth (b); `npm pack --dry-run` lists `README.md`.
- T003 guards hold: no Install-section, `package.json`, or site-reference diff hunks.