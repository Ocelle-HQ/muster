# Decision Moment `01M9E0HBEJ0RM7P42ZAKTB2NCQ`

- **Mission:** `stable-test-gate-01M9DSWT`
- **Origin flow:** `specify`
- **Slot key:** `od-002`
- **Input key:** `od-002`
- **Status:** `resolved`
- **Created:** `2026-12-09T18:20:02.386551+00:00`
- **Resolved:** `2026-12-09T18:20:04.537984+00:00`
- **Resolved by:** `MOES-Media`
- **Opened by:** `omp-orchestrator`
- **Other answer:** `false`

## Question

Site 7 (rule-pack-cli.test.ts:22) cannot migrate its staged checked input to tmpdir: prepareRulePackCheck requires project-relative input to io.repo?.root ?? io.cwd, which MUSTER_SOUL_ROOT does not move, and RunCliOptions has no cwd seam. FR-002/SC-002/acceptance wording is unsatisfiable at this site without a src change or amendment. Squad R2-01 (SEV5), refutation-verified R3-a.

## Options

- a: keep site 7 under cwd with stated reason; amend FR-002/SC-002/acceptance wording; no src change
- b: add minimal src seam (repo-root injection); reopens NFR-003 scope
- c: drop rule-pack from migration scope with documented rationale

## Final answer

a: keep site 7 under cwd with stated reason; amend FR-002/SC-002/acceptance wording; no src change

## Rationale

No src seam needed; NativeRepoContext injection heavier than it looks and conflicts NFR-003; keep-with-reason is an established verdict shape (site 5 precedent).

## Change log

- `2026-12-09T18:20:02.386551+00:00` — opened
- `2026-12-09T18:20:04.537984+00:00` — resolved (final_answer="a: keep site 7 under cwd with stated reason; amend FR-002/SC-002/acceptance wording; no src change")
