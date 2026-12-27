---
mission: tool-selection-abstention-01M9ZMJB
---
# Tasks: Tool selection abstention

Mission `tool-selection-abstention-01M9ZMJB`. Branch `feat/tool-selection-abstention` (planning base `379397d`), landing branch `feat/tool-selection-abstention`. Three lane work packages (13 subtasks, T001–T013); prompts under [`tasks/`](tasks/). Dependency graph: WP01 → WP02; WP03 parallel (disjoint owned_files). WP04 (live acceptance evidence) is orchestrator-run evidence capture, not a lane WP — see R-5.

## WP01 — Selection grading core

Model: opus. Deps: —. Owned: `src/adapters/tools/selection.ts`, `src/cli/request-plan.ts`, `tests/tools/unit/selection.test.ts`, `tests/integration/request-plan.test.ts`, `tests/report/binding-static-sources.test.ts`, `tests/report/binding-cli.test.ts`, `tests/report/diff-statistics.test.ts`. Prompt: [tasks/WP01-selection-grading-core.md](tasks/WP01-selection-grading-core.md).

## WP02 — Report reason flow

Model: sonnet. Deps: WP01. Owned: `src/cli/report/static.ts`, `tests/report/static-projections.test.ts`. Prompt: [tasks/WP02-report-reason-flow.md](tasks/WP02-report-reason-flow.md).

## WP03 — Rubric page + index registration

Model: sonnet. Deps: —. Owned: `docs/rubric/tools-selection.md`, `docs/rubric/index.md`. Prompt: [tasks/WP03-rubric-page-registration.md](tasks/WP03-rubric-page-registration.md).

## Rulings

- **R-1:** WP01's plan-level IC↔FR mapping cites charter ids FR-006/FR-007/FR-008/FR-010 from `kitty-specs/tools-adapter-01KTYMCB/spec.md:122-126`; those ids are not in this project's FR registry, and the version-matched (4.0.0rc8) requirement-mapping validator rejects unknown refs, so they are cited in the WP prose only and `requirement_refs` carries the project FR-001..FR-004. The plan's IC↔FR mapping remains authoritative for interpretation.
- **R-2:** WP04 is evidence-capture-only: writes are confined to `authoritative_surface: kitty-specs/tool-selection-abstention-01M9ZMJB/research/`.
- **R-3:** Orchestrator-only commits: agents never commit, merge, or push; the orchestrator commits after scope + key checks.
- **R-4:** Routing deviation: the post-TASKS review squad's Opus seats were unavailable; the squad ran as omp/task agents. This does not alter implement routing (WP01 opus per standing routing).
- **R-5:** **Evidence WP excluded from the lane graph.** spec-kitty's tasks finalizer computes lanes whenever `tasks.md` exists and requires an ownership manifest for every WP in the graph; a manifest requires non-empty `owned_files`, and `kitty-specs/**` paths are rejected in `owned_files` (`INVALID_WP_OWNED_FILES_KITTY_SPECS`). WP04 writes only under `kitty-specs/tool-selection-abstention-01M9ZMJB/research/`, so it cannot carry a manifest. Its prompt moved to `WP04-evidence.md` at the mission root (outside `tasks/`); the orchestrator runs it at accept time after WP01/WP02 land. Supersedes the earlier `execution_mode`/`owned_files` notes in R-2.
- **R-6:** Pre-merge fix (squad R1-L3 F-1 / R2-1, R2-2): the abstain capability gate is axis-scoped — a key-absent valid-text-only reply reaches `resolveAbstainGate` only on the abstain axis; control / required-selection no-call runs fail via normal axis grading (FR-002, SC-002, charter C-005), and the `tools-adapter.test.ts` integration mock carries `type: "function"`. Deterministic pins added to `tests/tools/unit/selection.test.ts`; artifact-hygiene corrections (acceptance-matrix, analysis-report, tasks.md Owned line, issue-matrix rows) land with the fix commit.
- **R-7:** Severity-scale reconciliation: the pre-merge squad reports used inverted severity numbering (sev3=must-fix-before-merge, sev2=should-fix, sev4=note) vs the canonical ocelle playbook scale (`squad.md`: sev1=nit … sev5=blocker; the R6 gate halts on any residual above sev3). The canonical scale governs: F-1/R2-1 (axis-blind abstain gate) maps to canonical sev4+ (merge-blocking), F-2/R2-2 and T-1..T-5 map to sev2–3, informational notes map to sev1; report labels are read through this mapping.