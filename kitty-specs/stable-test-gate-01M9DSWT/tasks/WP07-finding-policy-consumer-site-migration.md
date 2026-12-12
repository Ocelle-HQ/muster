---
work_package_id: WP07
title: "finding-policy-consumer site migration (site 4)"
dependencies: []
requirement_refs:
- FR-002
- NFR-001
- NFR-003
- C-003
tracker_refs:
- "#205"
planning_base_branch: feat/stable-test-gate
merge_target_branch: kitty/mission-stable-test-gate-01M9DSWT
branch_strategy: "Planning artifacts for this mission were generated on feat/stable-test-gate. During /spec-kitty.implement this WP branches from a dependency-specific base; its completed changes merge into the mission branch kitty/mission-stable-test-gate-01M9DSWT (lanes.json mission_branch), and spec-kitty's mission merge lands the mission branch into feat/stable-test-gate (the PR branch) unless the human explicitly redirects the landing branch."
subtasks:
- T026
- T027
- T028
phase: "Phase 3 - Staging migration & redesigns"
model: sonnet
execution_mode: code_change
owned_files:
- tests/report/finding-policy-consumer.test.ts
authoritative_surface: tests/report/finding-policy-consumer.test.ts
agent: "omp"
shell_pid: "126497"
history:
- "Created by the orchestrator (ocelle-design tasks phase) for mission stable-test-gate-01M9DSWT"
---

# WP07 — finding-policy-consumer site migration (site 4)

## Objective

IC-04 for `tests/report/finding-policy-consumer.test.ts`: migrate the site-4 staging dir off the
repo root. Migration-only — the spec site table (row 4) carries no artifact-identity consequence.

## Site facts (spec site table row 4)

- Staging: `mkdtemp(join(process.cwd(), ".finding-policy-consumer-"))` at `:25`; command
  exercised: `check --adapter heartbeat` — root-confined, so the site needs the stub.

## Procedure

### T026 — Staging migration + stub

- `mkdtemp(join(process.cwd(), ".finding-policy-consumer-"))` → `mkdtemp(join(tmpdir(), …))`
  (from `node:os`).
- `vi.stubEnv("MUSTER_SOUL_ROOT", <absolute staged root>)` — absolute path required (a relative
  value fails by design, `src/cli/soul-input.ts:10-16`); cleanup per the file's convention.

### T027 — Green, no redesign needed

- File green. Confirm no assertion changes were needed (migration-only site); an identity break
  would contradict the site table's verdict — stop and hand back if one appears.

### T028 — Typecheck + cleanup verification

- `pnpm typecheck:tests` green.
- Post-migration the file's staging no longer matches
  `rg -n "mkdtemp\(join\((process|mode)" tests/report/finding-policy-consumer.test.ts` (SC-002
  end state); stub cleanup verified.
- Hand back: diff, runs, typecheck output.

## Constraints

- Own only `tests/report/finding-policy-consumer.test.ts`. No `src/` changes (NFR-003); stub-only
  `MUSTER_SOUL_ROOT` usage (C-003); no new dependencies; C-004 guard untouched.

## Activity Log

- 2026-12-11T18:01:26Z – omp – shell_pid=126497 – Assigned agent via action command
- 2026-12-11T18:13:25Z – omp – shell_pid=126497 – IMPLEMENTED; T027 confirmation POSITIVE (no git/status writes; handed back for orchestrator commit). T026 applied exactly as specified to `tests/report/finding-policy-consumer.test.ts` (owned, in map): added `import { tmpdir } from "node:os"`; staging `mkdtemp(join(process.cwd(), ".finding-policy-consumer-"))` → `mkdtemp(join(tmpdir(), ".finding-policy-consumer-"))`; `vi.stubEnv("MUSTER_SOUL_ROOT", root)` immediately after staging (absolute staged root; cleanup via the existing finally `vi.unstubAllEnvs()` + `rm(root)`). Diff +3/−1; `git status` shows the owned file only. SC-002 end-state grep for this file: no match. Gates: pre-migration baseline `pnpm vitest run tests/report/finding-policy-consumer.test.ts` 1/1 green; post-migration same run 1/1 green twice consecutively; combined `pnpm vitest run tests/report/finding-policy-consumer.test.ts tests/scripts/check-rubric-citations.test.ts` 2 files / 21 tests passed (C-004 guard 20/20, byte-untouched — stub-leak check green); `pnpm typecheck` exit 0; `pnpm typecheck:tests` exit 0. T027 confirmation: POSITIVE — no assertion changes needed; the site-4 migration-only classification holds. The two empirical failure modes observed at site 3 (WP06 hand-back) do not reach this file: (1) this file's waiver is fingerprint-keyed (`:77` pre-migration), and `matchWaiver` matches a fingerprint waiver on fingerprint alone without `target.path` (src/core/report/finding-policy.ts:203), so out-of-root location attribution cannot break waiver matching; (2) the only committed repo fixture (`examples/baseline-and-waivers/HEARTBEAT.md`) is copied test-side into the staged root (`:58` post-migration), so the root-confined CLI reads never touch the repo fixture path directly; the file carries no location/uri assertions. Interpretations: stub placement follows the merged WP04/WP05 convention (`vi.stubEnv` directly after the staging `mkdtemp`, cf. tests/report/binding-cli.test.ts:88, binding-privacy.test.ts:166); the single-test file's own convention is inline stub/finally cleanup (kept as-is rather than beforeEach/afterEach); no verdict comment (migration site). Evidence in scratch logs `m37-wp07-baseline.log`, `m37-wp07-migrated-1.log`, `m37-wp07-migrated-2.log`, `m37-wp07-combined.log`, `m37-wp07-typecheck.log`, `m37-wp07-typecheck-tests.log`.
- 2026-12-11T18:17:23Z – omp – shell_pid=126497 – WP07 finding-policy-consumer site-4 migration landed; T027 positive (site-3 failure modes verified absent with source evidence); 1/1 x2; C-004 20/20; combined 21/21; typecheck x2 green
- 2026-12-11T18:17:25Z – omp – shell_pid=126497 – Started review via action command
- 2026-12-11T18:40:13Z – user – shell_pid=126497 – Review passed: site-4 migration verified independently. Gates re-run in lane-g: migrated file 1/1 x2, C-004 guard 20/20, combined scoped 21/21, typecheck + typecheck:tests green. T027 POSITIVE re-verified with source evidence: fingerprint-keyed waiver matches via matchWaiver fingerprint branch (finding-policy.ts:203) without target.path; committed fixture copied test-side into the staged root so the CLI never reads the repo fixture path; no location/uri assertions; stub/finally cleanup restores fully. Plants: SC-002 grep catches a staging revert (test alone does not - grep is authoritative); stub removal caught by trusted-root rejection (status 2, FILE_ERROR); broken cleanup not caught by scoped runs (vitest per-file isolation; hygiene by design). Scope clean: owned file only (+3/-1), frozen surfaces untouched, key confinement clean, no verdict comment needed (migration site; site-3 failure modes absent).
