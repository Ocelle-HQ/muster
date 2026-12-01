---
cycle_number: 1
wp_id: WP01
mission_slug: cassette-sop-crosslayer-01M8PVA7
reviewer_agent: reviewer-renata
verdict: rejected
reviewed_at: '2026-11-30T18:43:05+00:00'
affected_files:
  - path: src/cli/memory-cassette.ts
  - path: tests/cassette/sop.test.ts
---

# WP01 independent review, cycle 1

Changes requested on `518521d`. A recorded case with a consistently malformed hostname can exit 0 and expose that invalid value as provenance. Reject malformed host or port before dispatch with a safe configuration message. Keep valid hostname and numeric port forms and bracketed IPv6, with no invented full endpoint. Add a real CLI malformed-metadata test and positive controls. Seven existing tests passed, and independently removing the stale-case override failed the missing judge-B control.
