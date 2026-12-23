# Implementation plan

## Technical Context

**Language/Version**: TypeScript 6.0.3 strict on Node 22.23.5.
**Primary Dependencies**: Existing frozen pnpm 10.27.0 lockfile and Vitest 4.1.9. No new runtime dependency.

Muster is an ESM TypeScript package with Commander 15, Ajv, and YAML. Its frozen Commander dependency needs Node >=22.12.0. Exact base 5eed915 currently declares >=22, emits CLI to dist/cli/index.js, whitelists existing schema and report fixtures, and has no package exports map. The release host pins Node 22.23.5 and npm 11.17.0.

## Approach

WP01 owns package façades, package smoke, current report import docs and changelog. WP02 owns image definition, preparation and local smoke. WP03 owns release handoff/retry and user-facing container instructions. WP02 follows WP01, and WP03 follows WP02.

Compile façades through the existing build and publish through the existing file allowlist. Sample the tarball before and after mapping; compare existing fixture names and bytes and attest the intentional two source façades and emitted artifacts. Check schema equality from tarball plus consumer and preserve Ajv validation behavior. Run pinned offline install/type-check from a scratch consumer with a file-tarball SHA-512 lock seeded against the repository’s production dependency graph.

Cache the reviewed OCI base before offline verification. Build the image locally using Docker with network disabled and a checksum-checked tarball plus a pre-staged pinned production closure. Verify image configuration plus runtime invocation, writable report mount and read-only input mount. Release work must leave the existing npm verification authoritative and leave publication unexecuted during implementation.

WP03 uses the same version-keyed serialization for main release handoff and explicit main-only recovery. WP02 hands WP03 the exact smoke-tested OCI artifact and immutable manifest digest with source/version/npm integrity. WP03 must verify the digest after tag publication and refuse an existing tag without independent matching evidence. Use offline mocked receipts for workflow tests; no npm or GHCR publication is authorized during this wave.
