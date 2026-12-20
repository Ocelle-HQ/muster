---
work_package_id: WP02
title: examples/README.md rewrite — 20 rows, live/static column, truth corrections (FR-001, FR-002, FR-003)
dependencies:
- WP01
requirement_refs:
- FR-001
- FR-002
- FR-003
- FR-005
planning_base_branch: dev
merge_target_branch: dev
branch_strategy: Planning artifacts for this mission were generated on dev (single_branch topology; meta.json target_branch dev). During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into dev unless the human explicitly redirects the landing branch; the mission PR squash-merges into dev with folded linear history (PD-1), so dev never carries a red test between WP merges.
subtasks:
- T004
- T005
- T006
- T007
history: []
agent_profile: generic-agent
role: implementer
agent: omp
model: sonnet
execution_mode: code_change
owned_files:
- examples/README.md
authoritative_surface: examples/
create_intent: []
tags: []
tracker_refs: []
---

# WP02 — examples/README.md rewrite (FR-001, FR-002, FR-003)

## ⚡ Do This First: Load Agent Profile

Use the `/spk-charter-profile-load` skill to load the agent profile specified in the frontmatter (or any user-defined profile), and behave according to its guidance before parsing the rest of this prompt.

- **Profile**: `generic-agent`
- **Role**: `implementer`
- **Agent/tool**: `omp`

If no profile is specified, run `spec-kitty agent profile list` and select the best match for this work package's `task_type` and `authoritative_surface`.

**Reviewer** (independent; re-runs every proof itself): `reviewer-renata` / Opus.

## Objective

IC-02 (plan.md): the rewrite that turns the WP01 pin green — `examples/README.md` tells the truth (FR-001..FR-003; PD-4, PD-5). All 20 example directories get a command-table row with an E3-verified command; a live/static column classifies exactly the E6 set; a `fixtures/cassettes/` pointer appears; the a2a row names the two behavioral yamls; the memory-utilization exit-code claim is corrected additively; the Endpoint setup section and file-layout block stop contradicting the corrected table. Minimal diff (NFR-003): only the stale surfaces change.

Start from the WP01 base (the pin test is red by design; your job is to make it green). Run the pin first to see the five failures, then fix the README.

## Context & Constraints (read first)

