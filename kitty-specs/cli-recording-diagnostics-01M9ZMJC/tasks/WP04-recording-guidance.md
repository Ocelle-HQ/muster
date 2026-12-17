---
work_package_id: WP04
title: Guidance — --record help texts, five doc surfaces, CHANGELOG entry (FR-004)
dependencies:
- WP03
requirement_refs:
- FR-004
planning_base_branch: feat/cli-recording-diagnostics
merge_target_branch: feat/cli-recording-diagnostics
branch_strategy: Planning artifacts for this mission were generated on feat/cli-recording-diagnostics. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/cli-recording-diagnostics unless the human explicitly redirects the landing branch.
created_at: '2026-12-16T00:00:00Z'
subtasks:
- T001
- T002
- T003
- T004
history: []
agent_profile: designer-dagmar
model: sonnet
authoritative_surface: docs/
create_intent: []
execution_mode: code_change
owned_files:
- src/cli/skill-heartbeat-cassette.ts
- src/cli/memory-cassette.ts
- src/cli/index.ts
- docs/guides/skills-heartbeat-cassettes.md
- docs/memory-cassettes.md
- docs/sop-crosslayer-cassettes.md
- docs/guides/cassette-format.md
- docs/guides/cassette-migration.md
- CHANGELOG.md
tags: []
tracker_refs: []
---

# WP04 — Guidance surfaces (FR-004)

## Objective

CLI help, docs and CHANGELOG explain the chosen no-eligible-cases behaviour (BD-003 diagnostic, BD-004 skip) on the surfaces named in FR-004/E-7. Help edits ADD guidance only — `forceDiscipline` (`cassette-publication.ts:11`, R2-12-pinned) is never reworded and `forceDescription` (`:8`) stays the single help source (C-004); #212/#211 surfaces and strings untouched. The wording must document the behaviour WP03 landed, so this WP depends on WP03.

## Red first

No failing-signature red phase: evidence is that `--record` help text shows the new guidance after the edit and `tests/unit/cli.test.ts:1486-1505` (R2-12 + F-06/SC-003 help pins) stays green without edit.

## Subtasks

- **T001** — `--record` option descriptions: `src/cli/skill-heartbeat-cassette.ts:28`, `src/cli/memory-cassette.ts:30` (region only — shared-region protocol with WP03), behave `src/cli/index.ts:2994-3004` (region only — shared-region protocol with WP03).
- **T002** — Docs, five surfaces: `docs/guides/skills-heartbeat-cassettes.md:17`; `docs/memory-cassettes.md:17/:21`; `docs/sop-crosslayer-cassettes.md:17-21` (PLURAL filename); `docs/guides/cassette-format.md:13/:95-98/:194-205/:295`; `docs/guides/cassette-migration.md:37`.
- **T003** — `CHANGELOG.md`: new entry under the EMPTY `## Unreleased` (`:11`; `:13` is `## 2.0.0`) — there are no current Unreleased bullets; `:77-98` (2.0.0 `### Added`) and `:189-198` (1.3.0 `### Added`) are style precedent only.
- **T004** — Verification: `npx vitest run tests/unit/cli.test.ts` green (`:1486-1505` pins unedited); then the MISSION GATE (this is the last code WP): full offline suite `pnpm test` + `pnpm typecheck` + `pnpm typecheck:tests` green (NFR-001/SC-005), untouched-pin set green: `config.test.ts:36-37`, `run.test.ts:335` (+ `:262-269`), `dispatch.test.ts:133`, `cli.test.ts:1486-1505`, `skills.test.ts:223-234`, `crosslayer.test.ts:82-83`, `legacy-expected.json:158/:163`, `cassette-publication.ts:8/:11`, `skill-heartbeat-cassette.ts:353`.

## Acceptance

SC-004 green: mixed/live recording unchanged; #212 refusal and #211 digest checks verified by existing and updated tests; help and guidance explain the no-eligible behaviour on all named surfaces. SC-005 green: full offline suite passes on the mission branch.

## Rules

