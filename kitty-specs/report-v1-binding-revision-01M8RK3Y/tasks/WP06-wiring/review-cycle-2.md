---
cycle_number: 2
wp_id: WP06
mission_slug: report-v1-binding-revision-01M8RK3Y
reviewer_agent: reviewer-renata
verdict: rejected
reviewed_at: '2026-12-01T12:03:22+00:00'
affected_files:
  - path: src/cli/index.ts
  - path: src/cli/report/writer.ts
  - path: tests/report/binding-cli.test.ts
---

# Match the captured external bytes across harmless path spelling differences

At ee2ba86, the Heartbeat CLI keeps an explicit dot segment in an absolute external manifest argument while its native loader records the equivalent path without the segment. Exact-string matching misses the primary observation and reopens the manifest after grading. Match the native primary path while preserving parent traversal and other path syntax whose resolution may be meaningful. Add a benign replacement regression and compare the raw filename and identity.
