# M42 post-plan squad — brief

Mission: `cli-output-accuracy-01M9PG3J` (issue Ocelle-HQ/muster#210, M42 of release programme #204).
Clone: `~/ocelle-hq/muster-cli-output-accuracy`, branch `feat/cli-output-accuracy` (cut from dev@cbdfb18 + planning commits; HEAD carries plan.md @ `008f94d`).
Artifacts under review: `kitty-specs/cli-output-accuracy-01M9PG3J/plan.md` (read the whole file), with `research.md` and `spec.md` as context. The post-spec squad record is `reviews/spec.squad.md`; raw ledgers `reviews/squad/R2-merged.md` + `R3-refuted.md`.

## Binding decisions (flag wrong statements or gaps, never relitigate a decision)

- **BD-001**: wave 2 starts before the release gate; gating deferred to landing.
- **BD-002**: OQ-5 = (b) keep running, fix attribution; no FR-009 design change; exit 1 kept.
- **BD-003**: regenerate the legacy corpus rows under BD-002's attribution + bump the matrix revision, on top of M40 #217's wording (C-005).
- **BD-004**: attribution scoped to connection-class failures only (unreachable/fetch-throw); HTTP-status keeps current wording; plan adds the typed client error.
- **BD-005**: `[CONTROL-HELD]` dropped; controls-count vocabulary + docs suffice.
- **Plan-resolved decisions** (the plan binds these per the spec squad's lens recommendations — check them for correctness/gaps, they are NOT owner decisions): DQ-1 mechanism (a) typed core error + CLI ExecutionError wrap with the exact line format; FR-002 path form = given path quoted, redactor untouched; DQ-2 option (a) `all 2 probe(s) passed`; FR-004 quantifier = every run of every probe in the case; `measurement.verdict` stays `baseline-invalid`; rubric no version bump (attribution-only); IC-06 landing-time decision rule (regenerate iff #217 merged, else hand-edit; never regenerate without #217); doc surface = new `docs/guides/discrimination-controls.md`; zero-control omission mandatory.

## Rules

- Read-only on the repo: no edits, no commits, no git state mutation. Reading git history (`git log`, `git show`, `git diff`) is fine.
- Write ONLY your own findings file: `/tmp/ocelle-m42-plan-squad/R1-Ln.md` (Ln = your lens number).
- Findings format: each finding gets a severity sev1 (nit) … sev5 (blocker), `file:line` evidence verified on the branch, and a proposed fix. Mark each FIND / DECISION / REJ-candidate.
- Cite the plan's IC ids and the spec's FR/SC/BD ids you are reviewing against.
- Every file:line anchor you rely on must be re-opened on the branch this round (the plan was written from the spec squad's anchors; verify they still hold and that the plan's own anchors are exact).

## Lenses

- **L1 — feasibility** (profile: reviewer-renata). Question: can IC-01…IC-06 each be implemented as specified at the cited sites? Verify every anchor in plan.md + research.md on the branch. Check the hidden couplings the plan names: the `runBehavioralCases` return extension and `buildSummary` seam (IC-03); the typed client error seam in `src/core/behavioral/client.ts:288-305` and the flattening seam `memory-utilization/index.ts:204-207` (IC-04); the `ExecutionError` CLI-only constraint and `doCtsRun` catch (IC-01); the corpus parity gates `legacy-compatibility.test.ts:18/:31/:33-41` and the `capture-legacy.ts` reversion hazard (IC-06). Is any IC as written unsatisfiable at its cited sites?
- **L2 — blast radius** (profile: paula-patterns). Question: which existing tests/fixtures pin the strings or shapes each IC changes, and does the plan's pin set cover them? Cross-check: `legacy-expected.json` rows the plan names (:127/:132 untouched, :135-142, :347/:357 churning), `tests/skills/cli.test.ts:211/:687/:718`, `tests/repo/config.test.ts:27/:32`, `tests/unit/cli.test.ts:392-397/:504-544`, `binding-static-sources.test.ts:56-68`, help-text pins `:295-306`. Cross-mission collisions: M40 draft PR #217 (corpus + `src/cli/index.ts` deprecation region), M44 #212 (disjoint regions — verify the plan's region claims), M43 #211 (not started), #154 WP3. Does any IC step on another mission's files or change a pinned surface another mission relies on?
- **L3 — traceability** (profile: lexical-larry). Question: plan ↔ spec ↔ issue #210 fidelity. Is every FR/SC/BD dispositioned in the Carried-to-plan table? Is the table complete against the R2/R3 ledgers (all 20 entries + note corrections + N1/N2/N3)? Does anything in the plan exceed the spec's scope? Are the Phase 0 probes (P1/P2) the right risky assumptions, with usable stop conditions? Does the plan contradict any bound decision (e.g. BD-004 scoping, BD-005 no-mechanism)?
- **L4 — design** (profile: designer-dagmar). Question: is the IC decomposition sound — split hints, dependency edges (IC-04 → IC-05 wording; IC-06 last), file ownership (shared `src/cli/index.ts` regions, shared corpus)? Are the seams right (typed error in core vs wrap in CLI; summary logic in adapter vs CLI; helper placement)? Are the plan-resolved decisions coherent with each other (e.g. quantifier vs guard firing per case; corpus decision rule vs NFR-004 offline)? Any gap the tasks phase would trip on?