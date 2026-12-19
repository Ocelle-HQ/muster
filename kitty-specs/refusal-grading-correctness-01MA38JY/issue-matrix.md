# Issue matrix — refusal-grading-correctness-01MA38JY

One row per issue referenced in spec.md (repo convention: per-mission `issue-matrix.md`, cf. `kitty-specs/ci-test-typecheck-01M8J491/issue-matrix.md`). The analyze gate's heads-up (#3469) flagged #234 as cited bare with no row; this matrix is orchestrator bookkeeping at implement start (M51 R-6 precedent — not a WP owned_file).

| Issue | Title | Verdict | Evidence ref |
|-------|-------|---------|--------------|
| #234 | [M52] refusal-grading-correctness — recognise genuine abstentions and explicit block tokens across both graders | in-mission | Owning WPs WP01-WP04 (`tasks.md` Requirements Coverage Summary); acceptance evidence lands with WP04 (`qa/refusal-evidence/**`); terminal verdict (`fixed`) owed at mission review post-merge |
| #204 | Release programme (wave 1 context) | deferred-with-followup | Programme tracking remains in #204; this mission resolves on `dev` before PR #203 merges (Branch Contract) |

Valid `Verdict` values: `fixed`, `verified-already-fixed`, `deferred-with-followup`, `not-applicable`, `in-mission` (being fixed by a later WP in this mission; must reach a terminal verdict before mission `done`).

PR #203 (dev→main) is a PR reference, not an issue — non-gating, no row. #226/#227/#233/#237 are context-only citations in this mission's artifacts — non-gating per the step-contract heads-up; `issue-matrix.json` records them with `verified-already-fixed` / `not-applicable` verdicts, and this human table carries no rows for them (analysis-report.md informational notes).