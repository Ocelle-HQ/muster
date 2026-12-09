---
cycle_number: 1
wp_id: WP03
mission_slug: baseline-and-waivers-01M8RT5M
reviewer_agent: reviewer-renata
verdict: rejected
reviewed_at: '2026-12-01T13:32:44+00:00'
affected_files:
  - path: src/cli/report/policy-options.ts
  - path: tests/report/finding-policy-cli.test.ts
---

Exact 7d91e287. A waiver active for the strict RFC check was removed when the identical source file was evaluated with --mode permissive and --prune-waivers. Prune requires complete strict eligible inventory. Reject narrowed routes before any run or output, preserve the original bytes, and test that strict default still succeeds. Review similar mode switches and keep supported no-policy behavior.
