# Issue matrix — stable-test-gate-01M9DSWT

Per FR-037 of the spec-kitty-mission-review skill Gate-4. One row per issue referenced in spec.md.

| Issue | Title | Verdict | Evidence ref |
|-------|-------|---------|--------------|
| #204 | [Programme] muster v2.0.0 release readiness — tracking (M37–M45) | deferred-with-followup | spec.md mission-source paragraph: this mission is the M37 wave-1 item; Follow-up: wave 1 continues with #206, #207, #208; the release runbook stays tracked in the issue |
| #203 | feat!: release muster 2.0.0 under the @ocelle npm scope (draft PR) | deferred-with-followup | spec.md BD-004: merge gated on wave 1 landing on dev; Follow-up: mark ready/merged after #206, #207, #208 land; runbook in the PR body |
| #205 | [M37] stable-test-gate - the full suite passes or fails for the same reason every run | in-mission | this mission: branch feat/stable-test-gate; red-first evidence commit 1a9a1e1 (lane-a); the mission PR will carry Closes #205 |
| #189 | feat(release): stage packaged CLI smoke and QA evidence (PR) | verified-already-fixed | https://github.com/Ocelle-HQ/muster/pull/189 — MERGED 2026-12-03; cited in spec.md BD-004 as the landing-shape precedent only |

Valid `Verdict` values: `fixed`, `verified-already-fixed`, `deferred-with-followup`, `in-mission` (being fixed by a later WP in this mission; must reach a terminal verdict before mission `done`).
