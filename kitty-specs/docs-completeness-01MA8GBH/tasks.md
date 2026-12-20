---
mission: docs-completeness-01MA8GBH
---
# Tasks: docs completeness (M41, muster#209)

**Authoring deviation (TD-1)**: ground rules name Opus for the tasks author; this harness's agent pool runs spark/Qwen4-35B-A3B:high. Recorded per ground rules — same deviation class as the spec/plan phase records (`reviews/spec.squad.md`, `reviews/plan.squad.md`); see TDs.

Mission `docs-completeness-01MA8GBH` (issue #209, programme #204 wave 2): close the three docs gaps the issue names — README v2 surface (FR-001), endpoint-table rows (FR-002), trusted-root remedy (FR-003/004/005) — at curation depth (b) (BD-1, DM `01MA8HN500YB33J9X8XVAKJMQ1`). Branch contract (plan.md:3-6): single-branch topology (`--topology single_branch`, `topology_source: explicit`); planning base and merge target `dev`; one PR to `dev`; `branch_matches_target` true. **Branch-topology coupling (post-tasks R1, sev2)**: PR #203 (`feat!: release muster 2.0.0`, OPEN) has head `dev` — every commit this mission merges into `dev` rides #203's diff into main with the 2.0.0 release, and #204's wave-2 precondition ("post-release: may start after 2.0.0 publishes") is unmet at mission start. The operator's instruction to drive wave-2 now is a deliberate early start, recorded as such; consequence: the docs changes ship inside the release PR (issue-matrix.md rows #203/#204).

Squad records: `reviews/spec.squad.md` (no sev1; rulings folded into spec at `99ef34e`) and `reviews/plan.squad.md` (0 sev1/sev2; SC-005 no-change guard folded into plan at `612acdb`). Carried items honoured at this stage: (1) the C-004 rebase-if-#154-lands-first mitigation — collision check resolved at plan time: #154's mission (`scope-migration-01M8RGQD`) is merged with no active lane → no collision; the pending install-line flip (after the first verified release) keeps the mitigation live in all three WP prompts; (2) the below-bar notes for the implementer — PD-4's nine-field `NativeRepoContext` and the guide table at L144-151 — recorded verbatim in the WP03/WP02 prompts.

**Issue matrix**: `issue-matrix.md` (mission dir) — #209 is the source issue (verdict `in-mission`, owning WPs WP01-WP03); #204/#203 are programme/PR context rows; #154/#214/#181 are `deferred-with-followup` rows per the C-002/C-003/C-004 dispositions.

Three WPs (T001-T010), sliced 1:1 from the plan's Work-Package Outline (PD-6); prompts under [`tasks/`](tasks/). Single lane, sequential merge order WP01 → WP02 → WP03 (PD-6: WP03 is semantically independent per IC-02/IC-03 but lands last to keep the README hunks ordered). **Shared-file protocol** (plan.md:120): `README.md` is edited by all three WPs in disjoint sections — WP01 `## v2 highlights` (after the layers table, before `## Install`), WP02 the endpoint table (baseline L197-203 — WP01's insertion shifts later line numbers; anchor on the behavioral-mode endpoint table itself), WP03 `## Troubleshooting` (before `## Contributing`, baseline L261 boundary — anchor on the `## Contributing` heading) — sequential on one lane; no other WP may touch those regions. `package.json` and the README Install section are owned by no WP (read-only guards; the mission gate verifies `package.json` `files` and `site/src/content/docs/reference/cli.md` carry no diff — SC-005/NFR-002 disposition).

## Subtask Index (Reference)

| Subtask ID | Summary | Work Package | Priority | Parallel? |
|------------|---------|--------------|----------|-----------|
| T001 | Draft `## v2 highlights` per PD-1 (insert after layers table, before `## Install`) | WP01 | P1 | No |
| T002 | Grep oracle for all command groups + flag families; `npm pack --dry-run` lists README.md | WP01 | P1 | No |
| T003 | Read-only-guard verification (Install section, `package.json`, site reference carry no diff) | WP01 | P1 | No |
| T004 | Add the four endpoint rows per PD-2 (values from the guide table) | WP02 | P2 | No |
| T005 | Cross-check each new row against guide L144-151; existing rows byte-identical | WP02 | P2 | No |
| T006 | Confirm the read-neither set gains no env-variable rows; record scoped evidence | WP02 | P2 | No |
| T007 | Red: CLI-level test, both modes (PD-4); failing evidence vs the current constant | WP03 | P1 | No |
| T008 | Reword FILE_ERROR per PD-3 (root-source aware inside `makeSoulInput`); scoped green | WP03 | P1 | No |
| T009 | README `## Troubleshooting` section per PD-5 (before `## Contributing`) | WP03 | P1 | No |
| T010 | Gates: `pnpm typecheck`, `pnpm typecheck:tests`, `pnpm test` (full offline suite) + evidence | WP03 | P1 | No |

## Work Package WP01: README `## v2 highlights` section (Priority: P1)

