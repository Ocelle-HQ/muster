# Issue matrix — secure-dependencies-01M9DZT6

Per FR-037 of the spec-kitty-mission-review skill Gate-4. One row per issue referenced in spec.md.

| Issue | Title | Verdict | Evidence ref |
|-------|-------|---------|--------------|
| #204 | [Programme] muster v2.0.0 release readiness — tracking (M37–M45) | deferred-with-followup | Programme closeout remains tracked in #204; wave 2 and the publication gate follow this mission. |
| #203 | feat!: release muster 2.0.0 under the @ocelle npm scope | deferred-with-followup | The release itself stays in draft PR #203; wave 1 (incl. this mission) must land on dev before it is marked ready. |
| #205 | [M37] stable-test-gate — the full suite passes or fails for the same reason every run | deferred-with-followup | Follow-up: #205 owns the M37 mission (in flight, wave 1). |
| #207 | [M39] changelog-accuracy — the CHANGELOG tells the true version history, including the scope rename | deferred-with-followup | Follow-up: #207 owns the M39 mission (OQ-1 decided option (b); in flight). |
| #208 | [M40] deprecation-window — the MUSTER_BASE_URL deprecation message is true at v2.0.0 and states a removal window | deferred-with-followup | Follow-up: #208 owns the M40 mission (OQ-2 decided option (b); in flight). |
| #206 | [M38] secure-dependencies — the security pins the pinned pnpm honours actually hold, and the published dependency tree carries no known advisories | in-mission | This mission's source issue; in-mission until merge, then fixed (tasks.md issue-matrix gate rule). |
| #189 | feat(release): stage packaged CLI smoke and QA evidence | verified-already-fixed | Merged to dev at ace13a6; prior-mission shape cited by BD-004. |
| #39 | chore(deps): pin esbuild to 0.28.1 to clear Dependabot security alerts | verified-already-fixed | Merged 2026-06-16; origin of the esbuild pin this mission migrates to pnpm-workspace.yaml. |
| #183 | feat(package): ship supported report imports and a non-root image | verified-already-fixed | Merged 2026-12-01 (closes #150); package ship-surface work; pin origin per spec.md. |

Valid `Verdict` values: `fixed`, `verified-already-fixed`, `deferred-with-followup`, `in-mission` (being fixed by a later WP in this mission; must reach a terminal verdict before mission `done`).
