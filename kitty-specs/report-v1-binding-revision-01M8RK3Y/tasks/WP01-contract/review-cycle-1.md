---
cycle_number: 1
wp_id: WP01
mission_slug: report-v1-binding-revision-01M8RK3Y
reviewer_agent: reviewer-renata
verdict: rejected
reviewed_at: '2026-12-01T11:20:42+00:00'
affected_files:
  - path: schemas/report-v1.json
  - path: tests/report/binding-contract.test.ts
---

# Static execution cannot declare a requested model

Both independent reviewers reproduced a portable and semantic acceptance bug at 6b7bb28. An otherwise valid static execution accepts requestedModel and temperature, although no request was made. Restrict models to live and replay rows in the portable schema. Preserve positive live and replay cases, add a focused negative and repin exact schema bytes.
