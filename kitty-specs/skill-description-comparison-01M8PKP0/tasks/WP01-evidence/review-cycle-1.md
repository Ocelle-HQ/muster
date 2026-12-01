---
affected_files: []
cycle_number: 1
mission_slug: skill-description-comparison-01M8PKP0
reproduction_command:
reviewed_at: '2026-11-30T16:34:06Z'
reviewer_agent: codex
verdict: rejected
wp_id: WP01
---

REJECT — WP01, 6760f9f, Renata independent review

One unmet deliverable. WP01 T001 explicitly requires red-first tests reading native JSON. tests/unit/skills-diff-evidence.test.ts:5 constructs a synthetic partial report. Every positive test uses that helper, and none reads JSON or exercises native collection. The hand-run collector roundtrip succeeds today, but the committed suite cannot catch drift between the collector and parser. Add a repeatable test in the owned test file that feeds genuine M21 JSON to the parser and asserts 4 scheduled/attempted, 2 correct and 3 scored. Retain the separate exact native stdout probe.

I audited the two changed files against the signed data model and the producer in compare.ts, compare-manifest.ts, compare-outcome.ts and skills-compare.ts. No runtime defect found in the tested JSON boundary. The parser validates canonical origins without echoing their contents, confines selected candidate references while retaining diagnostic strings, uses Maps/Sets for untrusted IDs and reconstructs counts and confusion membership. The safe schedule bound covers subsequent additive count arithmetic.

In an independent git archive in a scratch checkout, removing the parser failed module resolution. Removing only the duplicate-repeat guard at diff-evidence.ts:114 made the targeted test fail because validation accepted a duplicate. Restoration passed all 32 cases, including partial score 2 accepted and score 3 rejected. Local focused coverage was 96.85% lines and 80.64% branches. A fresh build succeeded, then the unchanged native scripted collector's exact stdout passed the compiled parser with 4 scheduled, 4 attempted, 2 correct, 3 scored, accuracy 2/3. Only the scripted loopback endpoint was used. Full-suite and installed-CLI integration are later mission gates.
