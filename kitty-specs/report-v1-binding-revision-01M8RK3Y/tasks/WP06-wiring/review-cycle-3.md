---
cycle_number: 3
wp_id: WP06
mission_slug: report-v1-binding-revision-01M8RK3Y
reviewer_agent: reviewer-renata
verdict: rejected
reviewed_at: '2026-12-01T12:06:49+00:00'
affected_files:
  - path: src/cli/index.ts
  - path: src/cli/report/writer.ts
  - path: tests/report/binding-cli.test.ts
---

# Use the native primary manifest path for captured identity

At 4e57875 a Heartbeat external manifest with repeated interior separators is normalized by its actual native loader, then missed by generic capture matching. The independent arbiter confirms the correct localized approach: match Heartbeat's resolved native primary path for report identity, without globally normalizing parent-sensitive paths or Windows namespaces. Regressions must cover external replacement with dot, repeated interior separator, and native-resolved parent spelling. Preserve the opposite raw-reader traversal proof.
