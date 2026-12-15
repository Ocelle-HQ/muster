---
work_package_id: WP03
title: Add the CI audit guard
dependencies: []
requirement_refs:
- BD-002
- FR-005
- SC-004
- SC-005
tracker_refs: ['#206']
planning_base_branch: feat/secure-dependencies
merge_target_branch: feat/secure-dependencies
branch_strategy: Planning artifacts for this mission were generated on feat/secure-dependencies. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/secure-dependencies unless the human explicitly redirects the landing branch.
subtasks:
- T013
- T014
- T015
- T016
agent: "omp"
history: []
agent_profile: node-norris
authoritative_surface: .github/workflows/ci.yml
create_intent: []
execution_mode: code_change
model: task:high
owned_files:
- .github/workflows/ci.yml
tags: []
shell_pid: "2243522"
---

# Work Package WP03 — Add the CI audit guard

## Goal

Add `pnpm audit --prod` to CI so a prod-advisory regression fails the PR (BD-002 / OQ-B). The exact
command, default audit-level low, fail-closed (no flags). This is a `run:` step in an existing job —
**not** a new `uses:` (actions stay SHA-pinned; no new dependency).

## Read first

- `kitty-specs/secure-dependencies-01M9DZT6/spec.md` — FR-005, SC-004, SC-005, BD-002.
- `kitty-specs/secure-dependencies-01M9DZT6/plan.md` — IC-03 + the carried spec-squad items
  (fork-PR placement; red-first captures the audit table).
- `kitty-specs/secure-dependencies-01M9DZT6/research.md` — the audit-endpoint outage claim and the
  legacy-endpoint risk (pnpm/pnpm#11265).
- `kitty-specs/secure-dependencies-01M9DZT6/tasks.md` — WP03 subtasks T013–T016 (the audit-step
  position + name, the red-first plant, the risk-note hand-back) + the implement-phase orchestration
  rules.
- The implement rules file in the session scratchpad.

## Hard rules

- Edit **only** `.github/workflows/ci.yml`.
- Placement: the **build-test** job — it has no `if:` and runs on every `pull_request` including
  forks. Position the step immediately after the CLI smoke step (the last of the eight) with name
  `Audit prod dependencies`. Do **not** put the step in the sonarcloud job, whose `if:` (ci.yml:58-60)
  restricts it to same-repo PRs (spec-squad carry item 1).
- The step is the exact command `pnpm audit --prod`, no additional flags (fail-closed; default
  audit-level low). Do not add `continue-on-error`, `|| true`, or a downgrade to a non-blocking warning.
- Do not commit, push, dispatch a workflow or write to GitHub. Work in the lane, capture evidence,
  stop and report.

## Evidence (red-first plant)

- T015 (SC-005): this lane carries the **pre-refresh** lockfile (WP02 is independent), so running
  the guard command here fails — capture exit 1 + the 11-vulnerability audit **table**. That plant
  proves the gate catches the regression class it claims to.
- Note the known risk (T016): stock 10.27.0 queries the legacy registry audit endpoint
  (`pnpm.cjs:127528`), which npm retired once (2026-04-15, HTTP 410, intermittent; pnpm/pnpm#11265)
  and reverted "for now"; the failure mode `ERR_PNPM_AUDIT_BAD_RESPONSE` is distinguishable from
  advisory findings. Document it in the ci.yml step comment (in-lane); record the exact PR-body
  risk-note text in the lane report for the orchestrator to paste at PR time (the PR body is a `gh`
  write — hand-back, not in-lane). Residual risk, not mitigated in-spec.

## Done when

T013–T016 complete in the lane; the audit step is in build-test with the red-first plant captured;
`ci.yml` only; report to the orchestrator (scope + key checks, commit, independent reviewer).

## Activity Log
- 2026-12-12T11:50:45Z – omp – shell_pid=126486 – Assigned agent via action command
- 2026-12-12T12:08:18Z – omp (M38WP03Implementer) – T013–T016 complete in lane-c. Files changed: `.github/workflows/ci.yml` ONLY (owned; +11 lines, 0 deletions — one comment block + the `Audit prod dependencies` run-step appended after the CLI smoke step in build-test; sonar job untouched). No out-of-map edits. Gates: `pnpm audit --prod` via heavy → exit 1, "11 vulnerabilities found / Severity: 2 low | 2 moderate | 7 high" (T015 red-first plant, full advisory table in /tmp/m38-WP03-red-audit.log — all 11 fast-uri rows via `.>ajv>fast-uri`, GHSA links included); YAML re-parse of ci.yml → build-test has no `if:`, 9 steps, audit step last, `run: pnpm audit --prod`, no `uses:`/`continue-on-error`/flags (T013/T014); lane `git status` → only ci.yml modified, lockfile still pre-refresh (fast-uri@3.1.2 at :949/:2671/:2984). T016: legacy-endpoint risk documented in the ci.yml step comment (in-lane); PR-body risk-note text recorded in the lane report (hand-back). Interpretations: (1) the 11.x shim's "pnpm field no longer read" WARN in the plant log is the documented benign pre-migration artifact (research.md environment notes) — the shim auto-switched to the pinned 10.27.0 (`pnpm --version` → 10.27.0); (2) step comment uses ASCII `--` to match the file's pre-existing ASCII-only style; the one non-ASCII line (ci.yml:73) is pre-existing and untouched. No commits, no GitHub writes — hand-back to orchestrator.
- 2026-12-12T12:13:39Z – omp – shell_pid=126486 – WP03: pnpm audit --prod guard (fail-closed, no extra flags) added to build-test immediately after the CLI smoke step; sonar job untouched (fork-skipping if: kept, no audit step). Red-first plant via heavy: exit 1, 11 vulns (2 low | 2 moderate | 7 high), all fast-uri via ajv with GHSA links, correct reason (advisory findings, not a registry error). Placement verified by YAML re-parse: build-test has no if:, 9 steps, audit last. Risk note in step comment; PR-body risk-note text captured in lane report for PR time (hand-back).
- 2026-12-12T12:13:41Z – omp – shell_pid=2243522 – Started review via action command
- 2026-12-12T13:04:51Z – user – shell_pid=2243522 – Review passed: audit step verified in build-test (last of 9 steps, no if:, exact pnpm audit --prod, no uses:/continue-on-error/flags); sonar job untouched; red-first plant re-run via heavy reproduces exit 1 with 11 fast-uri vulns via ajv (2 low|2 moderate|7 high, GHSA table, no registry error); ci.yml only, frozen surfaces untouched, keys clean; issue-matrix filled (Gate-4 prerequisite for first approval).
