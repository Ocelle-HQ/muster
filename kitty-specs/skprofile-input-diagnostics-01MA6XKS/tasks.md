# Tasks — skprofile-input-diagnostics (M54, muster#236)

Mission: `skprofile-input-diagnostics-01MA6XKS` | Branch: `fix/236-skprofile-input-diagnostics` (base `origin/dev` 2208901; the PR targets `dev`, BD-2) | Plan R6 PASS ([reviews/plan.squad.md](reviews/plan.squad.md)).

Six work packages from IC-01..IC-04 (plan.md). IC-04 is split: its repo-mode pin has no dependency and becomes WP03 (green before and after the CLI change); its docs and help part joins the closing verification in WP06.

## Subtask index (reference only; completion is event-sourced via `spec-kitty agent tasks mark-status`)

| ID | Description | WP | Parallel |
|---|---|---|---|
| T001 | Skeleton `input-errors.ts` and a pass-through `checkSkProfileManifestInput` (red base) | WP01 | |
| T002 | `manifest-input.test.ts`: red per case (shape, order, no-echo, pass plants, templates, `classifyFsError` table) | WP01 | |
| T003 | Implement `checkSkProfileManifestInput` and its JSDoc | WP01 | |
| T004 | Error classes, vocabularies and all message templates | WP01 | |
| T005 | `classifyFsError` plus its errno × site table test | WP01 | |
| T006 | Green run, order plant (`SK_PROFILE_PATH_FIELDS` vs resolve order, observed through a recording Proxy), typechecks | WP01 | |
| T007 | `unavailable-paths.test.ts` red on real temp dirs (absent, wrong kind, digest, no-leak) | WP02 | |
| T008 | `schema.ts`: typed UNAVAILABLE and DIGEST errors | WP02 | |
| T009 | `profile.ts` `loadProfileSet`: typed `profilesDir` error | WP02 | [P] |
| T010 | `references.ts`: `assertDoctrineRootExists` and `walkRecursive` typed errors | WP02 | [P] |
| T011 | `unreadable-adapter.test.ts` (own `vi.mock("node:fs")` EACCES injection) | WP02 | |
| T012 | Deliberate pin updates: `references.test.ts:157`, `cli.test.ts:290-291` (PD-11) | WP02 | |
| T013 | Plants: precedence, NUL byte, missing subtree, clean `examples/skprofile` deep-equal | WP02 | |
| T014 | Baseline the repo-mode skprofile tests (green on the base) | WP03 | |
| T015 | SC-006 pin: absent `skprofile.doctrineRoot` in repo mode | WP03 | |
| T016 | Whitespace-only `doctrineRoot` pin (capture fails first) | WP03 | |
| T017 | Guard-the-guard: break the expected text locally, see red, revert (log only) | WP03 | |
| T018 | `skprofile-diagnostics.ts`: `displayManifestPath`, `describeSkProfileRunFailure` | WP04 | |
| T019 | `displayManifestPath` unit block in `input-diagnostics-cli.test.ts` (PD-14 quote plants shown to fail on a naive fold, PD-13 residuals, control chars) | WP04 | |
| T020 | `doSkProfileRun` wiring (PD-5) and its stale JSDoc | WP04 | |
| T021 | Leak helper plus the in-process SC-001/002/003/005 matrix (`input-diagnostics-cli.test.ts`) | WP04 | |
| T022 | `unreadable-cli.test.ts` (own `vi.mock`, in-process `runCli`) | WP04 | [P] |
| T023 | Unchanged-behaviour pins and the labelled optional-field residual | WP04 | |
| T024 | Subprocess tests (one INVALID, one UNAVAILABLE; cwd cleanup in `finally`) | WP05 | |
| T025 | Adapter → `src/cli` module-specifier guard with guard-the-guard plants | WP05 | |
| T026 | `input-errors.ts` has no imports; `static.ts` adapter import stays `import type` | WP05 | |
| T027 | CHANGELOG `### Fixed` bullet | WP06 | [P] |
| T028 | Guide sentences in the site and docs `spec-kitty-conformance.md` | WP06 | [P] |
| T029 | `--help` exit-code line | WP06 | [P] |
| T030 | Mission gate: build, typecheck, typecheck:tests, full suite on Linux/WSL, site build | WP06 | |
| T031 | Packaged-CLI repro (quickstart §1) and the Windows `tests/skprofile` run, recorded in the WP log | WP06 | |