- Plan PD-4 (table shape), PD-5 (additive exit-code fix), PD-6 (constraints verbatim); spec FR-001..FR-003, E3–E8, NFR-002/NFR-003, C-001..C-004, BD-004; contract of record for "green": `contracts/examples-readme-pin.md` (WP01's five assertions).
- Current file: `examples/README.md` (57 lines) — read it fully first. Stale surfaces (E8): command table at :9-21 (11 rows / 10 dirs), blanket graceful-skip claim at :5, a2a row at :17, Endpoint setup section at :23-41, file-layout block at :45-57 (10 dirs).
- Command convention: repo-root `node dist/cli/index.js …` (README:3; PD-4). Keep the existing Layer/Command/Description/Mode columns; ADD the live/static column (spec Key Entities) — do NOT fold live/static into Mode (PD-4 rejected alternative).
- **E3-verified commands for the 10 missing rows** (verified at base `6e97eac`; re-verify any line-range citation against your lane HEAD before reuse — N-1 lesson):
  - memory-utilization: `memory-utilization run examples/memory-utilization/manifest.json` (`docs/guides/spec-kitty-conformance.md:112`; `src/cli/index.ts:3084-3090`)
  - skprofile: `skprofile run examples/skprofile/manifest.yaml` (guide:106)
  - skills-compare: `skills compare examples/skills-compare/support-routing.yaml` (`docs/rubric/skills-compare.md:5`; `src/cli/index.ts:3256`)
  - skills-diff: `skills diff saved/baseline-tuning.json saved/revision-tuning.json --splits tuning-splits.json`, run from inside `examples/skills-diff/` (`docs/rubric/skills-compare.md:29`; `src/cli/index.ts:3274`)
  - repo-run: `muster init` + `muster run` over the sample repo tree via the copy-to-tempdir flow (`docs/guides/repository-run.md:17-18`; `tests/repo/quickstart.test.ts:9`)
  - rule-pack: `check … --adapter markdown --rule-pack …` flow (`docs/guides/declarative-rule-packs.md:23`)
  - resolve-field-provenance: `resolve examples/resolve-field-provenance/Soul.md --explain voice.verbosity` (`src/cli/index.ts:2968`; `tests/unit/resolve-explain-acceptance.test.ts:9,16`) — carries the required `--explain voice.verbosity` argument (spec-squad fold)
  - baseline-and-waivers: `check … --adapter heartbeat --baseline/--write-baseline` flow (`docs/guides/baseline-and-waivers.md:40-50`)
  - claude-subagent: `claude-subagent check examples/claude-subagent/agents` (`src/cli/index.ts:3431-3437`; `tests/repo/dispatch.test.ts:59`)
  - cursor-rules: `cursor-rules check examples/cursor-rules/rules` (`src/cli/index.ts:3458-3464`; `tests/repo/dispatch.test.ts:60`)
- **Flow-based rows** (skills-diff, rule-pack, baseline-and-waivers, repo-run): their commands carry no `examples/<dir>/` token, so each row must name its directory in a non-command cell (description/flow note) — contract assertion 1 checks the token anywhere in the row. No exemption list (PD-4). repo-run's row documents the copy-to-tempdir flow rather than a single CLI invocation (PD-4).
- **E6 classification set (exact)**: live-capable — behave, skills, memory-utilization, a2a, skills-compare (5); static-only — the remaining 15 (soul, cts, memory, heartbeat, crosslayer, sop, tools, skills-diff, repo-run, rule-pack, resolve-field-provenance, baseline-and-waivers, claude-subagent, cursor-rules, skprofile).
- **E4 (a2a)**: `examples/a2a/` ships `behavioral-explicit.yaml` + `behavioral-persona.yaml`; repo-mode dispatch runs the a2a behavioral yaml (`tests/repo/dispatch.test.ts:52`); the guide separates static card lint from live probes needing `MUSTER_A2A_ENDPOINT` (guide:71). The corrected row is classified live-capable (E6) and is no longer "static-only" (contract assertion 2).
- **E5 (memory-utilization)**: without a reachable endpoint the suite does NOT skip — every run errors connection-class → the all-refuse guard fires with "no reachable endpoint: every run of every probe errored with a connection-class failure — the model was never reached" (`src/adapters/memory-utilization/controls.ts:96`; M42 WP4/#210, PR #223 merged); exit 1 with verdict unchanged (`tests/memory-utilization/endpoint-attribution.test.ts:1-17`); guide:109 records baseline-invalid + exit 1.
- **PD-5 (additive fix)**: the README's existing divergence sentence (README:5; guide §3 table :153-164 — behave/a2a exit 2 vs skills/sop exit 1) STAYS; correct or remove only the blanket "skip gracefully … exit 0" claim for memory-utilization; cross-reference guide §3 instead of duplicating exit-code wording (NFR-002; issue WP1 "additive, not a rewrite").
- **C-003/BD-004**: the memory-utilization row reflects the post-M47 state (conjunctive expectation, fact-text reduction; PR #229 merged) — no re-litigation of M47 decisions.
- Out of scope (C-001/C-002): root `README.md` (M41/#209), install lines (#154 WP3 — `examples/README.md` carries none), example manifests, cassettes, cassette format, any `scripts/*.mjs` checker, and the pin test file (WP01's — do NOT edit it; if a pin assertion looks wrong, stop and report).
- **FR-005 coverage marker (TD-03)**: the rc8 finalize gate requires every declared FR to map to a WP, so FR-005 is referenced in this WP's frontmatter as a coverage marker only — it is vacuous under BD-001 (a): no cassettes ship, no `--record`/`--replay` workflows are added, no manifest is touched (C-002 holds). Do not implement anything for FR-005; the marker exists so the requirement-mapping gate passes.

## Subtasks

### T004 — Command table: 20 rows + live/static column

- **Purpose**: FR-001/FR-002 core; contract assertions 1 and 4.
- **Steps**: rewrite the `## Commands` table (README:9-21):
  1. keep the existing columns (Layer/Command/Description/Mode) and the repo-root `node dist/cli/index.js` convention; keep the 10 existing directory rows (soul keeps its two rows; the a2a row's truth correction is T005);
  2. add the 10 missing rows with the E3-verified commands listed above (repo-root convention; the four flow-based rows name their directory in a non-command cell);
  3. add the live/static column classifying exactly the E6 set (5 live-capable / 15 static-only) for all 20 directories.
- **Files**: `examples/README.md`
- **Validation**: contract assertion 1 (every on-disk dir named via the `examples/<dir>/` token) and assertion 4 (column exists; E6-exact classification) pass in the scoped pin run.

### T005 — Truth corrections: a2a row + memory-utilization claim

- **Purpose**: SC-002; contract assertions 2 and 3; E4/E5.
- **Steps**:
  1. a2a row: mention both behavioral yamls (`examples/a2a/behavioral-explicit.yaml`, `behavioral-persona.yaml`); not classified static-only; note that live probes need `MUSTER_A2A_ENDPOINT` (guide:71);
  2. memory-utilization claim (additive, PD-5): the divergence sentence stays; correct or remove the blanket "skip gracefully … exit 0" claim for memory-utilization — state exit 1 with no graceful skip (all-refuse "no reachable endpoint" attribution, `src/adapters/memory-utilization/controls.ts:96`; guide:109 baseline-invalid) and cross-reference guide §3 (`docs/guides/spec-kitty-conformance.md`) instead of duplicating exit-code wording (NFR-002).
- **Files**: `examples/README.md`
- **Validation**: contract assertions 2 and 3 pass — including the forbidden-sentence test (no sentence with skip+gracefully+exit 0 unless it names memory-utilization as the exception) and the required exit-1 statement naming memory-utilization with the guide §3 cross-reference.

### T006 — Endpoint setup section + file-layout block + cassette pointer

- **Purpose**: FR-003 (E8 surfaces) + FR-002 pointer; contract assertion 5.
- **Steps**:
  1. Endpoint setup section (README:23-41): add memory-utilization, skills-compare and the a2a behavioral yamls to what the section covers (E8); keep the "environment variables only — never in manifest files" guidance (README:25) untouched (spec Legal);
  2. file-layout block (README:45-57): list all 20 example directories (E8);
  3. add a pointer to `fixtures/cassettes/` for the recorded data (E7: 7 adapter subdirs — crosslayer, discrimination-control, heartbeat, memory, memory-utilization, skills, sop; no example references a cassette).
- **Files**: `examples/README.md`
- **Validation**: contract assertion 5 passes; manual read (T007) confirms both E8 surfaces match the corrected table.

### T007 — Green gate + manual read

- **Purpose**: the WP's verification gate (plan Verification 1-3; SC-001..SC-003/SC-005; NFR-001/NFR-003).
- **Steps**:
  1. `pnpm vitest run tests/scripts/examples-readme.test.ts` green — all five assertions (the contract's green condition is binary; any pin failure is a stop, not a re-pin);
  2. `pnpm build` first, then `pnpm test` — full offline suite green (SC-005/NFR-001; the suite spawns `node dist/cli/index.js`, fresh clones lack `dist`);
  3. manual read against E4/E5/E6/E8 per plan Verification 3: a2a row mentions both behavioral yamls; memory-utilization claim states exit 1 / no graceful skip with guide §3 cross-reference; live/static column matches the E6 set exactly; `fixtures/cassettes/` pointer present; file-layout block lists all 20 example directories; Endpoint setup section covers memory-utilization, skills-compare and the a2a behavioral yamls;
  4. NFR-003 read: the diff touches only the stale surfaces (table rows, a2a row, exit-code claim, file-layout block, Endpoint setup section) — unrelated README content is not rewritten;
  5. record the gate counts and evidence via `spec-kitty agent tasks add-history WP02 --note "..."` and the Activity Log.
- **Files**: none (verification only).

## Test Strategy

- The WP01 pin is the primary gate (five structural assertions — no prose pins beyond the contract's three truth claims).
- Full offline suite at T007 after `pnpm build` (SC-005); no new tests — the pin IS the test (FR-004); no new dependencies; fully offline.

## Definition of Done

- All 20 example directories have a command-table row with an E3-verified command; the live/static column matches the E6 set exactly; the `fixtures/cassettes/` pointer is present (SC-001/SC-003).
- The a2a row mentions the two behavioral yamls and is not static-only; the memory-utilization claim is corrected additively (exit 1, no graceful skip, guide §3 cross-reference; divergence sentence stays) (SC-002; NFR-002).
- Endpoint setup section and file-layout block match the corrected table (FR-003/E8).
- The pin passes; `pnpm build` + `pnpm test` full offline suite green; edits confined to `examples/README.md`.

## Risks & Mitigations

- Command drift from verified sources → every new row uses an E3-verified command; anchors verified at base `6e97eac`; re-verify line-range citations against lane HEAD before reuse (N-1 lesson).
- Live/static set error → the E6 set is exact (5 + 15 = 20); contract assertion 4 is the guard.
- Minimal-diff violation (NFR-003) → only the stale surfaces change; T007 step 4 reads the diff against that rule.
- Sentence-predicate collision (contract assertion 3) → the corrected claim must avoid the forbidden pattern (a sentence with skip + gracefully + exit 0 that does not name memory-utilization as the exception) and satisfy the required statement; the pin decides, structurally.
- Token matching in flow-based rows → the `examples/<dir>/` token must appear somewhere in each flow-based row (any cell), not only in the command cell (PD-4; contract assertion 1).

## Rules

- Agents never commit, merge, rebase, check out, stash, reset or push — the orchestrator commits after scope + key checks.
- Edits confined to `owned_files` (`examples/README.md`); the pin test file is WP01's — never edit it.
- No network access in the offline suite (NFR-001).
- Any pin failure after the rewrite is a stop, not a re-pin.
- No AI Act role or high-risk claims (C-004); no re-litigation of M47 decisions (BD-004).
- Model routing stands as recorded: sonnet implement, Opus review; never Fable (TD-01).
