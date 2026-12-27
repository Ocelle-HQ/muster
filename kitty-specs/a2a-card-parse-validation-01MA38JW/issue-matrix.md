# Issue matrix — a2a-card-parse-validation-01MA38JW

Per FR-037 of the spec-kitty-mission-review skill Gate-4. One row per issue referenced in spec.md.

| Issue | Title | Verdict | Evidence ref |
|-------|-------|---------|--------------|
| #233 | [M51] a2a-card-parse-validation | in-mission | This mission's source issue (QA3-003); the fix lands across WP01–WP04 per tasks.md (boundary parse result, suite-grader input error, CLI surfaces, offline aggregation regression); verdict flips to `fixed` at merge into `dev`. |
| #204 | [Programme] muster v2.0.0 release readiness - tracking | deferred-with-followup | Release-programme tracking issue; this mission is wave 1 on `dev` (BD-1 + plan branch contract): it resolves on `dev` before programme #204 merges PR #203 (dev→main) and adds no release work. Follow-up: v2.0.0 release readiness continues under the programme and draft PR #203. |
| #203 | Draft PR: release muster 2.0.0 | deferred-with-followup | PR reference only — this mission's PR is independent of #203's merge (BD-1) and must resolve on `dev` before #203 (dev→main) merges; no in-mission fix owed. Follow-up: the v2.0.0 release itself, tracked under programme #204. |

Valid `Verdict` values: `fixed`, `verified-already-fixed`, `deferred-with-followup`, `in-mission` (being fixed by a later WP in this mission; must reach a terminal verdict before mission `done`).