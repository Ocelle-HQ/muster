# Tasks — skprofile manifest hygiene (muster#241)

Mission: `skprofile-manifest-hygiene-01MAC168` | Branch: `fix/241-skprofile-manifest-hygiene` (base `origin/dev` 415bda9; the PR targets `dev` and merges only after release PR #203, BD-2) | Plan R6 PASS ([reviews/plan.squad.md](reviews/plan.squad.md)).

Four work packages in a strict chain, exactly the cut, owned files and gates of plan.md "Work packages". Exact strings live in [contracts/diagnostics.md](contracts/diagnostics.md) (L1-L16, F1-F8); WP prompts point there and do not copy them.

## Subtask index (reference only; completion is event-sourced via `spec-kitty agent tasks mark-status`)

| ID | Description | WP | Parallel |
|---|---|---|---|
| T001 | Windows baseline at 415bda9 (unmodified lane), recorded in the WP log | WP01 | |
| T002 | `input-errors.ts` vocabulary: types, classes, moved helpers, every template, token rule; `hygiene-errors.test.ts` red first | WP01 | |
| T003 | Full shape check in `checkSkProfileManifestInput` (PD-2) and `validateManifest` reuse; red first in `manifest-input.test.ts` | WP01 | |
| T004 | Typed manifest read/parse errors, typed FR-016 errors (`manifest.ts`, `schema.ts`), `logLevel: "error"` | WP01 | |
| T005 | Pin flips (PD-12 WP01 rows) and the one `?? ""` expression in `src/cli/skprofile-diagnostics.ts` | WP01 | |
| T006 | WP01 gate | WP01 | |
| T007 | Red tests: activation and projection typed errors, F4-F8, EACCES injection (`optional-files.test.ts`) | WP02 | |
| T008 | `references.ts`: activation read/parse typed, F4 as written, `logLevel` | WP02 | |
| T009 | `projection.ts`: projection manifest read/parse typed; pin flips `projection.test.ts:286,292` | WP02 | |
| T010 | `projection.ts`: output check F5-F8 (PD-9), `written_output_path`, `displayPath` parameter | WP02 | |
| T011 | WP02 gate | WP02 | |
| T012 | Red tests first: `profile-findings.test.ts`, `hygiene-cli.test.ts`, repo-mode pins | WP03 | |
| T013 | `profile.ts`: pathless `parseError` reason (PD-8), `logLevel` | WP03 | |
| T014 | Adapter `index.ts`: `RunOptions`, shape check in `run()`, labels, F1-F3, FR-015 stop, `logLevel` re-read | WP03 | |
| T015 | CLI: render every typed error, FR-013 fallback, `doSkProfileRun` wiring, L432, JSDoc, `--help` | WP03 | |
| T016 | Pin flips `cli.test.ts:122,209`; legacy corpus `skprofile-fail` re-pin (PD-12) | WP03 | |
| T017 | Line citations (PD-13) and built-CLI quickstart §1 repro | WP03 | |
| T018 | WP03 gate, Windows and Linux | WP03 | |
| T019 | CHANGELOG `## Unreleased` `### Fixed` bullet | WP04 | [P] |
| T020 | Exit-code sentence in both `spec-kitty-conformance.md` guides | WP04 | [P] |
| T021 | One sentence in rubric taxonomy §7.2; regenerate the two pinned fixtures | WP04 | [P] |
| T022 | WP04 gate: citation checker, site build, report fixture tests, stack check | WP04 | |

## WP01 — Vocabulary and manifest shape

All new types, classes and templates; the full FR-009 shape check; typed manifest-file and FR-016 errors. Model: sonnet. **Dependencies**: none. Owned: `src/adapters/spec-kitty-profile/{input-errors,manifest,schema}.ts`; `tests/skprofile/{hygiene-errors,manifest-input,manifest,unavailable-paths,input-diagnostics-cli}.test.ts`. Plus one recorded allowance in `src/cli/skprofile-diagnostics.ts` (Shared-file protocol). Requirements: FR-001, FR-002, FR-003, FR-004, FR-007 (adapter half), FR-009, FR-010 (shape half), FR-016 (typed), FR-017 (manifest, schema), NFR-003. Subtasks T001-T006. Prompt: [tasks/WP01-vocabulary-and-manifest-shape.md](tasks/WP01-vocabulary-and-manifest-shape.md). Size: 6 subtasks, medium.

## WP02 — Optional files

Activation config and projection manifest read/parse errors, F4-F8 finding text, FR-014. Model: sonnet. **Dependencies**: WP01. Owned: `src/adapters/spec-kitty-profile/{references,projection}.ts`; `tests/skprofile/{references,projection,optional-files}.test.ts`. Requirements: FR-005, FR-006, FR-008 (text), FR-014, FR-017 (activation). Subtasks T007-T011. Prompt: [tasks/WP02-optional-files.md](tasks/WP02-optional-files.md). Size: 5 subtasks, medium.

## WP03 — Profile findings, run orchestration, CLI rendering

Profile labels and reasons, `RunOptions`, FR-015, the CLI renderer and FR-013 fallback, the legacy re-pin, repo pins. Model: opus. **Dependencies**: WP02 (and transitively WP01). Owned: `src/adapters/spec-kitty-profile/{profile,index}.ts`; `src/cli/{skprofile-diagnostics,index}.ts`; `docs/rubric/a2a-card-input.md`; `tests/report/fixtures/legacy-expected.json`, `tests/report/legacy-matrix.json`; `tests/skprofile/{profile-findings,cli,hygiene-cli}.test.ts`; `tests/repo/run.test.ts`. Requirements: FR-005..FR-008 (rendering, wiring), FR-010, FR-011, FR-012, FR-013, FR-015, FR-016 (rendering), FR-017 (profiles), FR-018 (`--help`), NFR-001, NFR-002. Also proves SC-001..SC-003 and the C-003 exit changes (cited, not mapped). Subtasks T012-T018. Prompt: [tasks/WP03-profile-findings-and-cli.md](tasks/WP03-profile-findings-and-cli.md). Size: 7 subtasks, large (the review-heavy WP).

## WP04 — Documentation

CHANGELOG, two guides, taxonomy §7.2 and the two report fixtures that pin its `rubricSha256`. Model: sonnet. **Dependencies**: WP03. Owned: `CHANGELOG.md`, `docs/guides/spec-kitty-conformance.md`, `site/src/content/docs/guides/spec-kitty-conformance.md`, `docs/rubric/spec-kitty-profile-taxonomy.md`, `fixtures/report/skprofile.json`, `fixtures/report/merged/stack.json`. Requirements: FR-018. Subtasks T019-T022. Prompt: [tasks/WP04-documentation.md](tasks/WP04-documentation.md). Size: 4 subtasks, small.

## Lane graph

```mermaid
flowchart LR
  WP01 --> WP02 --> WP03 --> WP04
```

Strictly serial: each WP builds on the previous one's code (WP02 calls WP01's classes; WP03 wires both; WP04 quotes WP03's final help text).

## Windows baseline and Linux-only gates

- **Windows baseline (WP01 T001, before any edit).** On the unmodified WP01 lane (source identical to `origin/dev` 415bda9; only `kitty-specs/` differs), run through the heavy lock: `vitest run tests/skprofile tests/report tests/repo tests/scripts`, `typecheck`, `typecheck:tests`. Record pass counts and every failing test file and title (or `none`) in the WP01 log. Expected: all `tests/skprofile` pass; about 50 failures across `tests/report`, `tests/repo` and `tests/scripts` (symlink EPERM and path cases, e.g. merge-cli, diff-cli, merge-release, writer, repo/run, legacy-compatibility). Every later "green on Windows" means "no failure beyond this list", compared by test file and test title, never by file alone or by count. The orchestrator passes the recorded list into the WP02, WP03 and WP04 dispatch briefs.
- **Linux-only gates** (WSL one-script recipe or CI; see memory note "muster tests need Linux"): the full `test` suite (SC-003; Windows has about 67 baseline failures); `tests/report/legacy-compatibility.test.ts` (the re-pinned `skprofile-fail` rows, no other row moved); `tests/repo/run.test.ts` (the new C-003 pins); POSIX `chmod` unreadable variants (`skipIf(win32)`); UNC CLI values (skipped on win32). WP03's Linux run is part of its gate; the full suite on Linux is the accept-phase gate.

## Shared-file protocol

| File | Owner WP | Editor WP | Allowed edit |
|---|---|---|---|
| `src/cli/skprofile-diagnostics.ts` | WP03 | WP01 | WP01: exactly the expression `input[error.field]` in `describeSkProfileRunFailure` becomes `input[error.field] ?? ""` (TS2345 after the field union widens). Nothing else. Not in WP01 `owned_files` (an overlap would merge lanes); committed under Hand-back allowance A1. WP03 owns everything else, including deleting the helper copies WP01 moved. |
| `src/adapters/spec-kitty-profile/input-errors.ts` | WP01 | none | WP02 and WP03 only *call* what exists. A missing or wrong template is a stop-and-report (errata to WP01's text by the orchestrator), not an edit. |
| `src/adapters/spec-kitty-profile/schema.ts` | WP01 | none | WP01 renames the check closure's second parameter to `label` (no behaviour change). WP03 only changes what `index.ts` passes. |
| `src/cli/index.ts` | WP03 | none | `doSkProfileRun` body and JSDoc, the `--help` exit text, the existing `./skprofile-diagnostics.js` import line (in place, no new lines), L432 in place (PD-6). No line added above the `doSkProfileRun` JSDoc (PD-13). |
| `tests/repo/run.test.ts` | WP03 | none | Append only. `:395-417` unchanged. |
| `tests/report/fixtures/legacy-expected.json`, `tests/report/legacy-matrix.json` | WP03 | none | Only the `skprofile-fail` rows' `human`/`json` and `revision`/`productRevision` (PD-12). |
| `tests/skprofile/leak-helper.ts`, `boundary-guard.test.ts`, `src/cli/report/*`, `src/cli/repo-*.ts`, `src/core/**` | none | none | Read-only for the whole mission. |
| Any test file of another WP | its owner | none | A pin that turns red in another WP's file is a stop-and-report, not an edit (plan PD-12). |

## Hand-back points

1. **After every WP the implementer stops and reports.** Implementers never commit, merge, checkout, switch, stash, reset, rebase or push, and never write to GitHub (no issue, PR or comment). The orchestrator runs the write-scope check (`scopecheck.py`) and `keycheck.sh`, then commits.
2. **Allowance A1 (the only one).** The WP01 commit runs with `OC_ALLOW=src/cli/skprofile-diagnostics.ts`. Mandatory check first: `git -C <lane worktree> diff -U0 -- src/cli/skprofile-diagnostics.ts` shows one hunk, removed line containing `input[error.field])`, added line identical except `input[error.field] ?? "")`. Anything else is a stop.
3. **Red-first evidence goes in the WP log, not in committed files.** For each fix: the test, the failing assertion and why it is the right failure (wrong text, no throw, wrong reason), not an import or compile error. Per-describe red counts.
4. **No personal path in any WP log.** Write `<repo>`, `<tmp>`, `<home>` or `[absolute path]`, including in pasted vitest output and stack traces. `keycheck.sh` refuses `C:\Users\<name>`, `/c/Users/<name>`, `/home/<name>`.
5. **WP03 Linux run.** The orchestrator puts the WSL recipe (WP03 T018, with the details from the memory note "muster tests need Linux") into the WP03 brief; no personal path goes into committed files. The implementer runs it under the heavy lock, including the lane's untracked files, or reports that it could not and why; the orchestrator never accepts WP03 without a Linux run of `legacy-compatibility.test.ts` and `tests/repo`.
6. **Push, PR creation and branch deletion** wait for the operator's explicit go-ahead (`/ocelle-land`).

## Implement-phase orchestration rules

- **Merge order:** WP01 → WP02 → WP03 → WP04. Each lane is merged into the next only after its WP is approved.
- **Lane materialisation:** `spec-kitty agent action implement WPxx --agent claude` (or `claim.sh WPxx`) per WP; worktrees come from `lanes.json`. On Windows: normalise `kitty-specs/skprofile-manifest-hygiene-01MAC168/` to LF before every spec-kitty command (it rewrites CRLF), merge the planning commit and the dependency lanes into each fresh lane by hand if the claim does not, keep the coordination `status.json`. Check the claim output names every dependency lane as merged before dispatch.
- **`.kittify/config.yaml` is never staged.** It carries a deliberate local change (activation lists, BD-3, skip-worktree). Check `git ls-files -v .kittify/config.yaml` shows `S` before every spec-kitty command.
- **Key check:** `bash ~/.claude/skills/ocelle-implement/scripts/keycheck.sh <worktree>` on every orchestrator commit and again on each lane merge diff. spec-kitty's own auto-commits and forced lane commits bypass it: check them after the fact (status files have carried home paths before).
- **Heavy lock:** every build, typecheck and test run goes through `bash ~/.claude/skills/ocelle-implement/scripts/heavy.sh npx -y pnpm@10.27.0 <script>` (pnpm is not on PATH; never nest heavy.sh). One heavy job at a time, also under WSL.
- **No dependency change:** `package.json` and `pnpm-lock.yaml` must not change (NFR-003). `dist/` is untracked build output.
- **History fold:** at PR time, fold to one planning commit plus one commit per WP (5 commits), personal paths redacted from spec-kitty status files. PR title: `fix: report malformed skprofile manifest fields without local paths (#241)`.
- **Scratch cleanup:** delete every temporary repo copy, probe copy, WSL clone and build cache as soon as its run is finished and the results worth keeping are in the WP log. Check for junctions and symlinks before any recursive delete. Only delete copies made for this mission. Every subagent brief that creates copies repeats this rule.

## Model routing

| WP | Implementer | Profile | Reason |
|---|---|---|---|
| WP01 | sonnet | implementer-ivan | Pure code and table tests against a fixed contract |
| WP02 | sonnet | implementer-ivan | Two read sites and one finding check, contract-bound; `vi.mock` pattern exists (#236) |
| WP03 | opus | implementer-ivan | Leak surface across adapter and CLI, run order, legacy corpus, citations, Linux run |
| WP04 | sonnet | implementer-ivan | Four sentences of docs and two fixture hashes |

Every WP review is an independent Opus reviewer (`reviewer-renata`) that re-runs the gate and the red-first proof itself. Never Fable.

## Operator steps (not WPs)

1. Approve push and PR creation when `/ocelle-land` asks (PR targets `dev`).
2. **Merge only after release PR #203 has landed** (BD-2); the release checks need one fixed candidate commit on `dev`.
3. No settings, secrets or runners are needed.

## Rulings

1. **Cut is the plan's.** WP01..WP04, owned files and gates as in plan.md "Work packages"; no IC layer.
2. **Orchestrator-only commits.** Implementers stop and report (Hand-back 1).
3. **One allowance.** `src/cli/skprofile-diagnostics.ts` is listed only in WP03 `owned_files`; WP01's single expression edit goes through allowance A1. No other cross-WP edit is allowed.
4. **Validator constraints.** `owned_files` carries no `kitty-specs/` path; new files are in `create_intent`; `authoritative_surface` is a prefix of an `owned_files` entry.
5. **Requirement refs.** Registered with `map-requirements`: FR and NFR ids only; SC, C and BD ids are cited in WP bodies.
6. **The `schema.ts` closure rename** (data-model §4) is done by WP01, the file's owner; it is a parameter rename only, so WP01 changes no finding text and the legacy corpus does not move before WP03.
7. **Fallback tokens versus the leak helper** (plan PD-4, research R8): `leak-helper.ts` is unchanged; L16 tests assert the exact line plus `assertNoPathLeak`; input-error tests keep `assertNoRawErrorText`.
8. **Citations.** WP03 runs `node scripts/check-rubric-citations.mjs` and `tests/scripts`; it owns `docs/rubric/a2a-card-input.md` for the one `src/cli/index.ts:3549` re-point. If `docs/rubric/recorded-gaps.md` moves (it should not: its citations sit above L2863), stop and report.
