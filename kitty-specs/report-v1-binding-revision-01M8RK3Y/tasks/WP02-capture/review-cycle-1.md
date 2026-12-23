---
cycle_number: 1
wp_id: WP02
mission_slug: report-v1-binding-revision-01M8RK3Y
reviewer_agent: reviewer-renata
verdict: rejected
reviewed_at: '2026-12-01T11:28:39+00:00'
affected_files:
  - path: src/core/report/binding.ts
  - path: tests/report/binding-capture.test.ts
---

# Capture identity before awaiting a relative read

The exact 85229af async wrapper can read one relative file and resolve that same string against a different cwd after await. Independent offline reproduction bound root package bytes to site/package.json. Freeze the path for active observation at the native read invocation and retain the original no-capture path. Add a scoped benign cwd control in an isolated process or restore cwd reliably.
