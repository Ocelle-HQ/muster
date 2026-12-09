---
cycle_number: 1
wp_id: WP02
mission_slug: report-sarif-projection-01M8S0AT
reviewer_agent: reviewer-renata
verdict: rejected
reviewed_at: '2026-12-01T14:47:49+00:00'
affected_files:
  - path: src/core/report/projections/sarif.ts
  - path: tests/report/sarif.test.ts
---

Exact 844d20d. Native offline Tools lint and three selection trials share a case. The projection lost the known static missing-required-section result because of the behavior exclusion. Preserve recognized catalog-backed native static Tools diagnostics within mixed cases, keep behavioral and unknown exclusions visible, and prove direct and merged outputs using an actual locally simulated native run.
