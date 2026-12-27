# Tasks — cli-recording-diagnostics (M49, muster#228)

Mission: `cli-recording-diagnostics-01M9ZMJC` | Branch: `feat/cli-recording-diagnostics` | Topology: WP01/WP02 independent; WP03 independent of both; WP04 after WP03 (documents the landed behaviour). Plan R6 PASS; carried squad items honoured (R-03: skills/sop zero-eligible tests join WP03; IC-01 keep-redactor-drop-fold + env-clearing; E-3 sibling list includes `repo-run.ts:150`; CHANGELOG under empty `## Unreleased`; WP04 surfaces additive).

## WP01 — Config diagnostics (FR-001)

Name the given config path on the run-action stderr line. Model: sonnet. Deps: —. Owned: `src/cli/repo-run.ts`; `tests/repo/run.test.ts`. Prompt: [tasks/WP01-config-path-diagnostics.md](tasks/WP01-config-path-diagnostics.md).

## WP02 — Policy diagnostics (FR-002)

Label missing/invalid `--baseline`/`--waivers` inputs at the `loadFindingPolicy` seam. Model: sonnet. Deps: —. Owned: `src/cli/report/policy-options.ts`; `tests/report/finding-policy-cli.test.ts`. Prompt: [tasks/WP02-policy-input-labelling.md](tasks/WP02-policy-input-labelling.md).

## WP03 — Record gate (FR-003)

BD-004 publish-skip + five-seam no-eligible diagnostic + E-6 pin updates. Model: opus. Deps: —. Owned: `src/cli/{memory-cassette,sop-crosslayer-cassette,index}.ts`; `tests/cassette/{memory,heartbeat,crosslayer,skills,sop}.test.ts`. Prompt: [tasks/WP03-record-gate-no-eligible-diagnostic.md](tasks/WP03-record-gate-no-eligible-diagnostic.md).

## WP04 — Guidance (FR-004)

`--record` help texts, five doc surfaces, CHANGELOG entry. Model: sonnet. Deps: WP03. Owned: `src/cli/{skill-heartbeat-cassette,memory-cassette,index}.ts` (regions only); 5 docs; `CHANGELOG.md`. Prompt: [tasks/WP04-recording-guidance.md](tasks/WP04-recording-guidance.md).

Shared-region protocol (multi-editor files, disjoint regions): `src/cli/index.ts` — WP03 owns IC-04 seam regions + module-level helper; WP04 owns behave help `:2994-3004` only. `src/cli/memory-cassette.ts` — WP03 owns `finish` guard `:547-548` + recorded-presence accessor; WP04 owns `--record` help `:30` only. WP04 lands after WP03.

## Rulings

