---
cycle_number: 1
wp_id: WP02
mission_slug: claude-subagent-adapter-01M8RCC3
reviewer_agent: reviewer-renata
verdict: rejected
reviewed_at: '2026-12-01T12:58:45+00:00'
affected_files:
  - path: src/cli/index.ts
  - path: tests/claude-subagent/cli.test.ts
  - path: site/src/content/docs/reference/cli.md
---

Exact product bd87e9e0d5843ff3f8d052105ff61179a0d2fa9f. Independent 36 tests passed and the own-tree warning totals match. The real CLI emitted Markdown under the input tree on first invocation (exit 0). An identical second invocation graded that generated report as an invalid agent (exit 1).
Reject equal/nested report destinations before writing when Markdown is requested. Include relative and resolved alias cases and leave JSON and JUnit-only reports supported. Keep unrelated user Markdown in native inventory. Add repeating invocation evidence with stable output/status and no generated file, document the boundary, and rerun citation and targeted checks.
