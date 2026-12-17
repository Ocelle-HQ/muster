# Issue matrix — cli-recording-diagnostics-01M9ZMJC

Per FR-037 of the spec-kitty-mission-review skill Gate-4. One row per issue referenced in spec.md.

| Issue | Title | Verdict | Evidence ref |
|-------|-------|---------|--------------|
| #204 | [Programme] muster v2.0.0 release readiness - tracking | deferred-with-followup | Release-programme tracking issue; this mission contributes wave-2 (#228) only and adds no release work. Follow-up: v2.0.0 release readiness continues under draft PR #203 and wave-1 missions #226/#227 (BD-002). |
| #203 | Draft PR: release muster 2.0.0 | deferred-with-followup | BD-002 sequencing: wave-1 (#226/#227) resolves on dev before this draft PR merges; this mission merges after wave 1, before v2.0.0, and never gates #203. Follow-up: the v2.0.0 release itself, tracked under programme #204. |
| #226 | [M47] memory-recall-grading | deferred-with-followup | Sibling wave-1 mission; independent per BD-001 (wave-2 targets before v2.0.0, must not gate #203). Follow-up: M47 memory-recall-grading resolves on dev in its own mission. |
| #227 | [M48] tool-selection-abstention | deferred-with-followup | Sibling wave-1 mission; shared-surface coordination only. Follow-up: M48 tool-selection-abstention resolves on dev in its own mission (BD-002 sequencing). |
| #210 | [M42] cli-output-accuracy | verified-already-fixed | Issue CLOSED; this mission's diagnostics surface builds on its output-accuracy guarantees. |
| #212 | [M44] recording-policy-consistency | verified-already-fixed | Issue CLOSED (fixed by sibling mission recording-policy-consistency); this mission preserves K1 overwrite protection: assertCassetteTargets/forceDiscipline untouched, pins byte-identical (WP03/WP04 reviews). |
| #211 | [M43] cassette-integrity | verified-already-fixed | Issue CLOSED (fixed by sibling mission cassette-integrity); this mission preserves K2 digest integrity: stamping/verification untouched, cassette tests green (WP03/WP04 reviews). |
| #228 | [M49] cli-recording-diagnostics | fixed | This mission's source issue; fixed by WP01-WP04 per tasks.md (99aa1b0/a8bdfda/77f9f13/cb7a31c); mission gate green, all four WP reviews approved. |

Valid `Verdict` values: `fixed`, `verified-already-fixed`, `deferred-with-followup`, `in-mission` (being fixed by a later WP in this mission; must reach a terminal verdict before mission `done`).
