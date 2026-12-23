---
cycle_number: 2
wp_id: WP02
mission_slug: report-v1-binding-revision-01M8RK3Y
reviewer_agent: reviewer-renata
verdict: rejected
reviewed_at: '2026-12-01T11:31:39+00:00'
affected_files:
  - path: src/core/report/binding.ts
  - path: tests/report/binding-capture.test.ts
---

# Preserve the opened access path in the observation

At cf986db the read preserves native access semantics, but observation normalizes the source path and can label one file's digest as another. Preserve the anchored access sequence through observation, with matching assertions for sync and async. When a later report consumer cannot safely expose that access path as a portable canonical filename, project an opaque or omitted ID instead of compressing it into a different filename. No second source-path read.
