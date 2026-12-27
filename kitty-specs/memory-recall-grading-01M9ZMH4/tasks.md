---
mission: memory-recall-grading-01M9ZMH4
---
# Tasks · Memory recall grading

Four lane WPs from the plan's implementation chain (WP01 → WP02 → WP03 → WP05); WP04 (live + replay evidence) is orchestrator-run evidence capture, not a lane WP — see Ruling 6. Disjoint `owned_files` per WP; sequential dependencies (WP05 depends on WP03). Prompts live in [tasks/](tasks/).

## WP01 — Contract pinning + red-first defect evidence

Model: opus. Deps: —. Owned: `tests/unit/memory/recall.test.ts`; create_intent `research.md`. Prompt: [tasks/WP01-contract-pinning-red-first.md](tasks/WP01-contract-pinning-red-first.md).

## WP02 — Opt-in conjunctive expectation schema + grading

Model: sonnet. Deps: WP01. Owned: `src/adapters/memory-utilization/{manifest,index}.ts` + `tests/adapters/memory-utilization/{manifest,index}.test.ts`. Prompt: [tasks/WP02-conjunctive-expectation.md](tasks/WP02-conjunctive-expectation.md).

## WP03 — Example fixture restructure + example regression

Model: opus. Deps: WP02. Owned: `examples/memory-utilization/{MEMORY.md,manifest.json,labels.json}`, `tests/fixtures/memory-utilization/suite.test.ts`, `fixtures/report/{memory-utilization.json,.md,.sarif,.junit.xml}` + `merged/stack.{json,junit.xml,sarif}`. Prompt: [tasks/WP03-example-fixture-restructure.md](tasks/WP03-example-fixture-restructure.md).

## WP05 — Guide facts + corpus re-verification + final gate

Model: opus. Deps: WP03. Owned: `docs/guides/spec-kitty-conformance.md` (verify-only), `tests/report/**`. Prompt: [tasks/WP05-guide-corpus-final-gate.md](tasks/WP05-guide-corpus-final-gate.md). Sequenced after WP04's evidence by orchestrator ordering, not by the lane graph.

## Rulings

1. **Orchestrator-only commits.** Agents never commit/merge/push; the orchestrator commits after scope + key checks (bound in every WP's Rules).
2. **owned_files validator adjustments.** kitty-specs paths were removed from `owned_files` (validator `INVALID_WP_OWNED_FILES_KITTY_SPECS`); WP01's `research.md` moved to `create_intent`, and WP04's `create_intent` carries `kitty-specs/memory-recall-grading-01M9ZMH4/evidence/` (K-09). WP01's `authoritative_surface` fix (`tests/unit/memory/`) is likewise given.
3. **WP05 model: opus** per the re-pin-verification routing rule (K-10) — T002/T003 verify pinned legacy-corpus rows with a conditional regeneration + paired revision bump.
4. **Squad seat deviation.** The M47 post-TASKS squad's Opus seat was unavailable; the review ran as omp/task agents (recorded in `/tmp/ocelle-scratch/m47-tasks-squad/R2-merged.md`).
5. **FR-only `requirement_refs` convention** (K-11). SC/NFR/C ids are cited in WP prose, not in the refs lists; the validator enforces FR only. No churn.
6. **Evidence WP excluded from the lane graph.** spec-kitty 3.2.5's tasks finalizer computes lanes whenever `tasks.md` exists and requires an ownership manifest for every WP in the graph; a manifest requires non-empty `owned_files`, and `kitty-specs/**` paths are rejected in `owned_files` (`INVALID_WP_OWNED_FILES_KITTY_SPECS`). WP04 writes only under `kitty-specs/memory-recall-grading-01M9ZMH4/evidence/`, so it cannot carry a manifest. Its prompt moved to `WP04-evidence.md` at the mission root (outside `tasks/`); the orchestrator runs it at accept time after WP03 lands. WP05's lane-graph dependency on WP04 is dropped (prose sequencing retained), and FR-004 is anchored on WP05's `requirement_refs` so the requirement-mapping gate stays complete.