- Agents never commit/merge/push — the orchestrator commits after scope + key checks.
- Edits confined to `owned_files` and to the shared regions named above (`memory-cassette.ts:30`, `index.ts:2994-3004`); nothing else in the tree may change.
- No network in the offline suite.
- Stop on any pin drift outside the deliberate-update sets named in the plan — any break beyond the E-6 list is a stop condition; re-open before proceeding.

## Activity Log — WP04 implementation (lane-c, 2026-12-17) — stop-condition released by orchestrator authorization; mission gate GREEN

**Files changed (9 owned_files + 1 orchestrator-authorized out-of-map edit; `git diff --stat` = 10 files, +38/−13):**
- `src/cli/skill-heartbeat-cassette.ts` — `--record` option description (`:28`) gains additive guidance (no-eligible → records nothing, one stderr diagnostic, verdict and exit code preserved). Original string kept verbatim as prefix; `forceDescription`/`forceDiscipline` untouched (C-004); digest-stamping `:353` byte-identical (verified).
- `src/cli/memory-cassette.ts` — same additive guidance on the `--record` description (`:30`, WP04-owned region only).
- `src/cli/index.ts` — behave `--record` help (`:3010-3011`, WP04-owned region only): a manifest with no cases is rejected as a usage error before recording. Verified live: zero-case manifest → `cases: required field "cases" must be a non-empty list`, exit 2, no cassette directory created.
- `docs/guides/skills-heartbeat-cassettes.md` — "Record your own suite" (`:17`): diagnostic quoted verbatim; static verdict + exit code unchanged; no cassette file even with `--force`.
- `docs/memory-cassettes.md` — recording paragraph (`:17`) + zero-eligible note after the record invocation (`:24`).
- `docs/sop-crosslayer-cassettes.md` — "Record against your provider" (`:17`): same guidance for both seams.
- `docs/guides/cassette-format.md` — four cited surfaces: §1 (`:20-22`) zero-case manifest never reaches the recording seam (loader rejects empty `cases` list, exit 2, before cassette handling); §4.1 (`:103-105`) cannot reach the refusal gate; §5 (`:215-217`) record mode never meets an empty suite; §7.2 (`:301-303`) re-record writes only when eligible cases exist.
- `docs/guides/cassette-migration.md` — live-recording paragraph (`:37`): diagnostic verbatim; verdict, exit code and cassette directory untouched.
- `CHANGELOG.md` — new `### Added` entry under the previously empty `## Unreleased` (`:13-24`), 2.0.0/1.3.0 `### Added` style precedent; documents the five-seam diagnostic, verdict/exit preservation, no-write property (incl. the memory index-only `_suite-index.json` skip), unchanged mixed/live/`--replay`/behave behavior.
- `docs/rubric/recorded-gaps.md` — OUT-OF-MAP, orchestrator-authorized (Main, 2026-12-17, recorded stop-condition release): anchors-only update of the four stale `src/cli/index.ts` citations (RG-007 `:88`: `:1910-1914`→`:1918-1922`, `:2470`→`:2479`, `:2610`→`:2620`; RG-010 `:118`: `:2098`→`:2106`); no other rubric content touched. To be committed in the same WP04 commit as a recorded out-of-map edit.

**Red-first evidence (pre-edit vs post-edit, same worktree):**
- Pre-edit `--help` on all three surfaces: no no-eligible guidance on any `--record` description (`/tmp/ocelle-scratch/m49-wp04-red-help-before.txt`).
- Post-edit `--help`: all three surfaces show the new guidance (`/tmp/ocelle-scratch/m49-wp04-red-help-after.txt`).
- Behave zero-case probe (read-only): exit 2 + loader violation, no cassette directory — the E-8 exclusion behaviour the behave help now documents.
- `tests/unit/cli.test.ts:1486-1505` (R2-12 + F-06/SC-003 help pins) green WITHOUT edit.

