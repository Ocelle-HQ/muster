# Implementation plan

## Technical Context

**Language/Version**: TypeScript 6.0.3 strict on Node 22.23.5.
**Primary Dependencies**: Existing frozen pnpm 10.27.0 lockfile and Vitest 4.1.9. No new runtime dependency.

TypeScript ESM, Node >=22, pnpm 10.27.0, Commander and Vitest from the lockfile. Use pinned workspace tooling and existing offline dependencies. Reuse src/core/cassette and src/core/execution-source.ts. #102 is a behavior and validation precedent in src/cli/memory-cassette.ts. Keep its implementation and unrelated commands unchanged.

## Product seams

WP01 introduces a dedicated skills/heartbeat private helper over M16 and wires the skills run registration, action and case dispatch in src/cli/index.ts and the raw bridge in src/adapters/skills/trigger.ts. Keep the existing tool-name injection seam for default callers. A case-scoped raw replay client feeds the extracted name through the same mapping as live.

WP02 wires heartbeat run registration and doHeartbeatRun and adds optional client/count injection in src/adapters/heartbeat/index.ts for explicit cassette mode. Replay config is checked before either CLI or adapter endpoint/alias work. No-option call signatures and behavior remain usable. Recompute existing threshold from the effective count with the current ceil rule. Native static and interval cases never create a session.

WP03 adds representative synthetic fixtures and regeneration, real CLI end-to-end checks, baseline byte parity, reference docs and full gates. Only exact numeric citation offsets explicitly authorized by the orchestrator may be changed if existing canonical checks break.

## Validation and evidence

Use M16's validator and source resolver. Preflight selected IDs, sanitized-filename collisions, index conflicts and present case metadata before dispatch. M16 store readers treat all read failures as missing, so distinguish missing, unexpected faults and malformed bytes at the private CLI boundary. Let the core decorator perform lookup. Record only safe complete proposed documents, validating nested responses against exact configured credential, env name and full/normalized endpoint URL before publishing. Record is write-once for this command pair. Stage canonical files on the destination filesystem and publish each suite name exclusively without replacing any target, including an earlier recording’s owned names. Publish the index last. On a precommit failure, undo only entries this invocation still owns, confirmed against the staged file identity. Leave unrelated and concurrently supplied targets intact. After index commit, cleanup warnings preserve the native verdict. Re-record to a fresh destination. No added network caller.

Capture typed misses at the decorated transport boundary before native catches. Keep observations and stable safe case/hash/ordinal metadata for cassette subscribers. Explicit replay uses an inert transport sentinel and never reaches any provider factory. When behavioral replay is attempted, --replay itself marks cassette origin in native human and JSON output. Static-only and no-flags output remain unmarked. Optional report projections use effective pass/fail and existing cassette-evidence pattern without schema changes.

Red-first checks precede each implementation. Run focused tests per WP, both strict checks, build, full coverage test run including NI and canonical citation/register validation. Hosted CI and SonarCloud apply to the exact consolidated PR head. Follow Ocelle workspace and squad guidance for independent scoped lanes and reviewed handbacks.
