---
cycle_number: 1
wp_id: WP03
mission_slug: declarative-rule-packs-01M8S0AT
reviewer_agent: reviewer-renata
verdict: rejected
reviewed_at: '2026-12-01T15:02:05+00:00'
affected_files:
  - path: src/core/report/validate.ts
  - path: tests/report/contract.test.ts
---

Exact d221f71 validates a native RFC rule after its case evidence and revision are falsely attributed to a rules pack. The report's native catalog entry is unchanged. Require both the case finding and any pack-specific revision to refer to a rule-pack catalog rule and valid local pack binding. Preserve all earlier schema and semantic behavior. Add a native-envelope mutation regression.