**Gates (post-fix):**
- `npx vitest run tests/unit/cli.test.ts` → **1 file passed, 65/65 tests** (pins unedited).
- `pnpm typecheck` → exit 0; `pnpm typecheck:tests` → exit 0.
- MISSION GATE `pnpm test` (first run, pre-release) → **2 files failed | 189 passed (191); 4 failed | 3332 passed | 4 skipped (3340)** — RED, stop condition triggered (below); released by authorization, anchors applied.
- MISSION GATE `pnpm test` (final run, post-release) → **191/191 files passed; 3336 passed | 4 skipped (3340)** — GREEN (exit 0). Intermediate run3 hit one load flake (`tests/repo/run.test.ts` "launches init, run and the direct check through a real executable process": `init.status` null = spawnSync 5s-timeout kill under suite load; passed in runs 1-2 and focused re-run 14/14; unrelated to the anchor edit).
- Untouched-pin set: the diff touches no test/corpus file (git status = the 9 owned files + the authorized `docs/rubric/recorded-gaps.md` only) → `config.test.ts:36-37`, `run.test.ts:335`, `dispatch.test.ts:133`, `cli.test.ts:1486-1505`, `skills.test.ts:223-234`, `crosslayer.test.ts:82-83`, `legacy-expected.json:158/:163` untouched by construction; source pins `cassette-publication.ts:8/:11`, `skill-heartbeat-cassette.ts:353` byte-identical (single-hunk diffs at the owned regions only).

**Stop condition (pin break beyond the E-6 list — pre-existing, not WP04-caused):**
- The 4 failures are `tests/scripts/check-register-schema.test.ts` (2) + `tests/scripts/check-rubric-citations.test.ts` (2), all from STALE CODE ANCHORS in `docs/rubric/recorded-gaps.md`: RG-007 (`:88`) cites `src/cli/index.ts:1910-1914` (`return 2`, a2a endpoint-fatal), `:2470` (`return ok ? 0 : 1`, skills), `:2610` (`report.passed ? 0 : 1`, sop); RG-010 (`:118`) cites `:2098` (`c.expectations.ok`).
- Root cause: WP03's +10-line `src/cli/index.ts` insertion (77f9f13 "feat(cli): explain when --record writes nothing") shifted every cited line. Anchors were valid on the mission branch (no WP03 code there; verified `return 2` at base :1914); lane-c was never full-suite-green after 77f9f13 — WP03 ran only its scoped gates by design (mission gate deferred to WP04).
- WP04 edits cannot have caused it: the only index.ts change is at :3010+ (after all cited lines); no rubric doc touched; the citation script reports only the four index.ts anchors.
- `docs/rubric/recorded-gaps.md` is in NO WP's owned_files → out-of-map → operator/orchestrator decision required. Reported to Main 2026-12-17.
- **RELEASED**: Main authorized (2026-12-17) the four anchor updates as a recorded out-of-map edit in the same WP04 commit — drift is WP03's line shift, pre-existing at lane-c HEAD, not a WP04 regression. Applied anchors-only (`:1910-1914`→`:1918-1922`, `:2470`→`:2479`, `:2610`→`:2620`, `:2098`→`:2106`).
- Post-release gates: the two script-gate files → **2 files passed, 32/32 tests**; full suite → **GREEN** (see Gates above).

**Regression coverage:** N/A — no assertion changed, removed or migrated (guidance-only WP); all existing pins stayed green unedited.

**Interpretations:**
- Guidance wording single-sources the WP03 diagnostic string `muster: --record found no eligible cases; no exchanges were recorded` verbatim in every doc surface; help descriptions carry the operator-facing summary because option descriptions must stay one line.
- Behave help documents the E-8 exclusion behaviour (loader rejects a zero-case manifest as a usage error, exit 2, before any cassette handling) rather than the five-seam diagnostic, which cannot fire on behave.
- Memory-family docs state the no-write property without narrating the pre-fix index-only publish defect; the CHANGELOG entry records that historical change ("no longer publishes").
- Scratch: `/tmp/ocelle-scratch/m49-wp04-*` (help before/after captures, zero-case behave probe manifest, suite run logs, activity-log draft).
