---
cycle_number: 1
wp_id: WP02
mission_slug: package-exports-and-image-01M8RT5M
reviewer_agent: reviewer-renata
verdict: rejected
reviewed_at: '2026-12-01T13:11:02+00:00'
affected_files:
  - path: scripts/prepare-image.mjs
---

Exact product 78a4f96cd41ee95ec66c48a0805affef1a3eddd2. A local correctly hashed tarball containing raw package manifest version ["1.2.3"] passed RegExp coercion and created image context with a JSON array version. Reject nonstring version before validation or context creation. Add a negative control proving no output, and verify exact accepted version and archive controls continue to pass.
