# Issue matrix — unified-report-envelope-01M8PCZ0

Per FR-037 of the spec-kitty-mission-review skill Gate-4. One row per issue referenced in spec.md.

| Issue | Title | Verdict | Evidence ref |
|-------|-------|---------|--------------|
| #91 | Unified report output programme | deferred-with-followup | M10 only. Renderers and aggregation track in #93–96. |
| #92 | Unified report envelope and JSON emitters | fixed | WP01–WP05, BD-001, independent verification, and release proof at 0af65ae. |
| #90 | Live SOP transcript provenance | verified-already-fixed | Cassette core PR #105 included the provenance fix. Legacy JSON stays unchanged. |
| #58 | Spec Kitty profile adapter | verified-already-fixed | Main contains 65490f6 and PR #68 follow-up. |
| #59 | Enable behavioral skills execution | verified-already-fixed | Main contains a46148b through PR #72. |
| #109 | Skills discrimination control PR | verified-already-fixed | Main contains 37782d5 through PR #109. |

Valid `Verdict` values: `fixed`, `verified-already-fixed`, `deferred-with-followup`, `in-mission` (being fixed by a later WP in this mission; must reach a terminal verdict before mission `done`).
