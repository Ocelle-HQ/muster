---
cycle_number: 1
wp_id: WP05
mission_slug: report-v1-binding-revision-01M8RK3Y
reviewer_agent: reviewer-renata
verdict: rejected
reviewed_at: '2026-12-01T11:29:20+00:00'
affected_files:
  - path: src/cli/report/static.ts
  - path: tests/report/finding-identity.test.ts
---

# Distinguish missing required TOOLS sections

At 2ddfdde the native stable section name is omitted from the missing-required-section fingerprint. Restoring overview makes the still-missing tools inherit the former overview key. Retain the native allowlisted section discriminator for that rule and demonstrate that restoring one section does not re-key the other. Preserve diagnostic messages and locations.
