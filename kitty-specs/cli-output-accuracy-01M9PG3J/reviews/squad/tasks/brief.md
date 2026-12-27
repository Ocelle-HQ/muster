# M42 post-tasks squad — brief

Mission: `cli-output-accuracy-01M9PG3J` (issue Ocelle-HQ/muster#210, M42 of release programme #204).
Clone: `~/ocelle-hq/muster-cli-output-accuracy`, branch `feat/cli-output-accuracy` (HEAD `5b44a0e`
= finalize-tasks commit on top of the R6-PASS plan `efa62e1`).
Artifacts under review: `kitty-specs/cli-output-accuracy-01M9PG3J/tasks.md` + `tasks/WP01-…`…`WP06-…`
(read the whole files), with `plan.md`, `spec.md` and `research.md` as context. The post-plan squad
record is `reviews/squad/plan/` (R1–R6, R6 PASS at `efa62e1`).

## Binding decisions (flag wrong statements or gaps, never relitigate a decision)

- **BD-001**: wave 2 starts before the release gate; gating deferred to landing.
- **BD-002**: OQ-5 = (b) keep running, fix attribution; no FR-009 design change; exit 1 kept.
- **BD-003**: regenerate the legacy corpus rows under BD-002's attribution + bump the matrix revision, on top of M40 #217's wording (C-005).
- **BD-004**: attribution scoped to connection-class failures only (unreachable/fetch-throw); HTTP-status keeps current wording; plan adds the typed client error.
- **BD-005**: `[CONTROL-HELD]` dropped; controls-count vocabulary + docs suffice.
- **Plan-resolved decisions** (bound in plan.md — check the tasks carry them, they are NOT owner decisions): DQ-1 mechanism (a) typed core error + CLI ExecutionError wrap; FR-002 path form = given path quoted, redactor untouched; DQ-2 option (a) `all 2 probe(s) passed` + mixed variant; FR-004 quantifier = every run of every probe in the case; `measurement.verdict` stays `baseline-invalid`; rubric no version bump; IC-06 landing-time decision rule; doc surface = new `docs/guides/discrimination-controls.md`; zero-control omission mandatory.
- **Tasks-phase structure**: the Phase 0 probes (P1/P2) run as an orchestrator pre-step (not a WP) — the lane computation rejected a planning-artifact WP; stop conditions escalate to the operator.

## Rules

- Read-only on the repo: no edits, no commits, no git state mutation (the working tree carries ~200 pre-existing migration-noise entries — leave them). Reading git history is fine.
- Write ONLY your own findings file: `/tmp/ocelle-m42-tasks-squad/R1-Ln.md` (Ln = your lens number).
- Findings format: each finding gets a severity sev1 (nit) … sev5 (blocker), `file:line` evidence verified on the branch, and a proposed fix. Mark each FIND / DECISION / REJ-candidate.
- Cite the tasks' WP/T ids and the plan's IC ids / spec's FR/SC/BD ids you are reviewing against.
- Every file:line anchor you rely on must be re-opened on the branch this round.

## Lenses

- **L1 — feasibility** (profile: reviewer-renata). Question: can WP01…WP06 each be implemented as specified at the cited sites? Verify every anchor in tasks.md + the WP files on the branch (HEAD 5b44a0e): the doCtsRun catch `:638-643`, the manifest catches `:259-272`, the repo-config basename split `:58-62`, the emitter `repo-inputs.ts:12-14`, the `runBehavioralCases`/`buildSummary` seams, the client error sites `:288-305`, the flattening seam `:204-207`, the guard `controls.ts:68-82`, the formatters `:1949-1965`/`:2434-2446`, the corpus rows + revision fields, the parity gates. Is any WP as written unsatisfiable at its cited sites? Do the create_intent paths collide with existing files?
- **L2 — blast radius** (profile: paula-patterns). Question: which existing tests/fixtures pin the strings or shapes each WP changes, and does each WP's owned_files + hard-rules pin set cover them? Cross-check the named pins per WP (WP01: union pin/snapshot/`:396`; WP03: `memory.test.ts:100`, fixture pins, `legacy-expected.json:127/:132`; WP04: the five pin groups, `unit/cli.test.ts:486`; WP05: `cli.test.ts:199/:211/:295-306/:687/:718`; WP06: parity `:18/:31/:33-41`, heartbeat `:187`). Cross-mission collisions: M40 draft PR #217 (corpus + src), M44 #212 (disjoint regions — verify), M43 #211 (not started), #154 WP3. Does any WP step on another mission's files?
- **L3 — traceability** (profile: lexical-larry). Question: tasks ↔ plan ↔ spec ↔ issue #210 fidelity. Is every IC-01…IC-06 dispositioned in exactly one WP? Are all FR/SC/NFR/C/BD + the plan-resolved decisions carried into the WP hard rules? Does the pre-step probe section cover P1/P2 with the plan's stop conditions? Does anything in the tasks exceed the spec's scope or drop a requirement? Are the shared-file regions, merge order and dependency edges consistent with the plan's sequencing (IC-04→IC-05 wording; IC-06 last)?
- **L4 — design** (profile: designer-dagmar). Question: is the WP decomposition sound — lane mechanics (dependencies, claim order, merge order with the shared `src/cli/index.ts` regions), file ownership (corpus single-owner WP06), model routing vs the ground rules, red-first placement per WP, hand-back points? Any gap the implement phase would trip on (e.g. a WP that cannot start until another merges, a pin the WP is told to keep green but also told to update, evidence capture that cannot happen in-lane)?