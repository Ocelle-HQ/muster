---
cycle_number: 1
wp_id: WP01
mission_slug: cassette-memory-adapters-01M8PP26
reviewer_agent: reviewer-renata
verdict: rejected
reviewed_at: '2026-11-30T17:17:14+00:00'
affected_files:
  - path: src/cli/memory-cassette.ts
  - path: src/cli/index.ts
  - path: tests/cassette/memory.test.ts
---

# WP01 independent review, cycle 1

Request changes on `32966b0`.

1. Recording to the source directory can replace the source manifest when its filename matches a valid case destination. The reviewer reproduced this with `manifest.json` and a valid case ID `manifest` in scratch. Reject source aliases by native identity, and replace only a recognized prior case and index for the same suite. Preflight before live transport. Prove that legitimate repeat recording works and that source files, unrelated files, malformed prior artifacts, and artifacts with a different identity survive.
2. Case filenames and the reserved index can alias through the destination filesystem's case behavior. Diagnose same-file collisions before any call or write. Preserve distinct valid names when the selected filesystem treats those names as distinct. Exercise the case-insensitive condition with a deterministic fs test double if no such volume is available.
