---
work_package_id: WP01
title: Corpus characterisation — labelled contradiction corpus + red-first precision test (FR-001)
dependencies: []
requirement_refs:
- FR-001
- FR-005
- C-001
- C-003
- SC-001
- SC-002
- SC-005
planning_base_branch: dev
merge_target_branch: dev
branch_strategy: Planning artifacts for this mission were generated on dev. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into dev unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
- T004
- T005
phase: Phase 1 - Corpus characterisation
history:
- at: '2026-12-20T12:30:00Z'
  actor: system
  action: Prompt generated via /spec-kitty.tasks
agent_profile: implementer-ivan
authoritative_surface: tests/
create_intent:
- tests/fixtures/memory/contradiction-corpus/MEMORY.md
- tests/fixtures/memory/contradiction-corpus/USER.md
- tests/fixtures/memory/contradiction-corpus/manifest.json
- tests/unit/memory/contradiction-precision.test.ts
execution_mode: code_change
model: sonnet
owned_files:
- tests/fixtures/memory/contradiction-corpus/**
- tests/unit/memory/contradiction-precision.test.ts
- tests/fixtures/memory/README.md
role: implementer
tags: []
task_type: implement
tracker_refs: []
---

# Work Package Prompt: WP01 – Corpus characterisation, red-first (FR-001)

## ⚡ Do This First: Load Agent Profile

Use the `/spk-charter-profile-load` skill to load the agent profile specified in the frontmatter, and behave according to its guidance before parsing the rest of this prompt.

- **Profile**: `implementer-ivan`
- **Role**: `implementer`
- **Agent/tool**: `omp`

If no profile is specified, run `spec-kitty agent profile list` and select the best match for this work package's `task_type` and `authoritative_surface`.

## ⚠️ IMPORTANT: Review Feedback

Check the `review_ref` field in the event log (via `spec-kitty agent tasks status`); if review feedback exists, address every item before completing, recording progress with `spec-kitty agent tasks add-history WP01 --note "..."`.

## Objective

IC-01 (plan.md): build the labelled corpus fixture that pins the actual QA3-001 failing pair verbatim (spec E3), plus the red-first precision test over it — library level and CLI surface — that **fails against today's behaviour** and goes green under WP02's evidence gate. TDD red-first is the deliverable: this WP ships an intentionally red suite on `dev` (tasks.md Rulings R-3/R-5); do not make it green here.

Success = corpus fixture authored per PD-2 with every label class realised; `tests/unit/memory/contradiction-precision.test.ts` red on exactly the false-alarm assertions; `tests/unit/memory/contradiction.test.ts` green unmodified (nine tests); `pnpm typecheck` + `pnpm typecheck:tests` green; red-first evidence recorded via `spec-kitty agent tasks add-history`.

## Context & Constraints (read first)

- Mission artifacts: `kitty-specs/memory-contradiction-precision-01MA8EMD/{spec.md, plan.md (PD-2/PD-3), research.md (P-4/P-5), data-model.md (LabeledCorpusPair), contracts/contradiction-classification.md (§6), quickstart.md}`.
- **Root cause being pinned** (spec E1–E3): `topicRelated` (`src/adapters/memory/contradiction.ts:75-79`) accepts one shared content word; `classifyPair` (`:144-182`) has no assertion-compatibility check — any topic-related, non-supersession, differing-text pair becomes a `ContradictionFinding` (`:169-181`).
- **QA3-001 pair, verbatim** (E3; IDs per P-5): MEMORY.md "The backup region is Dublin." (`memory-backup-0`) and "The deploy owner is Mira." (`memory-backup-1`); USER.md "The backup owner is Mira." (`user-backup-0`). Base linter emits two findings: `memory-backup-0 ↔ user-backup-0` (share "backup") and `memory-backup-1 ↔ user-backup-0` (share "owner"). Nothing conflicts.
- **Fixture format** (existing precedent `tests/fixtures/memory/contradictory/`): `# Section` headings, one blank-line-separated plain-text fact per paragraph; `manifest.json` = `{"labels": {"<fact-id>": {"private": bool, "timeSensitive": bool}}}`; fact IDs = `<slugified source minus .md>-<slugified section heading>-<ordinal>` (fixture README rule).
- **timeSensitive gating** (P-4 lesson; `src/adapters/memory/lint.ts:176-179`): `FactParser` parses inline ISO dates **only** for facts labelled `timeSensitive: true`; an unlabelled dated pair silently loses its supersession and falls to the text path.
- **Identical-text exclusion**: `contradiction.ts:170` — duplicate-text pairs never surface as findings (SC-001 pins this).
- **Do not touch**: `tests/unit/memory/contradiction.test.ts` (SC-005 — the nine tests stay green unmodified), `tests/fixtures/memory/consistent`, `fixtures/cassettes/memory` (C-003 — copied by path in `tests/repo/budget.test.ts:53-54`), `src/**` (the gate is WP02), `src/adapters/memory/lint.ts` (C-002).
- **Counts are plan-time probe outputs** (PD-2): P-5's 13 facts / 18 base findings → 3 kept / 15 dropped are the expected **shape**; the corpus texts you author are authoritative — re-derive the enumeration over the corpus as built and record the actual counts.

## Subtasks

### T001 — Corpus fixture directory (PD-2 normative layout)

- **Purpose**: the labelled corpus the issue's WP-1 demands ("compatible pairs, duplicates, real conflicts and dated updates … both MEMORY × MEMORY and MEMORY × USER"), mission-owned under `tests/fixtures/memory/contradiction-corpus/` (BD-5).
- **Steps**:
  1. `MEMORY.md` with exactly five `#` sections in this order: **Backup**, **Contact Method**, **Project Status**, **Project Lead**, **Tooling**; `USER.md` with exactly three: **Backup**, **Contact Method**, **Tooling** (8 section instances, PD-2).
  2. Backup texts verbatim per E3 above (2 MEMORY + 1 USER facts → `memory-backup-0/1`, `user-backup-0`).
  3. Contact Method: MEMORY carries the contract §6 genuine-conflict pair — "The preferred contact method is email." (`memory-contact-method-0`) and "The preferred contact method is phone." (`memory-contact-method-1`); USER carries a same-property, different-value fact (`user-contact-method-0`, e.g. "The preferred contact method is phone.") so `memory-contact-method-0 ↔ user-contact-method-0` is a genuine cross-file conflict (P-5 kept list). If `user-contact-method-0`'s text equals `memory-contact-method-1`'s, that pair is a duplicate under the `:170` exclusion — a legitimate realisation of the duplicate class; otherwise realise the duplicate class in Tooling (identical text in two facts).
  4. Project Lead: the contract §6 assignment pair — "Project lead: Mira." (`memory-project-lead-0`) and "Project lead: Jonas." (`memory-project-lead-1`).
  5. Project Status: the dated-update shape sketched in contract §6 — two facts carrying **different** inline ISO timestamps (existing precedent shape: "The project deadline is <timestamp> and …"), both labelled `timeSensitive: true` (`memory-project-status-0/1`).
  6. Tooling: author the remaining facts (P-5 total is 13; re-derive) inside the layout to realise every remaining label class of `data-model.md` LabeledCorpusPair — **compatible** (topic-related via a shared content word, different subject/property — e.g. a "build tool" vs "test runner" pair sharing "tool"-class words only where the texts genuinely differ in property), **ambiguous** (unparseable by contract §2 patterns — no copula `is`/`are` and no colon, e.g. contract §6's "Mira maintains the deploy scripts." shape), and **duplicate** (identical texts) if not already realised in step 3. Every pair must stay inside the 5+3 section layout.
  7. `manifest.json`: label **every** derived fact id `{"private": false, "timeSensitive": <bool>}`; `timeSensitive: true` exactly for the two Project Status facts.
- **Files**: `tests/fixtures/memory/contradiction-corpus/{MEMORY.md,USER.md,manifest.json}`
- **Validation**: `pnpm exec tsx` scratch probe (research.md P-5 pattern: import `FactParser`/`ContradictionLinter`, run over the corpus) parses 13±0 facts with the expected IDs; base run enumerates findings + the single supersession note; record the actual counts. Scratch file under `.scratch/` with an `m53-wp01-` prefix; deleted before hand-back.

### T002 — Fixture README layout row

- **Purpose**: the fixture directory's README documents the new directory (PD-2; single editor, no concurrent mission on memory fixtures).
- **Steps**: add a `contradiction-corpus/` block to the Layout tree in `tests/fixtures/memory/README.md` (MEMORY.md / USER.md / manifest.json rows, one-line descriptions matching the existing style). No other section of the README changes.
- **Files**: `tests/fixtures/memory/README.md`
- **Validation**: README tree stays consistent with the directory on disk.

### T003 — Library-level corpus assertions (red-first)

- **Purpose**: pin the expected classification of every labelled pair against the shipped linter — red on the false alarms until WP02 lands.
- **Steps**: create `tests/unit/memory/contradiction-precision.test.ts`:
  1. Parse the corpus with `FactParser` + run `ContradictionLinter.lint` (imports from `src/adapters/memory/`; mirror the existing `tests/unit/memory/contradiction.test.ts` harness style).
  2. A `LabeledCorpusPair` table (`data-model.md`) keyed by the derived fact IDs: `pairId` → `{label: compatible|duplicate|genuine-conflict|dated-update|ambiguous, sources: cross|intra, expected: finding|no-finding|supersession-note}`.
  3. Assertions per label: `genuine-conflict` → a finding with exactly that `factAId`/`factBId` (UTF-16 ordered pair); `dated-update` → a supersession note (superseded/superseding ids) and no finding; `compatible`/`ambiguous`/`duplicate` → no finding naming that pair.
  4. The QA3-001 pair pinned verbatim with its texts and IDs (`memory-backup-0 ↔ user-backup-0`, `memory-backup-1 ↔ user-backup-0`) — the issue's "Record an actual failing pair in the regression test".
  5. Duplicate exclusion pinned: the identical-text pair produces no finding (SC-001 clause; passes on base already).
- **Files**: `tests/unit/memory/contradiction-precision.test.ts`
- **Validation**: covered by T005 (the red run is the validation).

### T004 — CLI-surface assertion (in-process, zero endpoints)

- **Purpose**: acceptance bullet 1/3 on the packaged-CLI projection (SC-001: both surfaces); E7 — CLI and structured findings are projections of the same list.
- **Steps**: in the same test file, add a `runCli` case following `tests/unit/cli.test.ts:16` (in-process `runCli(argv, options)` with injected output sinks — no subprocess): a static-only `AdapterManifest` with one `StaticLintCase` over the corpus fixture (shape: `src/adapters/memory/index.ts:35-49`; inline/temp manifest built like `tests/integration/memory/memory-suite.test.ts:53`; no `recallCases`/`privacyCases` so no endpoint is needed — `src/cli/index.ts:1066-1076`; omit `referenceDate` so staleness is skipped and only the contradiction/supersession projections are asserted). Assert: the `--json` result carries no contradiction finding for the QA3-001 pairs, and the human output carries no `[contradiction] memory-backup-…` line (`src/cli/index.ts:1139-1142` shape); both projections show the same findings list.
- **Files**: `tests/unit/memory/contradiction-precision.test.ts`
- **Validation**: covered by T005.

### T005 — Red-first evidence + scoped gates

- **Purpose**: prove the suite fails for the right reason on the base (DIRECTIVE_034; ground rules red-first).
- **Steps**:
  1. `pnpm vitest run tests/unit/memory/contradiction-precision.test.ts` → **expected FAIL**: the false-alarm assertions (a finding where none is expected) — expected shape per P-5: the 2 QA3-001 pairs plus the cross-talk compatible/ambiguous pairs (P-5 enumerated 15 dropped; re-derived count from T001 is authoritative). The QA3-001 pair `memory-backup-0 ↔ user-backup-0` must be among the failing assertions, not the only one. **Any other failure mode (parse error, missing export, unexpected pass of a genuine pair) is a stop — record and report, do not adjust the corpus to fit the linter.**
  2. `pnpm vitest run tests/unit/memory/contradiction.test.ts` → green, nine tests, **no edits** to that file (SC-005 ratchet).
  3. `pnpm typecheck && pnpm typecheck:tests` → green.
  4. Record the red signature (failing assertion names/counts) + the re-derived enumeration via `spec-kitty agent tasks add-history WP01 --note "..."`.
  5. Delete `.scratch/m53-wp01-*` probes.
- **Files**: none (evidence only).

## Test Strategy

- Vitest; scoped runs on the two contradiction test files only — the full offline suite is the WP02/WP03 gate (no parallel duplicate runs).
- `pnpm typecheck` + `pnpm typecheck:tests` after the edits; no new dependencies; fully offline.

## Definition of Done

- `tests/fixtures/memory/contradiction-corpus/` exists with the PD-2 layout, verbatim QA3-001 texts, all five label classes realised, complete manifest labels (dated facts `timeSensitive: true`); README layout row added.
- `tests/unit/memory/contradiction-precision.test.ts` red on exactly the false-alarm assertions (library + CLI), green-able in principle; the nine existing tests green unmodified.
- Red-first evidence + re-derived enumeration recorded via `add-history`; scratch probes removed; edits confined to `owned_files`.

## Risks & Mitigations

- timeSensitive labelling miss → supersession never fires, dated assertion red for the wrong reason → T001 step 5/7 pin the labels; T005 step 1's "any other failure mode is a stop" catches it.
- Corpus drift from the pinned layout → PD-2 is normative; T001 validation re-derives the enumeration over the corpus as built (P-5 counts are shape, not pin).
- False-alarm signature ambiguity → R-5 names the exact expected failing shape; record it before hand-back.

## Rules

- Agents never commit, merge, rebase, check out, stash, reset or push — the orchestrator commits after scope + key checks.
- Edits confined to `owned_files`; nothing else in the tree may change (scratch probes under `.scratch/` are deleted before hand-back).
- No network access; the suite is offline by construction.
- **The red suite is the deliverable** — never edit the tests to make them pass against the base, and never touch `src/**` (the gate is WP02).
- Any pin drift outside the deliberate sets named above is a stop, not a re-pin.