**Goal**: FR-001 at depth (b) — one new `## v2 highlights` section naming every v2 command group once and each flag family once, with a single explicit pointer to the site CLI reference (PD-1; plan IC-01).
**Independent Test**: whole-word grep of README for `init`, `run`, `attest`, `claude-subagent`, `cursor-rules`, `memory-utilization`, `report merge`/`report diff` and each flag-family token (`--report`, `--cassette`, `--record`, `--replay`, `--rule-pack`, `--baseline`, `--waivers`, `--as-of`, `--prune-waivers`) resolves to in-package text or the pointer sentence; `npm pack --dry-run` still lists `README.md`.
**Prompt**: [tasks/WP01-readme-v2-highlights.md](tasks/WP01-readme-v2-highlights.md)
**Requirement Refs**: FR-001, SC-002, NFR-001, C-001, C-004
**Model**: sonnet (implement) / opus (review — reviewer-renata, charter-activated). **Profile**: implementer-ivan. **Dependencies**: — (root).

### Included Subtasks

T001 Draft `## v2 highlights` per PD-1 (after the layers table, before `## Install`, ~15-25 lines)
T002 Grep oracle for every command group and flag family; `npm pack --dry-run` lists README.md
T003 Read-only-guard verification: diff hunks confined to the new section; no Install/`package.json`/site-reference changes

### Implementation Notes

- Under resolved (b), the flag-family clause is decidable only as "names each family once with a single explicit pointer" (spec ruling 1, `d5105ea`); a pointer sentence satisfies it, and per-flag in-package hits are explicitly not required.
- `--write-baseline` is covered via the `--baseline`-family wording (spec Edge Cases).
- No per-flag duplication of the site CLI reference (NFR-001; C-001 — the reference stays canonical).

### Dependencies

- None (root; first slice).

### Risks & Mitigations

- #154 WP3 install-line flip landing first → edits are additive/disjoint; rebase on it if it lands first (C-004, carried mitigation; collision check resolved at plan time — no active lane).

## Work Package WP02: README endpoint table — four missing rows (Priority: P2)

