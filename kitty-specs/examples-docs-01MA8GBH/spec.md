# examples-docs

Mission examples-docs-01MA8GBH targets `dev` (single_branch topology; cut from origin/dev@6e97eac, PR #242 merged). Wave 2 of release programme #204: post-release, does not gate PR #203. Ocelle-HQ/muster issue #213 (M45): `examples/README.md` is stale — its command table covers only 10 of the 20 shipped example directories, the a2a row denies the two runnable behavioral yamls, and the blanket "skip gracefully … exit 0" claim is false for memory-utilization (exit 1, no graceful skip). This spec covers #213 only; the sibling README work (root `README.md`) is M41/#209 and the install lines are #154 (C-001).

## Binding decisions

- **BD-001** — **OQ-8 resolved: (a) docs-only — WP1+WP2; FR-004 pin test IN; default confirmed, no override.** Issue #213 delegated OQ-8 to the planner and recommended (a): fix `examples/README.md` (WP1+WP2), no shipped cassettes (WP3 stays FR-005, conditional). Decision Moment `01MA8HF9J6ZAS79H847C8DTYDB` (oq-8) resolved by planner; confirmed 2026-12-20 — BD-001 default (a) stands and the FR-004 pin test is IN. Cost note kept for the record: M44 (#212, PR #224) merged — the keyless live path is pinned (`16615c3`) — so option (b)'s "crosslayer recording needs a key until M44 WP1 lands" sequencing cost no longer applied; the cassette-duplication cost remains.
- **BD-002** — **Base `dev`, single_branch.** Wave 2: may start after 2.0.0 publishes; does not gate PR #203. The orchestrator started the mission at spec time.
- **BD-003** — **Scope boundary (issue Scope, verbatim anchors).** Edit surface: `examples/README.md` plus the FR-004 pin test. Root `README.md` stays in M41 (#209); install lines stay in #154. No changes to example manifests except under OQ-8(b). No cassette-format changes (M43 #211 owns integrity — merged).
- **BD-004** — **M47 coordination.** memory-recall-grading (#226, PR #229 merged) edited `examples/memory-utilization` (conjunctive expectation, fact-text reduction) and its C-003 coordinates example changes with #213. The new memory-utilization row reflects the post-M47 state; no re-litigation of M47 decisions.

## Baseline evidence (verified 2026-12-20 on origin/dev@6e97eac, PR #242 merged)

| Fact | Evidence |
|---|---|
| E1 — `examples/` ships 20 example directories | `ls examples/` → 21 entries = README.md + 20 dirs (a2a, baseline-and-waivers, behave, claude-subagent, crosslayer, cts, cursor-rules, heartbeat, memory, memory-utilization, repo-run, resolve-field-provenance, rule-pack, skills, skills-compare, skills-diff, skprofile, sop, soul, tools). Confirms the issue's "20" (correcting the research findings doc's "21", which missed `skprofile`). |
| E2 — the command table covers 10 of the 20 dirs | `examples/README.md:9-21`: 11 rows (soul has two), covering soul, cts, behave, memory, heartbeat, a2a, crosslayer, skills, sop, tools. The 10 omitted dirs — memory-utilization, skills-compare, skills-diff, repo-run, rule-pack, resolve-field-provenance, baseline-and-waivers, claude-subagent, cursor-rules, skprofile — all exist on disk (E1). |
| E3 — a command exists for each omitted dir | memory-utilization: `memory-utilization run examples/memory-utilization/manifest.json` (`docs/guides/spec-kitty-conformance.md:112`; `src/cli/index.ts:3084-3090`); skprofile: `skprofile run examples/skprofile/manifest.yaml` (guide:106); skills-compare: `skills compare examples/skills-compare/support-routing.yaml` (`docs/rubric/skills-compare.md:5`; `src/cli/index.ts:3256`); skills-diff: `skills diff saved/baseline-tuning.json saved/revision-tuning.json --splits tuning-splits.json` (rubric:29; `src/cli/index.ts:3274`); repo-run: `muster init` + `muster run` over the sample repo tree (`docs/guides/repository-run.md:17-18`; `tests/repo/quickstart.test.ts:9`); rule-pack: `check … --adapter markdown --rule-pack …` (`docs/guides/declarative-rule-packs.md:23`); resolve-field-provenance: `resolve examples/resolve-field-provenance/Soul.md --explain voice.verbosity` (`src/cli/index.ts:2968`; `tests/unit/resolve-explain-acceptance.test.ts:9,16`); baseline-and-waivers: `check … --adapter heartbeat --baseline/--write-baseline` (`docs/guides/baseline-and-waivers.md:40-50`); claude-subagent: `claude-subagent check examples/claude-subagent/agents` (`src/cli/index.ts:3431-3437`; `tests/repo/dispatch.test.ts:59`); cursor-rules: `cursor-rules check examples/cursor-rules/rules` (`src/cli/index.ts:3458-3464`; dispatch.test.ts:60). |
| E4 — the a2a row denies shipped behavioral yamls | `examples/README.md:17` says "static-only"; `examples/a2a/` ships `behavioral-explicit.yaml` + `behavioral-persona.yaml`; repo-mode dispatch runs the a2a behavioral yaml (`tests/repo/dispatch.test.ts:52`); the guide separates static card lint from live probes needing `MUSTER_A2A_ENDPOINT` (guide:71). |
| E5 — the "skip gracefully … exit 0" claim is false for memory-utilization | `examples/README.md:5`. Without an endpoint the suite does not skip: every run errors connection-class → the all-refuse guard fires with "no reachable endpoint: every run of every probe errored with a connection-class failure — the model was never reached" (`src/adapters/memory-utilization/controls.ts:96`; M42 WP4/#210, PR #223 merged), exit 1 with verdict unchanged (`tests/memory-utilization/endpoint-attribution.test.ts:1-17`); guide:109 records baseline-invalid + exit 1. The README's own divergence sentence (README:5; guide §3 table :153-164 — behave/a2a exit 2 vs skills/sop exit 1) stays; the memory-utilization correction is additive (issue WP1), not a rewrite of that sentence. |
| E6 — the live-capable set verified (issue WP2 classification holds for shipped examples) | Live-capable: behave (behavioral manifest, README:14), skills (2 behavioral cases, `examples/skills/manifest.yaml:21-22,35-36`), memory-utilization (fully behavioral), a2a (2 behavioral yamls, E4), skills-compare (MUSTER_ENDPOINT live mode, rubric:5; also an offline `scripted.mjs` stub-server demo). Static-only as shipped: soul, cts, memory (1 static case), heartbeat, crosslayer (shipped manifest = 1 static `$ref` case, `examples/crosslayer/manifest.yaml:9-10`; the :4-5 header comment describes adapter capability, not shipped cases), sop (`probeIds: []`, `examples/sop/manifest.yaml:6,15`; guide:86 "declares 0 probes"), tools (1 static case; the `mcp/` pin fixture is offline), skills-diff, repo-run, rule-pack, resolve-field-provenance, baseline-and-waivers, claude-subagent, cursor-rules, skprofile (guide:187 "It uses no endpoint"). 5 live-capable + 15 static-only = 20. |
| E7 — no example references a cassette; recorded data lives in `fixtures/cassettes/` | `grep -rn "cassette" examples/` → 0 hits; `fixtures/cassettes/` has 7 subdirs (crosslayer, discrimination-control, heartbeat, memory, memory-utilization, skills, sop). |
| E8 — the other README surfaces are stale the same way | The file-layout block (`examples/README.md:45-57`) lists 10 dirs; the Endpoint setup section (:23-41) covers behave + crosslayer/skills/heartbeat/SOP and omits memory-utilization, skills-compare and the a2a behavioral yamls. |
| E9 — wave-2 neighbours merged | M42 #210 (PR #223), M43 #211 (PR #225), M44 #212 (PR #224; keyless live path pinned at `16615c3`), M47 #226 (PR #229) are on dev. #209 (M41, root README) and #214 (M46) are not merged — different files (C-001), no collision. |

## User Scenarios & Testing

### User Story 1 - A new reader sees the full example map (Priority: P1)

A newcomer opens `examples/README.md` to learn what muster can check. Today the table names 10 of 20 directories; ten capabilities (including skprofile, rule-pack and the memory-utilization lift suite) are invisible, and the file-layout block repeats the omission.

**Why this priority**: this is the mission's floor — the issue makes WP1+WP2 unconditional ("the floor, regardless of OQ-8").

**Independent Test**: the FR-004 pin test: enumerate `examples/*` on disk against the README table; it fails on the current file (missing rows) and passes after the fix.

**Acceptance Scenarios**:

1. **Given** the fixed README, **When** a reader lists `examples/` and compares with the table, **Then** all 20 directories have a row with a working command (acceptance bullet 1).

### User Story 2 - A user with an endpoint finds the live path (Priority: P2)

A user with an OpenAI-compatible endpoint wants to know which examples actually exercise live grading. Today the Mode column conflates run mode and live capability, no cassette pointer exists, and the blanket "skip gracefully … exit 0" claim misinforms about memory-utilization.

**Why this priority**: acceptance bullets 2-3; the truth-telling half of the mission.

**Independent Test**: read the fixed README against E4/E5/E6: a2a row mentions the behavioral yamls; the memory-utilization claim states exit 1 (no graceful skip) with a guide §3 cross-reference; the live/static column marks exactly the E6 set.

**Acceptance Scenarios**:

1. **Given** the fixed README, **When** the user reads the a2a row and the exit-code claim, **Then** both match reality (acceptance bullet 2).
2. **Given** the live/static column and the `fixtures/cassettes/` pointer, **When** the user with an endpoint scans the table, **Then** they can identify every live-path example (acceptance bullet 3).

### User Story 3 - (OQ-8(b) only) A user replays a shipped live case offline (Priority: P3, conditional)

Under option (b), static-only examples (sop/crosslayer/memory/tools) ship small recorded cassettes and document `--record`/`--replay`, so a user can replay live cases from an example dir without an endpoint.

**Why this priority**: gated on OQ-8; OQ-8 resolved (a) (BD-001 default confirmed), so this story is vacuous by design.

**Independent Test**: the shipped live cases replay offline from their cassettes; the crosslayer example lands after M44 WP1 (satisfied — merged, E9).

**Acceptance Scenarios**:

1. **Given** option (b) picked and the cassettes shipped, **When** the user replays offline, **Then** the cases pass from cassette with no endpoint (acceptance bullet 4).

### Edge Cases

- A directory is added or removed after this mission → the FR-004 pin test fails (the README and `examples/` cannot drift silently again).
- Exit-code attribution wording changes in a future mission → the README cross-references guide §3 instead of duplicating wording (NFR-002), so drift is one edit in the guide, not a contradiction.
- OQ-8 resolved (a) → FR-005/SC-004 stay vacuous by design; no partial WP3 work lands.

Testing: red-first — the FR-004 pin test fails on the current README for the right reason (missing rows, a2a mislabel, false claim) before any fix, then passes after; baseline rows E1-E8 are the failing evidence for the doc claims themselves.

## Requirements

### Functional Requirements

| ID | Title | User Story | Priority | Status | Delivery | No-op passable? |
|----|-------|------------|----------|--------|----------|-----------------|
| FR-001 | Fix the README inaccuracies | As a newcomer, I want `examples/README.md` to name every shipped example directory with a working command, so that I can run any layer without reading the source. | High | Proposed | [build] | no — the FR-004 pin fails on the current file; the table must change |
| FR-002 | Live/static column + cassette pointer | As a user with an endpoint, I want a live/static column and a `fixtures/cassettes/` pointer, so that I can tell which examples exercise the live path and where recorded data lives. | High | Proposed | [build] | no — same fixture; the column and pointer are changes |
| FR-003 | Update the other stale surfaces | As a reader, I want the file-layout block and the Endpoint setup section to match the corrected table, so that no section of the README contradicts another. | Medium | Proposed | [build] | no — the E8 surfaces must change |
| FR-004 | Docs-accuracy pin | As a maintainer, I want a test pinning README-table completeness and the live/static classification against `examples/` on disk, so that the README cannot silently drift again. | High | Proposed | [ratchet] | no — red-first: fails before FR-001..FR-003, passes after |
| FR-005 | (Conditional) Shipped live cases | As an onboardee, I want static-only examples to ship small recorded cassettes and document `--record`/`--replay`, so that I can replay live cases offline from an example dir. | Low | Proposed (conditional — OQ-8(b)/BD-001) | [build] | yes — vacuous while OQ-8 stays (a); counts only if the operator picks (b) |

FR-001 scope: add the 10 missing rows with the commands verified in E3, in the table's repo-root `node dist/cli/index.js` convention (README:3); correct the a2a row (two behavioral yamls ship — E4); correct the "skip gracefully … exit 0" claim for memory-utilization (no graceful skip; exit 1; M42 WP4 "no reachable endpoint" attribution when every run is connection-class; guide §3 cross-reference) — corrected or removed, per acceptance bullet 2. FR-002 scope: the live/static column classifies exactly the E6 set (live-capable: behave, skills, memory-utilization, a2a behavioral yamls, skills-compare; static-only: the rest) with a pointer to `fixtures/cassettes/` (E7). FR-004 is the non-vacuity ratchet for FR-001..FR-003 (tactic `acceptance-criteria-non-vacuity`); no docs-accuracy test precedent exists in the repo, so the pin's shape is the implementer's choice as long as it is red-first and directory-driven. Order: FR-004 red first, then FR-001..FR-003; FR-005 gated on BD-001.

### Non-Functional Requirements

| ID | Title | Requirement | Category | Priority | Status |
|----|-------|-------------|----------|--------|----------|
| NFR-001 | Offline suite | The full offline suite passes on the mission branch (acceptance bullet 5); no new test requires the network. | Reliability | High | Proposed |
| NFR-002 | Guide consistency | The README cross-references `docs/guides/spec-kitty-conformance.md` §3 for exit codes instead of duplicating them; no new divergence between README and guide. | Maintainability | Medium | Proposed |
| NFR-003 | Minimal diff | Only the stale surfaces change (table rows, a2a row, exit-code claim, file-layout block, Endpoint setup section); unrelated README content is not rewritten. | Maintainability | Medium | Proposed |

### Constraints

| ID | Title | Constraint | Category | Priority | Status |
|----|-------|-------------|----------|--------|----------|
| C-001 | File scope | Only `examples/README.md` plus the FR-004 pin test (plus `examples/**` manifests/cassettes under OQ-8(b) only). Root `README.md` stays in M41/#209; install lines stay in #154 — its WP3 updates every install line in README, docs site, examples and guides after the first verified release, and `examples/README.md` carries no install lines; convention: different files, no collision, do not touch root `README.md` here (issue Scope; BD-003). | Technical | High | Proposed |
| C-002 | No manifest/cassette-format changes | No changes to example manifests except under OQ-8(b); no cassette-format changes (issue Scope; M43 #211 owns integrity — merged, E9). | Technical | High | Proposed |
| C-003 | Neighbour coordination | M47 #226 (merged) edited `examples/memory-utilization`; its C-003 coordinates example changes with #213 — the memory-utilization row reflects the post-M47 state (BD-004). M44 #212 (merged) removes WP3's key prerequisite (BD-001). | Technical | High | Proposed |
| C-004 | Legal | No AI Act role or high-risk claims. Missing legal fields are "evidence fields; legal analysis pending". | Regulatory | Medium | Proposed |

### Key Entities

- **examples/README.md command table**: the per-directory run sheet (Layer/Command/Description/Mode, plus the new live/static column) — the mission's primary artifact.
- **fixtures/cassettes/**: recorded live data (7 adapter subdirs, E7) — the pointer target of FR-002.
- **examples/<dir>/**: the 20 shipped example directories (E1) — the pin test's source of truth for table completeness.

## Success Criteria

- **SC-001**: `examples/README.md` lists all 20 example directories with a live/static column and a pointer to `fixtures/cassettes/` (acceptance bullet 1); the FR-004 pin is red before the fix and green after — [build] · no-op passable: no
- **SC-002**: The a2a row mentions the two behavioral yamls; the "skip gracefully" claim is corrected (or removed) for memory-utilization (acceptance bullet 2) — [build] · no-op passable: no
- **SC-003**: A user with an endpoint can tell from the README which examples exercise the live path (acceptance bullet 3) — [build] · no-op passable: no
- **SC-004**: If OQ-8 picks (b): the shipped live cases replay offline from their cassettes, and the crosslayer example lands after M44 WP1 (acceptance bullet 4; vacuous under BD-001's (a) default) — [build] · no-op passable: yes
- **SC-005**: The full offline suite passes (acceptance bullet 5) — [folded] · no-op passable: yes

## Legal

Docs-only mission: no AI Act surface, no AI Act role or high-risk claims; any missing legal field is carried as "evidence fields; legal analysis pending" (C-004). The README change documents CLI behavior and example inventory — operational documentation, not a compliance evidence surface. No credential handling changes; the README's "environment variables only — never in manifest files" guidance (README:25) is untouched.

## Done when (issue #213 acceptance, verbatim)

- [ ] `examples/README.md` lists all 20 example directories with a live/static column and a pointer to `fixtures/cassettes/`.
- [ ] The a2a row mentions the two behavioral yamls; the "skip gracefully" claim is corrected (or removed) for memory-utilization.
- [ ] A user with an endpoint can tell from the README which examples exercise the live path.
- [ ] If OQ-8 picks (b): the shipped live cases replay offline from their cassettes, and the crosslayer example lands after M44 WP1.
- [ ] The full offline suite passes.

## Open questions (all resolved — kept for the record; never asked on GitHub)

- **OQ-8 — examples live-case policy (BD-001, Decision Moment `01MA8HF9J6ZAS79H847C8DTYDB`) — RESOLVED (a), confirmed 2026-12-20**: docs-only — WP1+WP2 (FR-001..FR-003, plus FR-004 pin test IN); no shipped cassettes (FR-005 stays conditional). The planner default per BD-001 was confirmed with no override. Cost note kept for the record: M44 (#212) merged, so the keyless-recording sequencing cost cited by the issue no longer applied to (b); the cassette-duplication cost remains.
- **FR-004 in/out — RESOLVED: IN, confirmed 2026-12-20**: the pin test is a planner addition for non-vacuity (rigour bar), not an issue requirement; confirmed in alongside the OQ-8 (a) resolution.

## Mission source (issue #213, key passages)

> Robbie found that `examples/` has **20** subdirectories (planner-verified at the dev SHA — correcting the research findings doc's "21" count and its named-omission list, which missed `skprofile`), while `examples/README.md`'s command table has 11 rows covering only 10 of the 20 dirs: it omits memory-utilization, skills-compare, skills-diff, repo-run, rule-pack, resolve-field-provenance, baseline-and-waivers, claude-subagent, cursor-rules and skprofile. The a2a row says "static-only" while `examples/a2a/` also ships two runnable behavioral yamls, and the blanket claim "Examples marked needs endpoint skip live grading gracefully and still exit 0" (examples/README.md#L5) is wrong for memory-utilization (no graceful skip — baseline-invalid, exit 1; finding 11 / M42 WP4). There are **no live cases for the static-only examples** (sop/crosslayer/memory/tools) and no example references a cassette (`grep -rn "cassette" examples/` → 0 hits) [...] All recorded data lives under `fixtures/cassettes/`.
>
> Work packages: 1. **Fix the `examples/README.md` inaccuracies (the floor, regardless of OQ-8):** add the 10 missing directory rows [...]; correct the a2a row (two behavioral yamls exist); correct the "skip gracefully … exit 0" claim for memory-utilization (baseline-invalid, exit 1 — cross-reference finding 11 / M42 WP4). 2. **Add a live/static column** to the command table (live-capable: behave, skills, memory-utilization, a2a behavioral yamls, skills-compare; static-only: the rest) with a pointer to `fixtures/cassettes/` for the recorded data. 3. **(Gated on OQ-8) Optionally add live cases + record/replay workflows** to the static-only examples (sop/crosslayer/memory/tools): ship small recorded cassettes with the examples and document `--record`/`--replay`.
>
> **OQ-8 — examples live-case policy** (planner decides, Robbie's options): (a) docs-only — WP1+WP2, cheapest; users still cannot replay from an example dir. **Recommended.** (b) also add live cases + shipped cassettes (WP3) — stronger onboarding, but duplicates fixture content and sequences after M44 WP1.
>
> Scope: No changes to example manifests except under OQ-8(b). No cassette-format changes. The root `README.md` stays in M41 (#209); install lines stay in #154.