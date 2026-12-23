---
cycle_number: 1
wp_id: WP06
mission_slug: report-v1-binding-revision-01M8RK3Y
reviewer_agent: reviewer-renata
verdict: rejected
reviewed_at: '2026-12-01T11:59:04+00:00'
affected_files:
  - path: src/cli/index.ts
  - path: src/cli/report/writer.ts
  - path: tests/report/binding-cli.test.ts
  - path: tests/report/binding-privacy.test.ts
---

# Bind evidence only to the actual input and execution

At 0fced010, CTS synthesizes static evidence for missing cases that never reached the native checker. Track graded CTS slots and report static only where observed. Preserve failing results and native status. An external primary input can also be reopened after grading for its digest-based identity. A replacement during an admitted offline call pairs the prior captured bytes with a different filename and input ID. Use the already observed primary source digest when available, and keep the normal filename, privacy and writer ownership behavior. Finally, do not hash a raw protected case or member name into a newly public finding key. Omit that component or use a policy-safe local alias independent of the protected literal. Add red-first controls for all three.
