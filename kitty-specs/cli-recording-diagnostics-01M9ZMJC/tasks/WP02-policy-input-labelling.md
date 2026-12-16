---
work_package_id: WP02
title: Policy diagnostics — label missing/invalid --baseline/--waivers inputs at the loadFindingPolicy seam (FR-002)
dependencies: []
requirement_refs:
- FR-002
planning_base_branch: feat/cli-recording-diagnostics
merge_target_branch: feat/cli-recording-diagnostics
branch_strategy: Planning artifacts for this mission were generated on feat/cli-recording-diagnostics. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/cli-recording-diagnostics unless the human explicitly redirects the landing branch.
base_branch: kitty/mission-cli-recording-diagnostics-01M9ZMJC
base_commit: d9dd93def35579c78a37e29c13afc4fdebfcd5b3
created_at: '2026-12-16T21:41:35.617601+00:00'
subtasks:
- T001
- T002
- T003
history: []
agent_profile: implementer-ivan
authoritative_surface: src/cli/report/policy-options.ts
create_intent: []
execution_mode: code_change
model: sonnet
owned_files:
- src/cli/report/policy-options.ts
- tests/report/finding-policy-cli.test.ts
tags: []
tracker_refs: []
---

# WP02 — Policy input labelling (FR-002)

## Objective

Missing or invalid `--baseline`/`--waivers` inputs today produce anonymous diagnostics (QA-002/X2, D2): `Finding policy input must be an existing regular file.` with no option name and no file. Fix at the `loadFindingPolicy` seam only: each failure names the responsible option (`--baseline`/`--waivers`) and a safe input identifier that survives the `locate=()=>undefined` fold — relative path quoted verbatim, otherwise basename, prefixed with the option name (DQ-2). Core parsers stay filename-free; `decideFindingPolicy` entry-index wording (`policy-options.ts:273-277`) as-is; `--write-baseline` is OUT of scope (existence loop covers `[baselinePath, waiverPath]` only). Exit 2; machine-readable stdout stays parseable (C-002/NFR-003).

## Red first

`pnpm build`, then `node dist/cli/index.js heartbeat run <checklist> --baseline /tmp/definitely-missing.json` → today: `muster: Finding policy input must be an existing regular file.` (anonymous). Red tests in `tests/report/finding-policy-cli.test.ts`: `expect(stderr).toContain("--baseline")` red on the anonymous message; invalid-parse variants today `Invalid baseline JSON.` / `YAML parse failed.` (anonymous) → labelled post-fix.

## Subtasks

- **T001** — Red tests (`tests/report/finding-policy-cli.test.ts`, additive): missing and invalid baseline/waivers inputs, separately and together → stderr names option + safe identifier; stdout parseable; exit 2.
- **T002** — `src/cli/report/policy-options.ts`: label the anonymous throw `:167-171` (throw `:169`) and the two parse calls `:184-185` at the seam. Siblings EXCLUDED (E-3), untouched: repo-layer passive throw `repo-run.ts:150` (the `run.test.ts:335` path flows `repo-run.ts:150` → `:156-157` → `:79` → `:82` via `safeDiagnostic`, NOT through `policyError`), CLI passive-layer throw `index.ts:380`, `verifyPassiveRoute` throws `policy-options.ts:45/:48/:52/:59`, `policyRouteError` `:299-301`.
- **T003** — Scoped green + sibling pins: `npx vitest run tests/report/finding-policy-cli.test.ts`; `tests/repo/run.test.ts:335` and `tests/repo/dispatch.test.ts:133` stay green without edit.

## Acceptance

SC-002 green: each diagnostic names the responsible option and a safe identifier; sibling messages keep byte-pinned wording; stdout parseable; exit 2.

## Verification

`npx vitest run tests/report/finding-policy-cli.test.ts tests/repo/run.test.ts tests/repo/dispatch.test.ts` green; `pnpm typecheck` green. (Full offline suite is the mission gate, run at WP04.)

## Rules

- Agents never commit/merge/push — the orchestrator commits after scope + key checks.
- Edits confined to `owned_files`; nothing else in the tree may change.
- No network in the offline suite; new tests run against local fixtures only (NFR-002).
- Stop on any pin drift outside the deliberate-update sets named in the plan (E-6 list and the untouched-pin set) — re-open before proceeding.