## WP01 — Adapter input contract (IC-01)

The pure pre-check, the error vocabulary, all message templates and `classifyFsError`. Model: sonnet. Deps: none. Owned: `src/adapters/spec-kitty-profile/{input-errors,manifest}.ts`; `tests/skprofile/manifest-input.test.ts`. Requirements: FR-001, FR-002, FR-004 (classifier), FR-007, FR-008, FR-010, FR-013 (shape order), NFR-001, NFR-003. Subtasks T001–T006. Prompt: [tasks/WP01-adapter-input-contract.md](tasks/WP01-adapter-input-contract.md).

## WP02 — Adapter unavailable-path classification (IC-02)

Typed, path-free UNAVAILABLE and DIGEST errors at the four existing availability sites, plus the two deliberate pin updates. Model: opus. Deps: WP01. Owned: `src/adapters/spec-kitty-profile/{schema,profile,references}.ts`; `tests/skprofile/{unavailable-paths,unreadable-adapter,references,cli}.test.ts`. Requirements: FR-003 (no errno text), FR-004, FR-005 (adapter side), FR-009, FR-013 (adapter order), NFR-003. Subtasks T007–T013. Prompt: [tasks/WP02-adapter-unavailable-classification.md](tasks/WP02-adapter-unavailable-classification.md).

## WP03 — Repo-mode pin (IC-04, pin part)

Characterise repo mode before the CLI change. Model: sonnet. Deps: none. Owned: `tests/repo/run.test.ts`. Requirements: FR-011, SC-006. Subtasks T014–T017. Prompt: [tasks/WP03-repo-mode-pin.md](tasks/WP03-repo-mode-pin.md).

## WP04 — CLI rendering and transport (IC-03, wiring)

The fold, the renderer, the `doSkProfileRun` wiring and the in-process matrix. Model: opus. Deps: WP01, WP02. Owned: `src/cli/{skprofile-diagnostics,index}.ts` (`doSkProfileRun` region); `tests/skprofile/{input-diagnostics-cli,unreadable-cli}.test.ts`; `tests/skprofile/leak-helper.ts`. Requirements: FR-001, FR-002, FR-003, FR-004, FR-005, FR-006, FR-008, FR-010, FR-012, NFR-001. Subtasks T018–T023; work order T018, T019 (green, characterisation), T021/T022 (red), T020, then green. Prompt: [tasks/WP04-cli-rendering-and-transport.md](tasks/WP04-cli-rendering-and-transport.md).

## WP05 — CLI process and boundary guards (IC-03, split hint)

Subprocess proof and the import-direction guard. Model: opus. Deps: WP04. Owned: `tests/skprofile/{input-diagnostics-process,boundary-guard}.test.ts`. Requirements: SC-003, NFR-002. Subtasks T024–T026. Prompt: [tasks/WP05-cli-process-and-boundary-guards.md](tasks/WP05-cli-process-and-boundary-guards.md).

## WP06 — Documentation, help and mission gate (IC-04, docs part)

CHANGELOG, two guide pages, the `--help` line, and the full verification. Model: sonnet. Deps: WP03, WP04, WP05. Owned: `CHANGELOG.md`; the two `spec-kitty-conformance.md` pages. Also edits `src/cli/index.ts` (the `--help` string only) under the recorded allowance (Hand-back point 1). Requirements: FR-009, FR-011, C-003, C-005 (documented), SC-003, SC-004. Subtasks T027–T031. Prompt: [tasks/WP06-docs-help-and-mission-gate.md](tasks/WP06-docs-help-and-mission-gate.md).

