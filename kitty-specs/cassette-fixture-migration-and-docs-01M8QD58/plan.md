# Implementation plan — Cassette fixture migration and guidance

## Technical Context

**Language/Version**: TypeScript 6.0.3 strict on Node 22.23.5.
**Primary Dependencies**: Existing frozen pnpm 10.27.0 lockfile and Vitest 4.1.9. No new runtime dependency.

**Technical context.** Existing TypeScript/Node 22 pnpm package, Vitest, filesystem fixtures and existing cassette store/decorator. Frozen dependency tree; no new runtime packages or external actions. Capture installed versions, baseline SHA and original fixture digests in implementation evidence. No new service, format or API. Source implementation and #98-owned SOP CLI behavior remain untouched.

| Concern | Owner / dependency | Exact deliverable |
| --- | --- | --- |
| IC-01 · Inventory and probe | WP01 first | Audit paths and nine named helpers in research.md and compare actual requests to available recordings. Capture baseline runtime, corpus size and invariant duration on the same host. |
| IC-02 · Shared replay helper | WP01 | New tests/cassette/replay-client.ts and tests/cassette/replay-client.test.ts. Reuse the production replay validation path where accessible and M16 SCHEMA_VERSION/computeRequestHash. Check exact requested caseId and recomputed digest before replay. Distinguish invalid stored evidence from a valid recording missing the caller’s request. A focused test may replay a known published case verbatim to demonstrate helper behavior even if a candidate's contract prevents its migration. |
| IC-03 · Eligible migrations | WP01 | Edit only candidate files declared in the WP prompt for verified matching uses. Retain factory/counterfactual paths still needed elsewhere. Hand back call-site classifications with proof of unchanged assertions and honest provenance. |
| IC-04 · Operator documentation | WP02 after WP01 | New docs/guides/cassette-migration.md (criterion, inventory, glossary and operating steps). Link from docs/rubric/index.md. Update docs/rubric/recorded-gaps.md only for evidenced unresolved programme behavior, matching seven-field register schema. |
| IC-05 · Acceptance evidence | WP02 | Validate runnable guide examples in synthetic isolation, review both caveats and corpus safety, compare timings on like environments and run full gates. Record actual hosted conclusions separately. |

No parallel editors or shared product code. If independent evidence cannot support an eligible migration or restore a matching source, report it explicitly as unresolved; the docs and other supported migrations can progress. Do not silently present scripted responses as live-model evidence. The test-only demonstration must not be reported as removal of a candidate mock.
