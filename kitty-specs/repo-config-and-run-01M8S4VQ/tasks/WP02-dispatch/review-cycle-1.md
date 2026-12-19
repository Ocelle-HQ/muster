---
cycle_number: 1
wp_id: WP02
mission_slug: repo-config-and-run-01M8S4VQ
reviewer_agent: reviewer-renata
verdict: rejected
reviewed_at: '2026-12-01T16:50:03+00:00'
affected_files:
  - path: src/cli/index.ts
  - path: src/adapters/memory/index.ts
  - path: tests/repo/dispatch.test.ts
---

Independent correctness requested changes on 1f13fa35a360a603083409cb81bfb04be47c6c0e.

A Memory manifest with one declared recall case and an empty probe JSON reports a skipped case and exits 0 offline. The native probe reader requires fixture paths and a run count. Validate the same captured bytes through the native shape check before recording skips. A malformed probe must return exit 2 with no invented skipped case, while a valid offline probe must still yield its actual skipped ID without constructing a client. Inspect other offline shape admission for the same contract failure, and retain the existing Memory behavior for direct command callers.
