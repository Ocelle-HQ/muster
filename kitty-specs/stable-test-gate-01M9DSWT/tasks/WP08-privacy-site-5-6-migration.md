---
work_package_id: WP08
title: "privacy site migration (sites 5 + 6)"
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
- T029
- T030
- T031
phase: "Phase 3 - Staging migration & redesigns"
model: sonnet
execution_mode: code_change
owned_files:
- tests/report/privacy.test.ts
authoritative_surface: tests/report/privacy.test.ts
agent: "omp"
shell_pid: "126497"
history:
- "Created by the orchestrator (ocelle-design tasks phase) for mission stable-test-gate-01M9DSWT"
---

# WP08 — privacy site migration (sites 5 + 6)

## Objective

IC-04 for `tests/report/privacy.test.ts` — one owner for both of the file's staging sites (same
owner, no shared-file protocol needed): migrate site 6 off the repo root, and record the site-5
keep verdict as an in-file comment.

## Site facts (spec site table rows 5 + 6)

- **Site 6** (`:103`, `privacy-mixed-host-`): command exercised `check` (+`--report`) —
  root-confined → migrate onto `tmpdir()` + absolute stub. This is the site the issue itself
  cited (`privacy.test.ts:103` mkdtemps in `process.cwd()`).
- **Site 5** (`:63`, `privacy-path-`, local mode only): command exercised `behave run` — **keep
  under cwd**. The `it.each(["local","external"])` parameterization (`:62-100`) proves privacy in
  both identity namespaces (in-root project vs out-of-root external); migrating the local case
  collapses both modes into the external namespace and the test silently stops proving what its
  name claims. `behave` is not root-confined (`makeSoulInput` only from check
  `src/cli/index.ts:2866` / resolve `:2895`), so FR-002 does not gate this site.

## Procedure

### T029 — Site-6 migration + stub

- `mkdtemp(join(process.cwd(), "privacy-mixed-host-"))` → `mkdtemp(join(tmpdir(), …))` (from
  `node:os`).
- `vi.stubEnv("MUSTER_SOUL_ROOT", <absolute staged root>)` — absolute (a relative value fails by
  design, `src/cli/soul-input.ts:10-16`); cleanup per file convention.
- The local-mode branch of site 5's staging is **not** touched (keep verdict).

### T030 — Site-5 keep-verdict comment

