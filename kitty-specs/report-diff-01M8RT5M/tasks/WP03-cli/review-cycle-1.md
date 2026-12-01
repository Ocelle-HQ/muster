---
cycle_number: 1
wp_id: WP03
mission_slug: report-diff-01M8RT5M
reviewer_agent: reviewer-renata
verdict: rejected
reviewed_at: '2026-12-01T13:22:17+00:00'
affected_files:
  - path: src/cli/report/diff.ts
  - path: tests/report/diff-cli.test.ts
---

Exact product d13e89d. A structurally and semantically valid saved report uses the same URL with a synthetic credential marker in its enclosing and source input IDs. Both normal and JSON CLI output leak the endpoint and marker. Other report-controlled identifiers/settings/labels reach the same renderers. Apply deterministic safe display treatment to retained raw alignment keys and output values, preserve safe rule/location strings, and check diagnostics as well. Add known-private and safe-positive controls in each output format. No extra credential lookup or network behavior.