**Goal**: FR-002 — exactly four new rows (`skills`, `sop`, `tools`, `memory-utilization`) in the existing behavioral-mode endpoint table (README L197-203 at baseline; WP01's insertion shifts the line numbers — anchor on the endpoint table), values taken from the endpoint-source map in `docs/guides/spec-kitty-conformance.md` (PD-2; plan IC-01).
**Independent Test**: diff the README table rows against the guide's reader table (L144-151): every command in the guide's reader set has a row; the read-neither set (`behave`/`memory`/`a2a`) gains no env-variable rows; existing rows stay byte-identical (US3).
**Prompt**: [tasks/WP02-endpoint-table-rows.md](tasks/WP02-endpoint-table-rows.md)
**Requirement Refs**: FR-002, SC-003, C-002
**Model**: sonnet (implement) / opus (review — reviewer-renata, charter-activated). **Profile**: implementer-ivan. **Dependencies**: WP01.

### Included Subtasks

T004 Add the four rows per PD-2 (values from the guide table)
T005 Cross-check each new row against guide L144-151; confirm existing rows byte-identical
T006 Confirm the read-neither set gains no env-variable rows; record scoped evidence

### Implementation Notes

- No endpoint behavior change (C-002; BD-2: unification deferred to #214, 3.0 horizon) — docs-only.
- Row values: `skills`/`sop` → `MUSTER_ENDPOINT` / `MUSTER_MODEL` / `gpt-4o-mini`; `tools` → `MUSTER_ENDPOINT` / `MUSTER_MODEL` / `gpt-4o`; `memory-utilization` → `MUSTER_ENDPOINT` / `MUSTER_MODEL` / `llama3.2`.

### Dependencies

- Depends on WP01 (same file, sequential lane; disjoint sections per the shared-file protocol).

### Risks & Mitigations

- Table drift from the guide → T005's diff check is the pin; guide table spans L144-151 (plan cites L145-150; squad below-bar note recorded here for the implementer).

## Work Package WP03: FILE_ERROR root-source remedy + CLI test + troubleshooting note (Priority: P1)

**Goal**: FR-003/004/005 — reword `FILE_ERROR` in `src/cli/soul-input.ts` so the line names the actual root source (captured repo root in repo mode, working directory otherwise) and mentions `MUSTER_SOUL_ROOT` only for non-repo invocations; cover it with a CLI-level test; add one README troubleshooting note naming `MUSTER_SOUL_ROOT` (PD-3/PD-4/PD-5; plan IC-02/IC-03).
**Independent Test**: `tests/unit/soul-input-error.test.ts` — non-repo: stderr names `MUSTER_SOUL_ROOT` and the code is 2, for both `check` and `resolve`; repo mode: the line names the repository root and does NOT contain `MUSTER_SOUL_ROOT`; full offline suite green (NFR-003).
**Prompt**: [tasks/WP03-soul-input-remedy.md](tasks/WP03-soul-input-remedy.md)
**Requirement Refs**: FR-003, FR-004, FR-005, SC-004, C-006, NFR-003
**Model**: sonnet (implement) / opus (review — reviewer-renata, charter-activated). **Profile**: implementer-ivan. **Dependencies**: WP01, WP02 (merge-order only; semantically independent per IC-02/IC-03).

### Included Subtasks

T007 Red: CLI-level test, both modes (PD-4); record failing evidence against the current constant
T008 Reword FILE_ERROR per PD-3 (root-source aware inside `makeSoulInput`); scoped green
T009 README `## Troubleshooting` section per PD-5 (before `## Contributing`)
T010 Gates: `pnpm typecheck`, `pnpm typecheck:tests`, `pnpm test` (full offline suite) + evidence

### Implementation Notes

- Exact strings are pinned by PD-3; no absolute paths are interpolated (privacy-safe, byte-stable). `ROOT_ERROR` (`soul-input.ts:6`) and `src/crosslayer/manifest-input.ts:12` stay untouched (C-006). Exit codes unchanged (2).
- `check`/`resolve` share `makeSoulInput` (`src/cli/index.ts:2956`, `:2985`) — both surface the new line with no CLI wiring change.
- The repo-mode test must inject a full nine-field `NativeRepoContext` (carried squad note): `root`, `layer`, `collect` plus `RepoInvocation`'s `baseUrl`, `model`, `operatorModel`, `apiKeyEnv`, `budget`, `asOf` (`src/cli/repo-dispatch.ts:16-27`).
- Test precedent: `tests/unit/soul-input-root.test.ts` (runCli seam with `out`/`err` sinks, `vi.stubEnv("MUSTER_SOUL_ROOT", …)`, exit-2 assertions).

### Dependencies

- Depends on WP01, WP02 — merge-order only (README hunks stay ordered, PD-6); the code/test surface is independent (IC-02/IC-03).

### Risks & Mitigations

- Repo-mode edge case (spec-squad R1 sev2, folded at `99ef34e`): in repo mode `MUSTER_SOUL_ROOT` is never consulted; the line must not name it there — T007's repo-mode case pins the absence.
- Fixture churn → the FILE_ERROR string is unpinned (baseline verified); the reword must not require touching unrelated fixtures (C-006).

## Dependency & Execution Summary

- **Sequence**: WP01 → WP02 → WP03, one lane (single_branch topology; PD-6). Lane count 1 (≤ the 26-lane cap).
- **Parallelization**: none — the shared `README.md` is edited sequentially on one lane in disjoint sections (shared-file protocol, plan.md:120).
- **MVP scope**: all three WPs constitute the mission (issue #209 acceptance bullets SC-001..SC-005).
- **Hand-back points (orchestrator only)**: C-004 collision check against #154's lane state before WP01 is claimed (resolved at plan time — merged, no active lane; mitigation carried); the mission PR is an orchestrator action; SC-001 issue #209 recording is already done (hand-back completed at specify — verification item, not a WP).

## Requirements Coverage Summary

| Requirement ID | Covered By Work Package(s) |
|----------------|----------------------------|
| FR-001 | WP01 |
| FR-002 | WP02 |
| FR-003 | WP03 |
| FR-004 | WP03 |
| FR-005 | WP03 |
| NFR-001 | WP01 |
| NFR-002 | — (no-change guard: `package.json` `files`; mission gate) |
| NFR-003 | WP03 |
| C-001 | WP01 |
| C-002 | WP02 |
| C-003 | — (no-change guard: install lines / other missions' surfaces; mission gate) |
| C-004 | WP01 (carried rebase mitigation) |
| C-005 | — (legal fields; none apply to this scope) |
| C-006 | WP03 |
| SC-001 | — (done at specify; verification item, not a WP) |
| SC-002 | WP01 |
| SC-003 | WP02 |
| SC-004 | WP03 |
| SC-005 | — (no-change guard, dispositioned at plan `612acdb`; mission gate) |

All declared FRs are mapped (the coverage gate). Guards and deliberate unmappeds are noted per row (privacy-probe precedent: no-change/branch-topology guards stay deliberately unmapped); SCs are informational, not coverage-gating.

## TDs (tasks-phase decisions)

- **TD-1 (authoring-model deviation)**: ground rules name Opus for the tasks author; this harness's task pool runs spark/Qwen4-35B-A3B:high. Recorded per ground rules — same class as the squad-phase deviation records. Per-WP frontmatter `model: sonnet` carries PD-6's routing intent (Sonnet implement / Opus review); the review seat is `reviewer-renata` (charter-activated, `activation.yaml:189`). Any dispatch-time pool substitution is recorded by the orchestrator at implement time.

No other decision candidates arose at tasks time: no new Decision Moments opened; the mission DMs (BD-1 OQ-3, BD-2 OQ-4) remain resolved; the three deferred specify-interview DMs (`problem_statement`, `success_criteria`, `scope_boundaries` — owner deferred) remain deferred.