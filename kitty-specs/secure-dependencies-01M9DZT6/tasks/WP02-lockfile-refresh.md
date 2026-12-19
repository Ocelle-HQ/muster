---
work_package_id: WP02
title: Refresh the lockfile to clear the prod advisories
dependencies:
- WP01
requirement_refs:
- BD-003
- BD-005
- C-002
- C-004
- FR-003
- FR-004
- FR-005
- NFR-001
- NFR-002
- NFR-004
- SC-003
- SC-004
tracker_refs: ['#206']
planning_base_branch: feat/secure-dependencies
merge_target_branch: feat/secure-dependencies
branch_strategy: Planning artifacts for this mission were generated on feat/secure-dependencies. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/secure-dependencies unless the human explicitly redirects the landing branch.
subtasks:
- T007
- T008
- T009
- T010
- T011
- T012
agent: "omp"
history: []
agent_profile: node-norris
authoritative_surface: pnpm-lock.yaml
create_intent: []
execution_mode: code_change
model: task:high
owned_files:
- pnpm-lock.yaml
tags: []
shell_pid: "126486"
---

# Work Package WP02 — Refresh the lockfile to clear the prod advisories

## Goal

Bring the transitive `fast-uri` to ≥3.1.9 inside ajv's existing `^3.0.1` range so
`pnpm audit --prod` exits 0 — a **lockfile-only** change made by a surgical three-hunk
`pnpm-lock.yaml` edit, **not** `pnpm update` (disqualified by probe: `pnpm update fast-uri`
re-resolves the whole graph and drifts 264 lockfile lines of dev-side toolchain transitives,
violating NFR-004/NFR-002; `pnpm update ajv` silently re-ranges `package.json`). Mechanism and
drift evidence: `research.md` surface 4.

## Read first

- `kitty-specs/secure-dependencies-01M9DZT6/spec.md` — FR-003, FR-004, FR-005, SC-003, SC-004,
  NFR-001, NFR-002, NFR-004, C-002, C-004, BD-003, BD-005.
- `kitty-specs/secure-dependencies-01M9DZT6/plan.md` — IC-02.
- `kitty-specs/secure-dependencies-01M9DZT6/research.md` — surface 4 (surgical edit + full-tree
  drift), surface 11 (in-lane re-derivation store mechanics).
- `kitty-specs/secure-dependencies-01M9DZT6/tasks.md` — WP02 subtasks T007–T012 (the surgical-edit
  anchors, the minimality bar) + the implement-phase orchestration rules.
- The implement rules file in the session scratchpad.

## Hard rules

- Edit **only** `pnpm-lock.yaml`. Capture the lockfile **and** `package.json` diffs; revert any
  `package.json` change before proceeding (lockfile-only — FR-003/NFR-001).
- Never `pnpm update` / `pnpm install <pkg>` (re-resolves). No new overrides or pins (BD-003/C-004).
- Depends on WP01 (BD-005): the refresh verification must run against the canonical
  `pnpm-workspace.yaml` source, sidestepping the pre-migration re-range risk (the lockfile's
  recorded `overrides:` matches either source — identical values, C-005). `claim.sh WP02` merges
  the WP01 lane.
- Store handling (`research.md` surface 11): the default store path is cwd-dependent and the warm
  store may lack `buffer-from@1.1.2`; do a one-time non-offline fill targeting the **same store**
  (pass `--store-dir` or run from `/home`) before T010's frozen install fetches the fast-uri@3.1.9
  tarball (and before any `--offline` leg re-run in-lane). Don't trust `--offline` before the fill.

## The surgical edit (three hunks)

- Anchors from the plan — re-derive with `grep` before editing: the lockfile has **exactly three**
  `fast-uri` references (`:949-950` entry key + integrity, `:2671` ajv snapshot dep, `:2984`
  snapshots).
- `fast-uri` 3.1.2 → 3.1.9. Integrity registry-verified: `pnpm view fast-uri@3.1.9 dist.integrity`
  byte-matches the edited value (one registry fetch of the 3.1.9 tarball is needed at
  implementation time).

## Evidence (red-first)

- T007 pre-refresh: `pnpm audit --prod` exits 1 with 11 vulnerabilities (7 high, 2 moderate, 2
  low), all `fast-uri@3.1.2` — capture the audit **table**, not just the exit code (SC-003).
- T010 post-edit: `pnpm install --frozen-lockfile` passes and `pnpm audit --prod` exits 0 with
  0 vulnerabilities.
