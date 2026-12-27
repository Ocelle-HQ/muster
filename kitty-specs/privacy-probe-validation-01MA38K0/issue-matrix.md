# Issue matrix — privacy-probe-validation-01MA38K0

One row per issue referenced in spec.md (repo convention: per-mission `issue-matrix.md`, cf. `kitty-specs/ci-test-typecheck-01M8J491/issue-matrix.md`). Plan carried item 1 (reviews/plan.squad.md "Carried to next phase"): #237 is a context citation in plan.md; the owning-WP rows are added here at tasks time.

| Issue | Title | Verdict | Evidence ref |
|-------|-------|---------|--------------|
| #237 | [M55] privacy-probe-validation — prevent a passing privacy verdict when private facts cannot be resolved | in-mission | Owning WPs WP01-WP05 (`tasks.md` Requirements Coverage Summary); acceptance evidence lands with WP04 (`tests/integration/memory/invalid-probe-evidence.test.ts` + `tests/fixtures/memory/privacy-invalid/**`); terminal verdict (`fixed`) owed at mission review post-merge |
| #204 | Release programme (wave 1 context) | deferred-with-followup | Programme tracking remains in #204; this mission resolves on `dev` before PR #203 merges (C-005, spec.md Mission Source) |
| #211 | Cassette-integrity checks (preserve) | verified-already-fixed | Shipped via PR #225 (mission cassette-integrity-01M9XE8E); preserved untouched by C-004 — no WP edits `src/core/cassette/**` or `src/cli/memory-cassette.ts` |

Valid `Verdict` values: `fixed`, `verified-already-fixed`, `deferred-with-followup`, `in-mission` (being fixed by a later WP in this mission; must reach a terminal verdict before mission `done`).

PR #203 (dev→main) is a PR reference, not an issue — per the step-contract issue-matrix heads-up it is non-gating and needs no row.