# Issue matrix — cli-recording-diagnostics-01M9ZMJC

Per FR-037 of the spec-kitty-mission-review skill Gate-4. One row per issue referenced in spec.md.

| Issue | Title | Verdict | Evidence ref |
|-------|-------|---------|--------------|
| #204 | [Programme] muster v2.0.0 release readiness - tracking | not-applicable | Release-programme tracking issue; context only; this mission adds no release work. |
| #203 | Draft PR: release muster 2.0.0 | not-applicable | BD-002: wave-1 (#226/#227) resolves on dev before this draft PR merges; PR reference, no in-mission fix. |
| #226 | [M47] memory-recall-grading | not-applicable | Sibling wave-1 mission; independent per BD-001 (wave-2 targets before v2.0.0, must not gate #203). |
| #227 | [M48] tool-selection-abstention | not-applicable | Sibling wave-1 mission; shared-surface coordination only. |
| #210 | [M42] cli-output-accuracy | verified-already-fixed | Issue CLOSED; this mission's diagnostics surface builds on its output-accuracy guarantees. |
| #212 | [M44] recording-policy-consistency | not-applicable | Issue CLOSED; sibling mission (recording-policy-consistency); adjacent context. |
| #211 | [M43] cassette-integrity | not-applicable | Issue CLOSED; sibling mission (cassette-integrity); adjacent context. |
| #228 | [M49] cli-recording-diagnostics | in-mission | This mission's source issue; fixed by WP01-WP04 per tasks.md. |

Valid `Verdict` values: `fixed`, `verified-already-fixed`, `deferred-with-followup`, `in-mission` (being fixed by a later WP in this mission; must reach a terminal verdict before mission `done`).
