# Implementation plan

## Technical Context

**Language/Version**: TypeScript 6.0.3 strict on Node 22.23.5.
**Primary Dependencies**: Existing frozen pnpm 10.27.0 lockfile and Vitest 4.1.9. No new runtime dependency.

Pinned source baseline 130fdec28831d084ba64032f2811b58ec4abf43a, Node 22, pnpm frozen lock, existing Ajv/portable schema and semantic validator. Owner choices are fixed in contracts/candidate.md. Frozen compatibility evidence already exists in scratch. WP01 implements the optional schema, input controls and semantic rules first. Do not block landing on dev on #143. Keep registry, communications and Git actions with orchestration.

WP02 supplies sync/async byte observation and reviewed build-time authority metadata. WP03 and WP04 instrument distinct production adapters. WP05 owns fingerprint implementation and semantic discriminator audit. WP06 owns shared CLI/observer wiring, cassette readers and privacy; it integrates completed adapter work and fingerprints. WP07 completes existing merge field preservation and immutable producer/consumer/pack acceptance. Distinct adapter WPs do not edit the shared CLI. Sequence shared report projections after WP05; if wiring requires a new production read surface beyond the listed paths, hand back the named call site for a narrow ownership update. No broad filesystem interception or runtime dependency additions.

All checking remains offline: compare fixtures to frozen SHA manifest, historical standard + semantic validation, byte replacement between reads, sealed privacy before/after model opt-in, current CLI raw triples, current report writer ownership and mixed/repeated merge with duplicate case IDs, distinct observed methods and an intervening skipped case; build and install actual pack including rule authority mapping. Existing generated reports have twelve native command families, 15 valid historical envelopes, two negative envelopes and two control recipes. Test exported package version distinct from source placeholder. The release guard, runtime graders and report output formats are not redesigned. Field list, source merge behavior and consumer verification go to #93/#94/#96 only through authorized orchestrator after review.
