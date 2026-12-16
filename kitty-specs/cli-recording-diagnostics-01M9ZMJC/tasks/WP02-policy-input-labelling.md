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

## Activity Log

### 2026-12-16 — M49WP02 implementer (lane-b)

**Files changed** (owned only, `git status` = 2 modified, no out-of-map edits):
- `src/cli/report/policy-options.ts` (+24/-5): new module-local `policyInputLabel(option, given)` (fold-safe identifier per DQ-2: relative path quoted verbatim, absolute → `basename`; absolute detection mirrors the `portableDiagnosticText` fold criteria incl. drive-letter/UNC prefixes); existence loop now iterates `[["--baseline", flags.baseline, baselinePath], ["--waivers", flags.waivers, waiverPath]]` and prefixes the throw with the label; new `labelParse` wrapper prefixes the two core parse calls (`parseFindingBaseline` / `parseFindingWaivers`) with `--baseline`/`--waivers` + identifier. Core parsers untouched (filename-free); `decideFindingPolicy` :273-277-equivalent entry-index wording, `verifyPassiveRoute`, `policyRouteError`, combination guards, `--write-baseline` all untouched (E-3 siblings).
- `tests/report/finding-policy-cli.test.ts` (+29, additive per Ruling 5): one new `it` — 7 cases (missing/invalid baseline and waivers separately; both missing; both invalid; relative-form missing) asserting `exitCode: 2`, `stdout: ""` (artifact-only → parseable), and `stderr` contains `muster: <option> "<identifier>": <original message>`.

**Gates** (counts):
- `pnpm build` green (twice: pre-fix for red repro, post-fix for CLI verification).
- Red phase: `npx vitest run tests/report/finding-policy-cli.test.ts -t "labels missing and invalid"` → 1 failed | 10 skipped (pre-fix).
- `pnpm typecheck` green; `pnpm typecheck:tests` green.
- `npx vitest run tests/report/finding-policy-cli.test.ts tests/repo/run.test.ts tests/repo/dispatch.test.ts` → 3 files, 51 tests passed (11 policy-cli incl. the new one; sibling pins `run.test.ts:335` + `dispatch.test.ts:133` green without edit).
- Full offline suite NOT run here (mission gate, WP04).

**Red-first evidence**:
- CLI (pre-fix, `pnpm build` then `node dist/cli/index.js heartbeat run <scratch checklist> --baseline /tmp/ocelle-scratch/m49-wp02-definitely-missing.json`): `muster: Finding policy input must be an existing regular file.` exit 2 — anonymous, no option, no file (QA-002/X2 reproduced). Invalid-parse variants: `muster: Invalid baseline JSON.` and `muster: Invalid waiver YAML; use one document with distinct keys.`, both exit 2, both anonymous.
- Test (pre-fix): new test FAILED with `expected 'muster: Finding policy input must be …' to contain 'muster: --baseline "absent-baseline.json": …'` — red for the right reason (anonymous message, missing label).
- CLI (post-fix): `muster: --baseline "m49-wp02-definitely-missing.json": Finding policy input must be an existing regular file.` exit 2; combined invalid inputs name `--baseline "m49-wp02-bad-baseline.json": Invalid baseline JSON.`; relative form `--baseline m49-wp02-absent.json` keeps the verbatim quoted label (survives `locate=()=>undefined`); stdout 0 bytes on all failure paths.

**Regression-coverage evidence**: N/A — additive only; no existing assertion changed or removed (verified: no test in the corpus pins the anonymous message strings; `grep -rn "existing regular file|Invalid baseline JSON|YAML parse failed|Invalid waiver YAML" tests/` empty at base). All pre-existing tests in the owned test file and both sibling pin files pass unedited.

**Interpretations**:
- "Together" cases name the FIRST responsible option (`--baseline`): the existence loop and the parse calls fail fast at the first bad input; labelling preserves the original single-throw semantics (C-002 diagnostics-only, IC-02 minimal diff). Aggregating both failures would change emission behaviour beyond labelling — not done.
- `labelParse` wraps only the two parse calls; a `readFile` failure between existence check and parse stays unlabelled (outside FR-002's cited sites).
- Two intermediate range-replaces in `policy-options.ts` briefly dropped `resolvedPaths`/`primary` and `waiverBytes` lines; both restored within the same session and the final diff/typecheck/tests confirm the region is otherwise byte-identical to base outside the labelled sites.
- Scratch artifacts under `/tmp/ocelle-scratch/m49-wp02-*` (checklist, invalid fixtures, stdout/stderr captures). No commits, no status changes, no GitHub writes performed (orchestrator-owned).
