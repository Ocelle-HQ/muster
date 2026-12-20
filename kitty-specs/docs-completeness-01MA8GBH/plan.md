# Implementation Plan: docs completeness

**Branch**: `dev` (single-branch topology, `--topology single_branch`; planning and implementation both land on `dev` via **one PR**) | **Date**: 2026-12-20 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `kitty-specs/docs-completeness-01MA8GBH/spec.md` (Ocelle-HQ/muster#209)

**Branch contract**: current branch at plan start `dev`; planning/base branch `dev`; spec-kitty merge target `dev`; `branch_matches_target` is true.

## Summary

Close the three docs gaps issue #209 names, at the curation depth OQ-3 resolved to (b) (BD-1):

1. **README v2 surface** (FR-001): one new `## v2 highlights` section naming every v2 command group (`init`, `run`, `attest`, `claude-subagent`, `cursor-rules`, `memory-utilization`, `report merge`/`report diff`) once and each flag family once, with a single explicit pointer to the site CLI reference (`site/src/content/docs/reference/cli.md`, already linked from README's Documentation section) for detail. No per-flag duplication (NFR-001, C-001).
2. **Endpoint table** (FR-002): exactly four new rows (`skills`, `sop`, `tools`, `memory-utilization`) in the existing behavioral-mode table, values taken from the endpoint-source map in `docs/guides/spec-kitty-conformance.md` (the "read neither" set `behave`/`memory`/`a2a` gains no rows; existing rows stay). Docs-only; no endpoint behavior change (OQ-4 = (a), BD-2, C-002).
3. **Trusted-root remedy** (FR-003/004/005): reword `FILE_ERROR` in `src/cli/soul-input.ts` so the line names the actual root source (captured repo root in repo mode, working directory otherwise) and mentions `MUSTER_SOUL_ROOT` only for non-repo invocations; cover it with a CLI-level test; add one README troubleshooting note naming `MUSTER_SOUL_ROOT`. `ROOT_ERROR`, the crosslayer manifest-directory string, exit codes and all other messages stay byte-stable (C-006).

Scope guards carried as constraints: no site CLI reference rewrite (C-001), no install-line edits (#154 WP3 owns those, C-003/C-004), `package.json` `files` untouched for `README.md` (NFR-002). SC-001 (OQ-3 recorded in issue #209) is already done — the hand-back completed during specify; it is a verification item, not a WP.

## Technical Context

**Language/Version**: TypeScript 6 (`^6.0.3`) on Node `>=22.12.0` (unchanged); README/guide edits are Markdown.
**Primary Dependencies**: none added. The change touches `src/cli/soul-input.ts` (message construction only) and `README.md`; tests use existing Vitest 5 (`^5.1.2`) and the in-process `runCli` seam.
**Storage**: N/A.
**Testing**: Vitest offline suite. New CLI-level test drives `runCli(["check", …])` / `runCli(["resolve", …])` with injected `out`/`err` sinks and asserts the stderr line and exit code 2 in both modes (PD-4). Full suite must stay green (NFR-003).
**Target Platform**: Linux (Fedora) dev + GitHub Actions ubuntu-latest; fully offline.
**Project Type**: single package; docs + one CLI error message.
**Performance Goals**: N/A (message text only).
**Constraints**: byte-stable exit codes (2 unchanged); `ROOT_ERROR` and `src/crosslayer/manifest-input.ts:12` untouched (C-006); no diff hunks in the README Install section or `package.json` (C-003, NFR-002); README additions limited to one highlights section, ≤4 endpoint rows, one troubleshooting note (NFR-001); no site reference rewrite (C-001).
**Scale/Scope**: 1 source file (`src/cli/soul-input.ts`), 1 new test file, `README.md` (+~30 lines), mission artifacts only.

## Charter Check

Charter present at `.kittify/charter/charter.md` (v1 charter; engineering gates carry forward).

| Charter gate | Status |
|---|---|
| `tsc` strict passes before merge | PASS — WP03 carries a type-check AC; WP01/WP02 are Markdown-only |
| Full Vitest suite green incl. CTS + fixture suites | PASS — NFR-003; the new test is offline and deterministic; the FILE_ERROR string is unpinned (verified: no test or fixture asserts it; only `src/crosslayer/manifest-input.ts:12` carries a different message, pinned by `tests/crosslayer/unit/manifest-input.test.ts:149` and out of scope) |
| No implementation before spec/plan/tasks locked | PASS — this plan precedes any code change |
| ≥ 80 % new-code coverage | PASS — the reworded message branches are covered by the new CLI test (both modes) |
| Every check cites a normative source | PASS — endpoint rows cite the conformance guide table; the error remedy cites `makeSoulInput` resolution order (`src/cli/soul-input.ts:15`) and issue #209 WP3 |
| Minimal dependencies | PASS — zero new deps |
| Keep documentation synchronized (Directive 2) | PASS — this mission *is* that synchronization for the README front door |
| Scope guard (Directive 1) | PASS — docs + one error message; no new layer, no framework claims |

Note: the charter intent text ("there is no v2 major") is stale against the release programme #204 / PR #203 (2.0.0), the same staleness recorded for the changelog-accuracy mission. This mission documents the v2 surface as shipped; refreshing the charter is not in scope.

No violations. Complexity Tracking not required.

## Project Structure

### Documentation (this mission)

```
kitty-specs/docs-completeness-01MA8GBH/
├── spec.md              # committed
├── plan.md              # this file
├── reviews/             # squad records (spec.squad.md committed; plan.squad.md next phase)
├── decisions/           # Decision Moments (OQ-3, OQ-4 resolved)
└── tasks.md             # produced by /spec-kitty.tasks — NOT created here
```

No `research.md` / `data-model.md` / `quickstart.md` / `contracts/`: no unknowns remain (OQ-3/OQ-4 resolved and bound as BD-1/BD-2), no data model, no interfaces. `meta.json` records `contracts: "none"` with rationale so strict `accept` waives the directory.

### Source Code (repository root)

```
README.md                        # WP01 v2-highlights section; WP02 endpoint rows; WP03 troubleshooting note
src/cli/soul-input.ts            # WP03 FILE_ERROR reword (root-source aware); ROOT_ERROR untouched
tests/unit/soul-input-error.test.ts   # WP03 new CLI-level test (both modes, exit code 2)
```

**Structure Decision**: no new modules. `FILE_ERROR` stays in `src/cli/soul-input.ts`; because the remedy differs by mode, the constant becomes a small function of the resolved root source inside `makeSoulInput` (which already knows `capturedRoot ?? MUSTER_SOUL_ROOT ?? cwd`, `soul-input.ts:15`). `check` and `resolve` share `makeSoulInput` (`src/cli/index.ts:2956`, `:2985`), so both surface the new line with no CLI wiring change. README edits are additive in three disjoint sections (highlights before `## Install`, endpoint table at L197-203, troubleshooting before `## Contributing`) — none in the Install section (C-004).

## Implementation Concern Map

### IC-01 — README curation at depth (b)

- **Purpose**: make the v2 surface and endpoint map discoverable from the package front door without duplicating the canonical site CLI reference.
- **Relevant requirements**: FR-001, FR-002, FR-005 (note), SC-002, SC-003, NFR-001, NFR-002, C-001, C-003, C-004.
- **Affected surfaces**: `README.md` only.
- **Sequencing/depends-on**: none; WP01 → WP02 sequential on one lane (same file, disjoint sections). Collision check against #154's lane state before the first README WP is claimed (orchestrator step, C-004).
- **Risks**: #154 WP3 install-line flip landing first — edits are additive/disjoint; rebase if so. Flag-family clause is decidable only as "names each family once with a single explicit pointer" (spec ruling 1); a pointer sentence satisfies it.

### IC-02 — Root-source-aware FILE_ERROR

- **Purpose**: the trusted-root error names where the root actually came from and, only in non-repo mode, how to choose another.
- **Relevant requirements**: FR-003, SC-004, C-006.
- **Affected surfaces**: `src/cli/soul-input.ts` (`FILE_ERROR` construction inside `makeSoulInput`; `ROOT_ERROR` and `src/crosslayer/manifest-input.ts` untouched).
- **Sequencing/depends-on**: none; independent of IC-01.
- **Risks**: repo-mode edge case (squad R1 sev2) — in repo mode `MUSTER_SOUL_ROOT` is never consulted; the line must not name it there. Exit code stays 2; all other messages byte-stable.

### IC-03 — Red-first test coverage of the new wording

- **Purpose**: prove the remedy stays named, per the issue acceptance ("covered by a test and the suite passes").
- **Relevant requirements**: FR-004, NFR-003.
- **Affected surfaces**: `tests/unit/soul-input-error.test.ts` (new).
- **Sequencing/depends-on**: follows IC-02 within WP03; test written first and shown failing for the right reason (old message lacks the remedy clause), then made green by the reword.
- **Risks**: none beyond the mode semantics in IC-02; the test must run `check`/`resolve` outside repo mode for the `MUSTER_SOUL_ROOT` assertion (PD-4).

## Planning decisions

- **PD-1 (v2-highlights placement and content)**: new `## v2 highlights` section inserted after the layers table (before `## Install`, README L49/L51 boundary), ~15-25 lines: one sentence per command group (`init`, `run`, `attest`, `claude-subagent`, `cursor-rules`, `memory-utilization`, `report merge`/`report diff`), one sentence naming each flag family once (`--report*`, cassette `--cassette`/`--record`/`--replay`, `--rule-pack`, `--baseline`/`--waivers`, `--as-of`, `--prune-waivers`), and a single explicit pointer sentence to the site CLI reference for full detail. The Install section is not touched (C-004). Per-flag in-package hits are explicitly not required (spec ruling 1, OQ-3 (b)).
- **PD-2 (endpoint rows)**: add exactly four rows to the table at README L197-203, values from `docs/guides/spec-kitty-conformance.md` L145-150: `skills` (`MUSTER_ENDPOINT` / `MUSTER_MODEL` / `gpt-4o-mini`), `sop` (same vars / `gpt-4o-mini`), `tools` (same vars / `gpt-4o`), `memory-utilization` (same vars / `llama3.2`). Existing rows (`behave`, `memory`, `heartbeat`, `crosslayer`, `a2a`) stay byte-identical; the "read neither" set gains no env-variable rows (US3 independent test). No code change (C-002).
- **PD-3 (FR-003 wording)**: `FILE_ERROR` becomes a function of the resolved root source inside `makeSoulInput`. Exact strings (wording is the plan decision the spec defers):
  - non-repo (no `capturedRoot`): `Soul input is not a verified file inside the trusted Soul root (the working directory by default; set MUSTER_SOUL_ROOT to choose another).`
  - repo mode (`capturedRoot` set): `Soul input is not a verified file inside the trusted Soul root (the repository root).`
  The base sentence stays identical in both; `ROOT_ERROR` is untouched; no absolute paths are interpolated (keeps the line privacy-safe and byte-stable); `src/crosslayer/manifest-input.ts:12` is a different message and out of scope (C-006). Exit codes unchanged (2).
- **PD-4 (FR-004 test seam)**: CLI-level tests via the in-process `runCli` seam (matches the spec's independent test: stderr line + exit code 2), in a new `tests/unit/soul-input-error.test.ts`: (1) non-repo — `vi.stubEnv("MUSTER_SOUL_ROOT", tmpRoot)` (the only mode where it is consulted; `io.repo` unset), run `check` with an escaping input, assert stderr contains `MUSTER_SOUL_ROOT` and the code is 2; same for `resolve`; (2) repo mode — inject a minimal `NativeRepoContext` with `root` set to a temp dir, assert the line names the repository root and does NOT contain `MUSTER_SOUL_ROOT`. Red-first: the test fails against the current constant (no remedy clause). No fixture churn (C-006).
- **PD-5 (troubleshooting note)**: new `## Troubleshooting` section immediately before `## Contributing` (README L261 boundary), 3-5 lines: what the trusted-root error means, that `MUSTER_SOUL_ROOT` chooses the trusted directory for non-repo invocations, pointer to `SECURITY.md` and the site CLI reference. Satisfies FR-005's grep assertion (`MUSTER_SOUL_ROOT` hits in README) and stays within NFR-001's one-note budget.
- **PD-6 (WP slicing and model routing)**: keep the issue's three WPs (WP01 highlights, WP02 endpoint rows, WP03 error + test + note), single lane, sequential merge order WP01 → WP02 → WP03 (WP03 is independent but last keeps README hunks ordered). Implementer model: Sonnet (well-specified docs/mechanical WPs; WP03's semantics are fully pinned by PD-3/PD-4). Reviewer model: Opus for every WP (ground rules). Record `model:` per WP in tasks.md frontmatter.

## Work-Package Outline (preview for /spec-kitty.tasks — not tasks.md)

| WP | Title | FRs / SCs | Model |
|---|---|---|---|
| WP01 | README `## v2 highlights` section (command groups + flag families + site-reference pointer) | FR-001, SC-002, NFR-001, C-001, C-004 | Sonnet implement / Opus review |
| WP02 | README endpoint table: four missing rows | FR-002, SC-003, C-002 | Sonnet implement / Opus review |
| WP03 | FILE_ERROR root-source remedy + CLI test + README troubleshooting note | FR-003, FR-004, FR-005, SC-004, C-006, NFR-003 | Sonnet implement / Opus review |

Shared-file protocol: `README.md` is edited by WP01 (highlights section), WP02 (endpoint table), WP03 (troubleshooting note) — disjoint sections, sequential on one lane; no other WP may touch those regions. `package.json` and the Install section are owned by no WP (read-only guards). SC-005 (README still ships in the tarball; site CLI reference remains canonical) is a no-change guard dispositioned by those read-only guards: the mission gate verifies `package.json` `files` and `site/src/content/docs/reference/cli.md` carry no diff (squad post-plan R1 finding, 2026-12-20).

Hand-back points (orchestrator only): SC-001 issue #209 recording is already done (hand-back completed at specify); C-004 collision check against #154's lane state before WP01 is claimed; the mission PR is an orchestrator action.

Outward follow-ups (post-merge, documented not WPs): charter intent-text refresh ("no v2 major" is stale vs 2.0.0) — operator-owned.
