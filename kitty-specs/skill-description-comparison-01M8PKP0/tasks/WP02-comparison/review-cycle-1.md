---
affected_files: []
cycle_number: 1
mission_slug: skill-description-comparison-01M8PKP0
reproduction_command:
reviewed_at: '2026-11-30T16:41:05Z'
reviewer_agent: codex
verdict: rejected
wp_id: WP02
---

REJECT — M22 WP02, 0ca278d. Independent review by Renata.

1. src/adapters/skills/diff.ts:25 excludes otherwise eligible rows when nested JSON sampling numbers differ only by signed zero. I reproduced this in the compiled artifact with two genuine M21 reports, a changed description fingerprint, and temperature parsed from JSON as -0 on one side and 0 on the other. Both settings serialize as {"temperature":0} yet reasons contained "sampling". Compare finite JSON numbers by numeric value, including inside arrays and objects. Preserve key-order independence and distinctions between genuinely different numbers. Add a test capturing the observed false exclusion.
2. The signed plan's final scoped-verification paragraph specifies that replacing the error with a hit leaves the missing slot visible. tests/unit/skills-diff.test.ts:44 fills both gaps on both revisions and always asserts missingDelta -1. Add the actual two-observed-attempt recovery and assert revised hits 2/3, one missing, endpoint error delta -1 and missing delta 0. The same paragraph requires reversed diagnostic attempts on an excluded row with preserved names and order in JSON. The ordering test reverses an eligible row and the one-sided diagnostics test only asserts error counts. Pin the required combined observation with an exact assertion.

Independent clean archive the independent scratch checkout The absent module failed import, the observed-for-scheduled mutation failed the partial case (0.5 for 1/3), and restoration passed both focused suites, 48 tests. Coverage was 100% lines and 98.91% branches of diff.ts. Build passed. Accounted for safe split aggregate bounds from the parser, canonical endpoint comparison, ordinal union join and multiple reasons. No transport import in the engine. PR-wide integration remains a later gate.
