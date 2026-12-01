---
cycle_number: 1
wp_id: WP01
mission_slug: mcp-tool-pinning-01M8QF2X
reviewer_agent: reviewer-renata
verdict: rejected
reviewed_at: '2026-12-01T00:27:15+00:00'
affected_files:
  - path: src/cli/tools-pin.ts
  - path: tests/tools/mcp-pin-cli.test.ts
---

Independent review of `a0e1f4b9626038337667af15bde78928d9ab7b46` requests a malformed-input correction. Decode local descriptor bytes as UTF-8 with fatal handling before JSON parsing. The current permissive decode replaces invalid encoding with a valid character and publishes a pin, collapsing genuinely different inputs. Add an ordinary negative encoding fixture and a valid replacement-character control. Verify exit 2 and no output for malformed encoding, and protect the existing no-clobber and legacy paths. The original 24 focused tests otherwise passed. No source outside existing ownership.
