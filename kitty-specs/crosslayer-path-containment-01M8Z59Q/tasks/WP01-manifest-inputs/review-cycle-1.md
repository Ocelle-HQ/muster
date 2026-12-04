---
affected_files: []
cycle_number: 1
mission_slug: crosslayer-path-containment-01M8Z59Q
reproduction_command:
reviewed_at: '2026-12-04T00:04:02Z'
reviewer_agent: codex
verdict: rejected
wp_id: WP01
---

---
cycle_number: 1
wp_id: WP01
mission_slug: crosslayer-path-containment-01M8Z59Q
reviewer_agent: reviewer-renata
verdict: rejected
reviewed_at: '2026-12-04T00:03:59+00:00'
affected_files:
  - path: src/crosslayer/manifest-input.ts
  - path: tests/crosslayer/unit/manifest-input.test.ts
---

A benign relative fixture with an existing regular file as an intermediate component formerly emitted the native ENOTDIR as a per-case input failure and let the next valid case run. The current reader converts that ordinary missing input to a manifest-wide rejection. In planning, preserve exit 2 with no plan bytes and the native diagnostic. Preserve the existing fail-closed behavior when a previously approved path loses identity. Add focused regression evidence with only ordinary files inside the manifest directory.
