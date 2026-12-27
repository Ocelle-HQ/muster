---
cycle_number: 1
wp_id: WP02
mission_slug: baseline-and-waivers-01M8RT5M
reviewer_agent: reviewer-renata
verdict: rejected
reviewed_at: '2026-12-01T13:15:03+00:00'
affected_files:
  - path: src/cli/report/behavioral.ts
  - path: tests/report/finding-attribution.test.ts
---

Exact product 0f1b0b4d579cce2586bb06ce625e2a12a593a485. The native Tools runner returns early on an invalid MCP descriptor before lint/drift/expectation can determine the verdict. The projected attribution incorrectly makes contextual lint causal or invents an unmet expect: fail, leaving residual exit 1 after the actual blocking descriptor finding is waived. Mark only causes actually evaluated in that native early return. Prove ordinary valid descriptor drift and expected-negative behavior separately, preserving report JSON and native outputs.