Add a comment at the site-5 staging region documenting the keep verdict (plan-squad R2-06:
in-scope documentation of the staging-location verdict, inside NFR-003's staging zone):
namespace-contrast reason, `behave` not root-confined, and the residual note — `privacy-path-` is
not in `BASE_EXCLUDES`, so the kept site stays a race surface protected by FR-001's tolerance and
FR-005's read tolerance (not by migration). The comment must prevent a future engineer from
"migrating" site 5 and collapsing the contrast.

### T031 — Verification

- File green; `pnpm typecheck:tests` green.
- The `it.each(["local","external"])` contrast still proves both namespaces (local case still
  under cwd, external case unaffected).
- Site 6's staging no longer matches the cwd grep; site 5's mode-conditional staging still does
  (expected — it is a kept site, SC-002 end state: kept sites are 5 and 7 only).
- Stub cleanup verified (no env leak into sibling files).
- Hand back: diff, runs, typecheck output.

## Constraints

- Own only `tests/report/privacy.test.ts`. No `src/` changes (NFR-003); stub-only `MUSTER_SOUL_ROOT`
  usage (C-003); no new dependencies; C-004 guard untouched.

## Activity Log

- 2026-12-11T18:42:24Z – omp – shell_pid=126497 – Assigned agent via action command

- 2026-12-11T18:53:19Z – omp – shell_pid=126497 – IMPLEMENTED; handed back for orchestrator commit (no git/status/GitHub writes). Files changed: `tests/report/privacy.test.ts` (owned, in map) only — +11/−1. T029 (site 6, `privacy-mixed-host-`): `mkdtemp(join(process.cwd(), …))` → `mkdtemp(join(tmpdir(), …))` + `vi.stubEnv("MUSTER_SOUL_ROOT", root)` immediately after (absolute staged root per `src/cli/soul-input.ts:10-16`; `tmpdir` was already imported); cleanup via the pre-existing `afterEach(vi.unstubAllEnvs)` + finally `rm(root)`. T030 (site 5, `privacy-path-`): inert 9-line keep-verdict comment above the mode-conditional staging (namespace-contrast reason, `behave` not root-confined — makeSoulInput only from check `src/cli/index.ts:2866` / resolve `:2895`, FR-002 residual note re BASE_EXCLUDES/FR-001/FR-005, do-not-migrate instruction); comment text deliberately avoids reproducing the literal grep pattern so SC-002 output stays clean. Red-first evidence: pre-change `rg -n "mkdtemp\(join\((mode|process)" tests/report/privacy.test.ts` → `:63` (mode-conditional, site 5) and `:103` (plain cwd, site 6); the literal single-mode pattern matched `:103` only. Gates: `pnpm vitest run tests/report/privacy.test.ts` 6/6 green twice consecutively; `pnpm vitest run tests/scripts/check-rubric-citations.test.ts` 20/20 (byte-untouched — `git status` shows the owned file only); combined scoped run of both files 26/26 (stub-leak check: no env leak into the C-004 guard); `pnpm typecheck` exit 0; `pnpm typecheck:tests` exit 0. SC-002 end-state grep, verbatim: `72:  const root = await mkdtemp(join(mode === "local" ? process.cwd() : tmpdir(), "privacy-path-"));` — exactly one match, site 5 only (line shifted 63→72 by the comment insert; site-table row cites `:63`); site 6 no longer matches, including the literal single-mode pattern. Cross-check vs site table: matches expectation — site 5 kept (mode-conditional staging remains, invisible to the literal pattern), site 6 migrated with stub; kept sites are 5 and 7 only (site 7 is WP09's file, not in this lane). No disagreement. Deviation protocol not triggered: the `it.each(["local","external"])` contrast is intact (both modes still run; local case still under cwd, external case untouched); no assertion required a change — the site-6 `inputId` `^rfc1:private:` assertion holds post-migration because the mixed-case hostname basename is scrubbed in the external namespace too (empirically confirmed by the green runs); site-5/site-6 verdicts stand. No interpretations beyond the prompt.
- 2026-12-11T18:55:22Z – omp – shell_pid=126497 – WP08 sites 5+6 privacy landed: site-6 migrated (tmpdir+abs stub), site-5 inert keep-verdict comment; SC-002 grep 1 match (site 5, agrees site table); 6/6 x2; combined 26/26; C-004 20/20; typecheck x2 green
- 2026-12-11T18:55:25Z – omp – shell_pid=126497 – Started review via action command
- 2026-12-11T19:13:02Z – user – shell_pid=126497 – Review passed: site-6 migrated (tmpdir+absolute MUSTER_SOUL_ROOT stub, +11/-1, tests/report/privacy.test.ts only); SC-002 grep 1 match (:72 site 5 kept, literal pattern clean); site-5 comment audited accurate+inert (makeSoulInput only check :2866/resolve :2895; privacy-path- not in either BASE_EXCLUDES; FR-001/FR-005 ENOENT tolerances present; pattern-avoidance is legitimate gate hygiene, not concealment); ^rfc1:private: holds via case-insensitive external-namespace scrub (sentinel probe: deterministic post-migration vs random project-namespace digest if reverted); gates re-run: 6/6 x2, 20/20 C-004, 26/26 combined, typecheck+typecheck:tests exit 0; plants a-d recorded on scratch; no frozen-surface edits; key confinement clean. --force used because concurrent WP06 lane-f merge (03420e0, disjoint file) advanced the mission branch after lane-h was cut; WP08 surface f2f645c unchanged.