1. **Orchestrator-only commits** — agents never commit/merge/push; the orchestrator commits each WP after scope + key checks.
2. **Validator constraints** — `owned_files` must not contain any `kitty-specs/` path (INVALID_WP_OWNED_FILES_KITTY_SPECS); evidence/research outputs belong in `create_intent` + `authoritative_surface`, and a pure-evidence WP would carry `owned_files: []` (no such WP in this mission — all four are code/doc WPs). `authoritative_surface` is a prefix of an owned_files entry.
3. **Squad deviation** — the standing Opus seat routing was unavailable in the plan squad; seats ran as omp/task agents (recorded in `reviews/plan.squad.md`). Model routing here follows the Ocelle table (sonnet/sonnet/opus/sonnet per WP) as written.
4. **FR-only requirement_refs** — frontmatter `requirement_refs` lists only FR ids (FR-001..FR-004, one per WP per the plan's IC↔FR mapping); NFR/C/SC/BD/E references are cited in the WP bodies, not in the refs list.

5. **WP02 test file already exists (L3-F8 refuted)** — `tests/report/finding-policy-cli.test.ts` exists and is tracked at HEAD (added in `8f6b0e9` "test(report): restore three coverage guarantees dropped by the staging migration"); WP02's red phase ADDS tests to the existing file rather than creating it.
6. **WP04 stop-condition release (recorded-gaps.md anchors)** — WP03's +10-line `src/cli/index.ts` insertion (77f9f13, lane-c) shifted the code anchors cited by `docs/rubric/recorded-gaps.md` (RG-007 :88 → index.ts:1910-1914/:2470/:2610; RG-010 :118 → :2098), reddening the two script-gate suites on lane-c. The drift is pre-existing at lane-c HEAD and not a WP04 regression; `recorded-gaps.md` is in no WP's `owned_files`. Orchestrator authorized the four anchor updates (:1910-1914→:1918-1922, :2470→:2479, :2610→:2620, :2098→:2106) as a recorded out-of-map edit inside the WP04 commit, anchors only, full suite re-run green before review.
7. **R-8 — Pre-merge fix round (squad R1-L3/R1-L4/R2/R3, 2026-12-17)** — Artifact hygiene + two sev2 fixes on the feat branch post-consolidation (no agent commit per Ruling 1; orchestrator lands).
   - **issue-matrix.md Gate-4 vocabulary (R1-L4 F-1 / R2 #1, sev4)**: the allow-list is `fixed | verified-already-fixed | deferred-with-followup | in-mission`; `not-applicable` is outside it, and an `in-mission` row surviving to mission `done` is a hard fail. Mapping: #228 → `fixed` (mission source issue; WP01-WP04 landed, reviews approved); #211/#212 → `verified-already-fixed` (issues CLOSED by their sibling missions; this mission preserves K1/K2, pins byte-identical); #203/#204/#226/#227 → `deferred-with-followup` (context/programme references, not fixes; each evidence cell names its follow-up handle per Gate-4 — BD-002 sequencing for #203, programme tracking #204, sibling wave-1 missions M47/M48 for #226/#227). Titles kept; footer vocabulary unchanged.
   - **F2 disposition (R1-L3 F2, sev2)**: the baseline UTF-8 decode moves inside `labelParse` (`policy-options.ts`), mirroring the waivers side, so a corrupt-encoding `--baseline` names the option; pin test added to `tests/report/finding-policy-cli.test.ts`. `readFile` I/O failures stay unlabelled on both sides (symmetric; outside DQ-2's recorded scope).
   - **F1 disposition (R1-L3 F1, sev2)**: the shared `--record` help sentence (`memory-cassette.ts:30`, registered for memory/memory-utilization/crosslayer/sop) is reworded to scope the stderr-diagnostic promise to the three diagnosing commands and state memory-utilization's actual behaviour (empty manifest rejected as a usage error before recording — the E-13 exclusion). No test pins the help sentence (tests/cassette pins cover the runtime diagnostic string), so no pin conflict; the heartbeat help is accurate for its two surfaces and stays.

8. **R-9 — Landing pass (second-opinion squad, 2026-12-17)** — Correctness and fail-closed/boundary lenses over the integrated diff at `9e60181`: no sev4/sev5; gates green on both. Dispositions:
   - **`proof_type: "mixed"` (boundary sev2-1)**: outside the documented enumeration in `acceptance-matrix.json`; the enumeration is expanded here to admit `mixed` where one criterion half is pin-covered and the other review-verified, and no automated test exists for the guidance half. Sole occurrence; the matrix validator does not reject it.
   - **Budget-interruption misattribution (boundary sev2-2)**: evaluated and ruled effectively unreachable — interruption is budget-only and `start` pushes before chat; recorded, no code change.
   - **POSIX `basename` on Windows paths (boundary sev3)**: the fold still collapses the path so the option name survives; identifier-only loss, no regression. Recorded, no code change.
   - **Historical gate count 3336 in evidence (boundary sev1)**: correct as a historical citation of the WP04 mission gate; HEAD count is 3345 after the R-8 pin test. Kept as-is.
   - **Crosslayer `--static-only --record` bypasses the diagnostic seam (correctness sev2)**: pre-existing and unpinned; outside this mission's acceptance scope. Filed as a follow-up issue; see the handle in the PR body.
   - **Redundant `flags.baseline/waivers === undefined` guards (correctness sev1)**: kept; removing them is a behaviour-neutral cleanup outside this mission's scope.
   - **CHANGELOG rebase conflict with merged #229**: resolved on the rebase onto dev by keeping both entries in chronological order; no content change beyond ordering.

## Hand-back points

- Full offline suite (`pnpm test`) + `pnpm typecheck` + `pnpm typecheck:tests` = mission gate, run at WP04 (last code WP), NFR-001/SC-005.
- Merge order per BD-002: wave 1 (#226/#227) resolves on dev first; this mission merges after wave 1, before v2.0.0, never gates PR #203.