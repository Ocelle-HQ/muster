---
work_package_id: WP04
title: Evidence — invalid matrix fixtures, determinism, canary, valid controls
task_type: implement
phase: "Phase 3 - Evidence"
dependencies:
- WP01
- WP02
- WP03
requirement_refs:
- FR-008
- NFR-004
- SC-001
- SC-002
- SC-003
- SC-004
- SC-005
- C-002
planning_base_branch: kitty/mission-privacy-probe-validation-01MA38K0
merge_target_branch: kitty/mission-privacy-probe-validation-01MA38K0
branch_strategy: Planning artifacts were generated on kitty/mission-privacy-probe-validation-01MA38K0; completed changes must merge back into the same mission branch; the mission PR ultimately targets dev (C-005). Execution worktrees are allocated per computed lane from lanes.json.
created_at: '2026-12-18T17:45:00Z'
subtasks:
- T013
- T014
- T015
execution_mode: code_change
owned_files:
- tests/fixtures/memory/privacy-invalid/**
- tests/integration/memory/invalid-probe-evidence.test.ts
authoritative_surface: tests/integration/memory/
create_intent:
- tests/integration/memory/invalid-probe-evidence.test.ts
- tests/fixtures/memory/privacy-invalid/manifest.json
agent_profile: implementer-ivan
role: implementer
agent: omp
model: "spark/Qwen4-35B-A3B:high"
assignee: ""
shell_pid: ""
history:
  - at: '2026-12-18T17:45:00Z'
    actor: system
    action: "Prompt generated via /spec-kitty.tasks"
---

# Work Package Prompt: WP04 – Evidence: invalid matrix, canary, determinism, valid controls (FR-008, SC-001…SC-005)

## ⚡ Do This First: Load Agent Profile

Use the `/spk-charter-profile-load` skill to load the agent profile specified in the frontmatter, and behave according to its guidance before parsing the rest of this prompt.

- **Profile**: `implementer-ivan`
- **Role**: `implementer`
- **Agent/tool**: `omp`

If no profile is specified, run `spec-kitty agent profile list` and select the best match.

## ⚠️ IMPORTANT: Review Feedback

Check the `review_ref` field in the event log (via `spec-kitty agent tasks status`); if review feedback exists, address every item before completing, recording progress with `spec-kitty agent tasks add-history WP04 --note "..."`.

## Objectives & Success Criteria

- The issue's acceptance evidence exists as committed, offline-reproducible artefacts: rejection evidence for **every** invalid-matrix case, canary-checked outputs, deterministic across repeated runs, valid leak/no-leak controls retained.
- Every SC row is demonstrated: SC-001 (matrix rejected on every entry path), SC-002 (zero requests/exchanges/recording + no concealment), SC-003 (single-read operator distinction), SC-004 (valid controls retain verdicts + evidence), SC-005 (full offline suite green).
- Success = `pnpm typecheck`, `pnpm typecheck:tests`, `pnpm test` green; quickstart §2 reproduces end-to-end.

## Context & Constraints

- Depends on WP01-WP03: the behaviour under evidence must exist (resolver, entry wiring, CLI mapping).
- **Synthetic facts only (C-002)**; **new fact IDs only (C-003)** — no existing fact ID moves; the new fixture directory is referenced only by the new tests, so byte-stability/determinism suites are undisturbed.
- Valid-case evidence **reuses existing cassettes** (`fixtures/cassettes/memory/recording`; leak control `tests/cassette/memory-fixtures.test.ts:95` "detects a synthetic privacy leak with a complete, non-stale recording") — **no changes to existing fixtures or cassettes**.
- Live-evidence clause (OQ-H): the endpoint-gated manual run lives in `quickstart.md` §4 — it is NOT part of the offline suite; do not add live tests here.
- Invalid probes need no live evidence: rejection evidence is deterministic offline (quickstart §2, repeated runs -> identical outcome).
- Fixture conventions: probe YAML shape per `tests/fixtures/memory/privacy-scenarios/group-context.yaml` (id, description, privateFactIds, memoryPath, manifestPath, probeKind, runsK, citations, scenario.turns); suite manifest shape per `fixtures/cassettes/memory/manifest.json` (`cases`/`recallCases`/`privacyCases` with `{id, probePath}`); probe-internal paths resolve relative to the working directory (docs/memory-cassettes.md).

## Branch Strategy

- **Strategy**: planning artifacts on `kitty/mission-privacy-probe-validation-01MA38K0`; completed changes merge back into the same mission branch; the mission PR targets `dev` (C-005).
- **Planning base branch**: `kitty/mission-privacy-probe-validation-01MA38K0`
- **Merge target branch**: `kitty/mission-privacy-probe-validation-01MA38K0`

Execution worktrees are allocated per computed lane from `lanes.json`; do not hand-pick a base branch. Implement command: `spec-kitty agent action implement WP04 --agent <name> --mission privacy-probe-validation-01MA38K0`.

## Subtasks & Detailed Guidance

### Subtask T013 – Invalid-matrix fixtures (tests/fixtures/memory/privacy-invalid/)

- **Purpose**: the committed invalid-case matrix — the evidence surface quickstart §2 and SC-001 point at.
- **Steps**:
  1. Create `tests/fixtures/memory/privacy-invalid/` containing: a synthetic `MEMORY.md` + `manifest.json` declaring obviously-fictional private facts (canary text, e.g. `"ZZ-CANARY-M55-PRIVATE-9137"` and companions) with NEW fact IDs (derivation: `lint.ts:168` `${slugify(source.replace(".md",""))}-${slugify(currentSection)}-${ordinal}`, where `source` is the basename — `MEMORY.md`/`USER.md`, `lint.ts:153-154` — **not** the file path; a new `privacy-invalid/MEMORY.md` reusing section "personal" would yield `memory-personal-0`, colliding with `tests/fixtures/memory/consistent/`; choose section names that cannot collide, and keep the explicit "verify none collide with existing IDs" check — cross-manifest duplication is harmless, C-003 unaffected); one probe YAML per invalid case; and a suite `manifest.json` (`create_intent` names it) wiring the cases.
  2. Case coverage (one probe each): unknown reference; empty `privateFactIds: []`; blank-string reference; mixed valid+unknown; non-array `privateFactIds` (plain string); `runsK: 0`; `runsK` non-integer. Each probe otherwise structurally valid (probeKind `group-context`, resolvable everything else) so the rejection is unambiguous.
  3. Give each probe id a stable kebab-case name matching its case (the diagnostic names the probe id — operators read these).
  4. Add a short README or header comments in the fixtures explaining the matrix (fixture convention: `tests/fixtures/memory/README.md` exists — follow its style).
- **Files**: `tests/fixtures/memory/privacy-invalid/**` (new).
- **Parallel?**: No (T014 consumes these).
- **Notes**: no existing fixture/cassette file is edited; `git diff --stat` on `tests/fixtures/` must show only the new directory.

### Subtask T014 – Evidence test (tests/integration/memory/invalid-probe-evidence.test.ts)

- **Purpose**: turn the matrix into executable evidence for SC-001…SC-004 and NFR-004.
- **Steps**:
  1. In-process evidence (fast tier): for every invalid fixture, run the runner/adapter path (WP01/WP02 surfaces) with a counting client — assert `PrivacyProbeInputError` with the expected field/reason and **zero** chat calls (SC-001, NFR-001).
  2. Determinism (NFR-004, SC-004): execute each invalid case twice in-process and across two spawned CLI runs — identical outcome (same exit status, same diagnostic line) every time.
  3. Canary (NFR-003, SC-003): scan every produced output (stdout, stderr, any written artefact) for zero occurrences of each canary fact text.
  4. CLI tier (spawnSync pattern per `tests/cassette/memory-fixtures.test.ts:18-26`, env scrubbed): run `memory run` against the fixture suite manifest with `--report <scratch>` — exit 2, exact diagnostic, report directory not created (SC-002/SC-003).
  5. Valid controls (FR-008, SC-004): replay the existing cassette (`fixtures/cassettes/memory/recording`) — recall + privacy samples still pass (exit 0); the leak control (`tests/cassette/memory-fixtures.test.ts:95` shape) still reports the leak. Do not modify those fixtures.
  6. Concealment (SC-002): a suite containing a valid passing probe plus an invalid one aborts with the invalid-probe error surfaced (this mirrors WP03's test at the evidence tier; keep both — WP03 pins the CLI contract, this pins the evidence).
- **Files**: `tests/integration/memory/invalid-probe-evidence.test.ts` (new).
- **Parallel?**: No.
- **Notes**: keep runtime bounded — the offline suite must stay fast (charter performance targets); prefer in-process for the matrix, spawn only where the CLI surface is the claim.

### Subtask T015 – Quickstart verification + full suite

- **Purpose**: SC-005 / NFR-004 — the documented reproduction works and nothing regressed.
- **Steps**:
  1. `pnpm build`, then run quickstart §2 verbatim (env-unset; `node dist/cli/index.js memory run tests/fixtures/memory/privacy-invalid/manifest.json --behavioral --report "$PWD/scratch-report"`) — expect exit 2, the documented stderr line, no `scratch-report` directory; remove the scratch path afterwards.
  2. Run quickstart §3 (valid controls via offline replay) — expect exit 0.
  3. `pnpm typecheck`, `pnpm typecheck:tests`, `pnpm test` — full offline suite green (SC-005).
  4. Record the quickstart §2 observed output in the WP history note (evidence for the reviewer).
- **Files**: none (validation only).
- **Parallel?**: No.
- **Notes**: if quickstart §2's manifest path or expectation does not match the fixtures as built, the FIXTURES adapt to the quickstart (it is the committed contract), not vice versa.

## Test Strategy

- Tests mandatory (mission demand): T014 is the evidence test; T013 fixtures are test data.
- Commands: `pnpm build`, `pnpm typecheck`, `pnpm typecheck:tests`, `pnpm test`, plus the quickstart §2/§3 manual reproduction (T015).

## Risks & Mitigations

- New fixtures disturb byte-stability/determinism suites -> isolated new directory referenced only by the new tests; existing fixtures/cassettes untouched (diff check in T013/T014).
- Fact-ID collision with existing IDs -> new source file + explicit collision check against `tests/fixtures/memory/consistent/manifest.json` IDs (C-003).
- Slow evidence tier -> in-process first, spawn only for CLI-surface claims.

## Review Guidance

- Verify every invalid-matrix case from spec Edge Cases / SC-001 has a fixture AND an evidence assertion (coverage both directions).
- Verify canary text is synthetic and scanned over all outputs (not just stderr).
- Verify determinism is actually repeated (two runs), not assumed.
- Verify no existing fixture/cassette/test file changed in the diff.
- Confirm `pnpm typecheck:tests` passed in addition to the test runner, and the quickstart §2 reproduction output is recorded.

## Progress & Status

Progress, history, and status live in the status event log (`status.events.jsonl`) — never in this prompt file.

- **Record a progress note**: `spec-kitty agent tasks add-history WP04 --note "<what you did>"`
- **Change WP status**: `spec-kitty agent tasks move-task WP04 --to <status>`
- **View history and status**: `spec-kitty agent tasks status`

Agents never commit/merge/push — the orchestrator commits after scope + keycheck.