# Implementation plan

## Technical Context

**Language/Version**: TypeScript 6.0.3 strict on Node 22.23.5.
**Primary Dependencies**: Existing frozen pnpm 10.27.0 lockfile and Vitest 4.1.9. No new runtime dependency.

TypeScript ESM, pinned Node 22/pnpm, Vitest, frozen local dependencies. Baseline 5eed915 contains Skills diff, report merge, revised report schema, source bindings and the paired/power helpers. Reuse local modules; no dependency changes. No provider, credential, service or mutable history.

| Concern | WP | Implementation and evidence |
| --- | --- | --- |
| IC-01 | WP01 | Extract stable key union with collision buckets, refactor Skills diff without changing its query-specific decisions. Normalize and align report suite/case identities and gather static findings, with missing/changed/ambiguous states. Original baseline corpus and reversed/merged controls. |
| IC-02 | WP02 | Compare observed groups using the schedule and confounder contract. Confirm both replay witness and independent named-probe witness through actual shipped projection before extending classification. Script hand-tallied pairs, weak result, reversal, changed/missing model/rules and missing/error cases. |
| IC-03 | WP03 | Reuse safe read/discovery for report file or directory; validate all members before output. Register the report subcommand, text/JSON/strict exits, repeated-run byte tests and operator docs. Verify original skills diff and report merge fixtures under existing CLI. |

Stop if a supported pairing or static identity claim lacks a source witness; narrow it to descriptive evidence and report the gap. A passing fixture with an invented metadata property cannot meet acceptance. Baseline and candidate runtime/CLI evidence must be from the same toolchain. Check deterministic report permutations with properly remapped local execution indices. No fixture requires endpoints.
