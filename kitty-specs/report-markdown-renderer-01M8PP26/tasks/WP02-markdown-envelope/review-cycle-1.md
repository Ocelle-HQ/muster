---
cycle_number: 1
wp_id: WP02
mission_slug: report-markdown-renderer-01M8PP26
reviewer_agent: reviewer-renata
verdict: rejected
reviewed_at: '2026-11-30T17:20:21+00:00'
affected_files:
  - path: src/core/report/markdown.ts
  - path: tests/report/markdown-envelope.test.ts
---

# WP02 independent review, cycle 1

Request changes on `868c4bf`.

The v1 validator allows repeated suite and case IDs. A valid test envelope with two suites named `same`, each with a case named `same` and a distinct finding, displays both detached rule-catalog owners as `Suite same / Case same`. The rendered cases cannot be identified from those owners. Authored IDs containing separators can also obscure boundaries. Make the original suite and case ordinals visible in both the displayed headings and finding-owner references, preserving case sort order, opaque IDs, and their native owners. Add a regression with repeated identifiers. Preserve the schema and the existing exact-byte witness checks.

All 35 focused tests passed. Independently removing the exact-body checksum rejection made its intended ownership-witness control fail.