## Lane graph

```mermaid
flowchart LR
  WP01 --> WP02 --> WP04 --> WP05 --> WP06
  WP03 --> WP06
```

finalize-tasks computed six lanes, one per WP (lane-a WP01, lane-b WP02, lane-c WP03, lane-d WP04, lane-e WP05, lane-f WP06). Each dependent lane branches from its dependencies' work, so the chain is serial and only WP03 can run alongside it. The merge order below is what matters.

IC → WP map (the IC-03 split moved files; plan.md's file tree is amended to match): IC-01 = WP01. IC-02 = WP02. IC-03 = WP04 (`skprofile-diagnostics.ts`, `doSkProfileRun`, `input-diagnostics-cli.test.ts` incl. the `displayManifestPath` unit block, `unreadable-cli.test.ts`, `leak-helper.ts`) + WP05 (`input-diagnostics-process.test.ts`, `boundary-guard.test.ts`). IC-04 = WP03 (repo-mode pins) + WP06 (CHANGELOG, guides, `--help`, mission gate). For the residual list, WP04 T019 is authoritative (a superset of plan PD-13 and the IC-03 residuals).

## Shared-file protocol

| File | Owner WP | Editor WP | Allowed edit |
|---|---|---|---|
| `src/cli/index.ts` | WP04 | WP06 | WP04: the `doSkProfileRun` body, its imports and its stale JSDoc (plan L2830-2866). WP06: the `--help` exit-code line 2 string only (L3360-3361 at the base; WP04 shifts it, so identify it by content). Disjoint regions. WP04 (lane-d) and WP06 (lane-f) are separate lanes: `claim.sh WP06` merges lane-c, lane-d and lane-e (and transitively lane-a and lane-b) into lane-f before WP06 starts, so WP06 edits the file on top of WP04's change. The path is deliberately not in WP06 `owned_files` (finalize-tasks would then put WP04 and WP06 in one lane), so the WP06 commit uses the recorded allowance in Hand-back point 1. |
| `tests/skprofile/cli.test.ts` | WP02 | none | Lines 290-291 only (PD-11 item 2). Everything else stays read-only and green (SC-004). |
| `tests/skprofile/references.test.ts` | WP02 | none | The single assertion statement at :157 only; it may grow into a short block (PD-11 item 1). |
| `tests/repo/run.test.ts` | WP03 | none | Append the two pins. WP06 only runs it. |
| `src/adapters/spec-kitty-profile/input-errors.ts` | WP01 | WP02 | WP02 may only *call* what exists. If a template or the classifier needs a change, stop and hand back to WP01 (a recorded errata), do not edit. |
| `CHANGELOG.md` | WP06 | none | One `### Fixed` bullet under `## Unreleased`. |
| `src/cli/report/static.ts`, `src/cli/repo-inputs.ts`, `src/cli/repo-run.ts` | none | none | Read-only for the whole mission (FR-011, PD-3). |

## Hand-back points

1. After every WP: the agent stops and reports. The orchestrator runs the write-scope check and `keycheck.sh`, then commits. Agents never commit, merge, stash, reset, checkout or push. Recorded allowance (the only one in this mission): the WP06 commit runs `OC_ALLOW=src/cli/index.ts bash ~/.claude/skills/ocelle-implement/scripts/to-review.sh WP06 …`. Before that, a mandatory check (the allowance covers the whole file and `to-review.sh` stages with `git add -A`, so this check is the only guard): `git -C <lane-f worktree> diff -U0 -- src/cli/index.ts` must show exactly one hunk, whose removed lines are only the two string pieces beginning `"  2  manifest (or projectionManifestPath)` and `"is declared but structurally missing"`, and whose added lines are only the T029 replacement pieces. Do not check by line number; WP04 moves the line. No other WP gets an allowance; a scope failure anywhere else is a stop.
2. WP01/WP02/WP04 red-first records go in each WP log (per-case red counts), not in committed files. The characterisation of `resolveSkProfileManifestPaths` stays uncommitted (plan IC-01). No WP log may contain a personal path: the key check runs on the task-log commit (`to-review.sh`), after the lane commit, and refuses `C:\Users\<name>`, `/c/Users/<name>` and `/home/<name>`. Write `<repo>`, `<tmp>`, `<home>` or `[absolute path]` instead, including in pasted vitest output and stack traces.
3. WP03's guard-the-guard step edits an expectation locally and reverts it. The orchestrator confirms the diff is clean before committing.
4. WP06 T030/T031: the Windows `pnpm vitest run tests/skprofile` run is a manual step recorded in the WP log, not a CI gate. WSL has no Node, so the Linux run uses the one-script recipe written out in WP06 T030 (a script file run with `wsl bash`, a local clone of the lane-f branch plus the uncommitted WP06 patch, never the remote), through `heavy.sh`.
5. Push, PR creation and branch deletion wait for the operator's explicit go-ahead (`/ocelle-land`).

## Implement-phase orchestration rules

- **Merge order:** WP01 → WP02 → WP04 → WP05 → WP06 (each lane merged after its dependencies); WP03 (lane-c) merged before WP06. `claim.sh WP06` performs that merge: it merges every transitive dependency lane (lane-a … lane-e) into lane-f, but prints `skip lane-x (no branch …)` and continues when a lane branch is missing. Before dispatching WP06 the orchestrator checks that the claim output lists `merged lane-c`, `merged lane-d` and `merged lane-e`. T030's full suite is the post-merge `tests/repo` re-run; the WP06 log names the two WP03 test titles as passed.
- **Lane materialisation:** `spec-kitty agent action implement WPxx --agent claude` per WP; worktrees come from `lanes.json`. Re-check `git ls-files -v .kittify/config.yaml` shows `S` (skip-worktree) before every spec-kitty command, and never stage that file.
- **Key check at merge:** run `keycheck.sh` on every orchestrator commit and again on the lane merge diff. spec-kitty auto-commits bypass it, so check them after the fact.
- **Regenerate, not merge:** no generated file is edited by hand. `dist/` is a build output and untracked. If a lockfile ever changes, stop: this mission adds no dependency.
- **History fold:** at PR time, fold the branch history into reviewable commits (the a40d28a home-style example path is rewritten by the fold). Title: `fix: report invalid and unavailable skprofile manifest paths (#236)`.
- **Heavy runs:** every build and full test goes through `bash ~/.claude/skills/ocelle-implement/scripts/heavy.sh`.
- **Scratch copies:** delete any temporary repo copy or build cache when its run finishes (global CLAUDE.md). The brief of every subagent that creates copies repeats this rule.

## Model routing

| WP | Implementer | Profile | Reason |
|---|---|---|---|
| WP01 | sonnet | implementer-ivan | Well-specified, pure code with table tests |
| WP02 | opus | implementer-ivan | Errno classification across four sites, a shared walker, `vi.mock` hygiene, pin updates |
| WP03 | sonnet | implementer-ivan | Characterisation tests only |
| WP04 | opus | implementer-ivan | Fold and leak guard (security-adjacent), call order, transport |
| WP05 | opus | implementer-ivan | Import-direction guard with guard-the-guard plants |
| WP06 | sonnet | implementer-ivan | Docs, help line, verification runs |

Every WP review is an independent Opus reviewer (`reviewer-renata`) that re-runs the proofs itself. Never Fable.

## Operator steps (not WPs)

1. File **one follow-up issue** for the deferred scope (BD-5, BD-6): `cases` and `schemaSha` hygiene, the manifest-read message's absolute path, the optional-field absolute-path leak in `projectionManifestPath`/`activationConfigPath` missing-file messages (BD-6), and the optional-field `null`/number TypeError (C-001). No WP waits for it.
2. File the **dev-breakage issue** for the activation lists that fba69cc removed from `.kittify/config.yaml` (BD-3).
3. Confirm push and PR creation when `/ocelle-land` asks.

No settings, secrets or runners are needed. There is no post-merge WP: the follow-ups above are documented follow-ups, not part of the accept gate.

## Rulings

1. **Orchestrator-only commits.** Agents never commit, merge or push; the orchestrator commits each WP after the scope and key checks.
2. **Validator constraints.** `owned_files` carries no `kitty-specs/` path. New files are listed in `create_intent`. `authoritative_surface` is a prefix of an `owned_files` entry.
3. **IC-03 split (plan split hint).** The subprocess and boundary-guard tests move from `input-diagnostics-cli.test.ts` into two new files (`input-diagnostics-process.test.ts`, `boundary-guard.test.ts`) so WP04 stays reviewable. The leak helper lives in `tests/skprofile/leak-helper.ts`, shared by both WPs, owned by WP04. The assertions and plants are the plan's, unchanged.
4. **R5 carry-overs from the post-plan squad.** n1/n2/n3: folded into the contract residuals and PD-13 now (errata in this commit) and into WP04's plants (T019). n4: WP05's scan lists side-effect `import "…"`. n5: WP04's region is `L2830-2866` plus the import lines it needs. n6: WP bodies qualify citations as `src/adapters/spec-kitty-profile/index.ts` (`validateManifest` :172, `checkReferences` :133), `src/cli/report/privacy.ts`, `src/cli/repo-run.ts:33-34`. n7: WP05 removes its temporary cwd in `finally`.
5. **FR-only requirement refs.** Frontmatter `requirement_refs` lists FR ids and NFR ids that exist in spec.md; SC, C and BD references are cited in WP bodies.
6. **Coordination-topology lane guard (implement phase).** The mission runs in coord topology, so spec-kitty's lane guard ("kitty-specs/ changes are not allowed on lane branches") flags the coordination bookkeeping every lane inherits (`status.events.jsonl`, `status.json`, `acceptance-matrix.json`, `issue-matrix.json`). `move-task` to `for_review` and `approved` therefore ran with `--force`, after checking that the lane's only non-bookkeeping change was the WP's owned files. `scopecheck.py` still gated every commit.
7. **Second allowance: `docs/rubric/recorded-gaps.md`.** It cites `src/cli/index.ts` line numbers, and `check-rubric-citations` is a merge-blocking gate (`tests/scripts`). WP04's three added import lines moved all five citations by +3. Fixed in lane-f as its own commit (attributed to WP04 in the history fold). Lesson: a WP that edits `src/cli/index.ts` must run `tests/scripts` and own that file.
8. **Third allowance (operator-chosen): the C-004 test timeout.** `tests/scripts/check-rubric-citations.test.ts`, "produces byte-identical stdout across repeated runs and across working directories (C-004)" gets a 30 s timeout. It failed with a 5 s `TestTimeoutError` under full-suite load on Linux, on the planning base too. Test-only, its own lane-f commit.
9. **Windows claim recipe.** spec-kitty rewrites the mission files with CRLF on every claim (CR-CR-LF after repeats, which its auto-commit then stored; restored in a759790). Normalise the mission directory to LF before each spec-kitty command, register the merge drivers once (`.git/config`), and merge the planning commit and dependency lanes into each fresh lane by hand, keeping the coordination `status.json`.
10. **Pre-merge squad decisions.** DM-01MA8AN176YJHRRG4H6ETKSK9G (BD-6): the optional-field absolute-path leak is documented and deferred, not fixed. DM-01MA8AN7QQ6A0XQW7S3TJQM2XH: the real-corpus sibling test in `check-rubric-citations.test.ts` keeps the default timeout. Record: [reviews/pr.squad.md](reviews/pr.squad.md).
11. **Personal paths in spec-kitty state.** The forced lane commits and spec-kitty's `feedback_path` / `record_path` fields wrote 13 absolute home-directory paths into `status.events.jsonl` (7) and `status.json` (6). They are redacted to repo-relative paths in the history fold only (scripted replacement, exact counts asserted); nothing is pushed before that.
