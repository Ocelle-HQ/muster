# Cursor project rules adapter plan

## Technical Context

**Language/Version**: TypeScript 6.0.3 strict on Node 22.23.5.
**Primary Dependencies**: Existing frozen pnpm 10.27.0 lockfile and Vitest 4.1.9. No new runtime dependency.

Baseline 243471f0eab1812442a65a06ab6c0fa85c7b2a73. TypeScript ESM, existing Node 22/pnpm lock and YAML parser, Vitest. No new dependency, matcher, filesystem expansion, schema version or settings. Use the existing CLI registration, `runReported` directory input kind, static report projection, authority map, binding and fixture generators. Core accepts ordinary report structures and never imports this adapter. Base #149 and #144 are present; no external feature blocker. The selected upstream page describes the Agents Window compatibility surface. [Vendor evidence](research.md) · [Wire contract](contracts/adapter-and-report.md)

## Implementation concerns

| ID | Owner | Integration and verification |
| --- | --- | --- |
| IC-01 | WP01 | Vendor quote/date/digest per rubric heading; document project defaults and local list validation, positive/negative controls and drift close condition. Add next free register ID and mirrored index/register text; preserve any existing entries. |
| IC-02 | WP01 | Add a passive cursor-rules adapter using #149's input and traversal conventions. Pure per-file parse/classify, deterministic directory aggregation and protected relative identities. Acceptance includes clean-file inventory; a findings-only return cannot represent it. |
| IC-03 | WP02 | Register cursor-rules check with dedicated group; one scan drives native and optional report. Include true static methods, actual checked-file digests, dynamic private paths and matched source/authority in tests. No finding-policy feature expansion. |
| IC-04 | WP02 | Add four example candidates: valid always, manual warning, malformed glob error, and ignored Markdown error. Generate three standalone provider-free outputs and the new 14-source merged JSON/JUnit. Do not edit historical single-producer goldens. Prove pack list, canonical data, Markdown, mixed stack and source binding tests. |
| IC-05 | WP02 | Add short CLI reference and changelog. Keep unrelated entry points, selectors, supported package exports and ordinary v1 output stable. Verify canonical index and exact line anchor gates; request a narrow allowance only if real drift occurs outside ownership. |

## Validation and release

Both stages start with falsifying controls and restore green at the native entry point. Use identical in/out definitions with different directory creation order, common prefix filenames, LF/CRLF, nested relative names, a skipped regular unrelated file and ordinary symlink controls following #149. Independently validate example and report with no provider credentials and a fetch stub that throws; check repeat output in two temp destinations. Use the existing pinned Node/pnpm and offline store. Run both strict typechecks, build, focused adapter/CLI/report/pack contracts, full suite under shared flock, canonical rubric and schema-register commands, site build and package smoke for supported exports where applicable. Compare all existing standalone fixture bytes to base; updated merged bytes must come from the same real sources. Check README/site product claims only where within scope.

With the four declared sample inputs expect 2 passed and 2 failed file cases, 0 errored/skipped; three unique new rule IDs and a 14-source merged stack with 27 total, 18 passed, 7 failed, 2 skipped. Treat discrepancies as a question for the actual producer and fixture, never hand-adjust a golden to fit these values. No runtime editor validation or live source fetch is part of the test suite. Authoritative evidence is the fetched dated quote record, not network-dependent tests.