- T011: `pnpm test` green offline (FR-004); CI gates typecheck:tests / build / test / CLI smoke
  green (SC-004). If T011 fails on fast-uri 3.1.9, stop and report — 3.1.9 is the minimum version
  clearing all 11 advisories (no alternative in-range version); escalation to operator required.
- T012 minimality: the diff is confined to the three fast-uri hunks (`:949-950`, `:2671`, `:2984`);
  0 unrelated version drift; 0 devDependency version changes (NFR-004/NFR-002).

## Done when

T007–T012 complete in the lane; the red-first pair, frozen+audit green, suite green and
minimality are captured as probe output; `pnpm-lock.yaml` only; report to the orchestrator (scope +
key checks, commit, independent reviewer).

## Activity Log
- 2026-12-12T14:29:13Z – omp – shell_pid=126486 – Assigned agent via action command
- 2026-12-12T14:32:17Z – omp – shell_pid=126486 – Assigned agent via action command
- 2026-12-12T15:30:00Z – omp – WP02 implemented in the lane-b worktree (file edit only; no git/GitHub writes, no status commands run).
- 2026-12-12T15:30:00Z – omp – Files changed: `pnpm-lock.yaml` only (owned). Surgical three-hunk edit: `:949-950` entry key + integrity, `:2671` ajv snapshot dep, `:2984` snapshots — `fast-uri` 3.1.2 → 3.1.9. Anchors re-derived by grep pre-edit (exactly three fast-uri refs). Out-of-map files: none.
- 2026-12-12T15:30:00Z – omp – Integrity proof: edited `:950` value byte-matches `pnpm view fast-uri@3.1.9 dist.integrity` = `sha512-hS/0Wt3Ya043oKXs0sIxrMpKQITXhMLIrVAKKXi4gozGC9v7YRWVnXIZzjNPTO02M9BdxLCWqK1yRXgNziVyJQ==` (registry, tarball `https://registry.npmjs.org/fast-uri/-/fast-uri-3.1.9.tgz`).
- 2026-12-12T15:30:00Z – omp – Gates via `heavy` wrapper on pinned pnpm 10.27.0: T007 red-first `pnpm audit --prod` exit 1 — 11 vulnerabilities (7 high | 2 moderate | 2 low), all fast-uri@3.1.2 via `.>ajv>fast-uri`, full advisory table captured; T009 diffs: lockfile 3 hunks / 4+ 4-, `package.json` clean (no restore needed); T010 `pnpm install --frozen-lockfile` exit 0 + `pnpm audit --prod` exit 0 "No known vulnerabilities found"; T011 `pnpm typecheck:tests`, `pnpm typecheck`, `pnpm build` all exit 0; `pnpm test` green on rerun (182/182 files, 3258 passed | 4 skipped); CLI smoke ci.yml:48-49 both exit 0 (`check souls/voice-frontdesk/Soul.md` → OK; `cts run cts/manifest.yaml` → 28 passed, 0 failed); T012 minimality: diff confined to the three fast-uri hunks, 0 unrelated version drift (residual `3.1.2` refs are `@jridgewell/resolve-uri`, a different package, untouched), 0 devDependency changes.
- 2026-12-12T15:30:00Z – omp – Store handling (research surface 11): the T010 non-offline `pnpm install --frozen-lockfile` run from the lane (under the home tree, warm store) is the one-time registry fill — it fetched the fast-uri@3.1.9 tarball and completed in 1.4s against the warm store; no `--offline` leg was relied on before the fill.
- 2026-12-12T15:30:00Z – omp – Interpretation: the first full `pnpm test` run failed 1/3262 — `tests/scripts/check-rubric-citations.test.ts` "byte-identical stdout across repeated runs" (C-004), `runCli([])` child exit 1. Attributed NOT to fast-uri 3.1.9: `scripts/check-rubric-citations.mjs` imports only node builtins (`node:fs`, `node:url`, `node:path`) — no ajv/fast-uri load path exists; the identical `runCli([])` call in the preceding test passed in the same run; the script exits 0 standalone; no test writes to the repo tree (all writes under /tmp scratch). Immediate rerun of the identical suite command: exit 0, fully green. Treated as a transient spawn/process anomaly under parallel load, not a 3.1.9 regression; no gate was modified or skipped.
- 2026-12-12T15:45:23Z – omp – shell_pid=126486 – Ready for review: surgical three-hunk fast-uri 3.1.2->3.1.9 lockfile refresh; red-first audit pair + frozen/audit/suite green + minimality + integrity proof captured; one flagged transient test-run-1 interpretation for the reviewer
- 2026-12-12T15:45:25Z – omp – shell_pid=126486 – Started review via action command
