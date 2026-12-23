---
cycle_number: 1
wp_id: WP02
mission_slug: scope-migration-01M8RGQD
reviewer_agent: reviewer-renata
verdict: rejected
reviewed_at: '2026-12-01T10:13:23+00:00'
affected_files:
  - path: scripts/release-guard.mjs
  - path: tests/scripts/release-guard.test.ts
---

# Prior publication verification

Verdict: changes requested on 7d31af2.

The next-head OIDC path currently accepts the preceding npm package and tag before confirming its GitHub Release and signed provenance. A partial cutover that fails after npm publishes could therefore escape the retry gate when main advances. Verify the preceding version and tagged SHA before permitting a new publish, and exercise missing-release and invalid-signature controls on a different main SHA.
