# Implementation plan

## Technical Context

**Language/Version**: TypeScript 6.0.3 strict on Node 22.23.5.
**Primary Dependencies**: Existing frozen pnpm 10.27.0 lockfile and Vitest 4.1.9. No new runtime dependency.

Muster dev 243471f0eab1812442a65a06ab6c0fa85c7b2a73; Node 22.23.5/pnpm 10.27.0, existing npm guard, two signed-release paths, isolated published ESM bin. QA assets are immutable Python programs. Keep existing main release disabled throughout this mission; no global Spec Kitty change.

| Concern | Owner | Verification |
|---|---|---|
| IC-01 candidate package and graded behavior | WP01 | Real install under temporary consumer with forecast version. Use a single shared script and packaged validator, native statuses and fixed evidence contract. Tests use synthetic process-local fetch only. |
| IC-02 evidence credibility and freshness | WP02 | Pin real upstream QA assets and hashes, preserve license, lock the required Python environment. Run real ingest/lint in a private evidence copy and use their counters and verdict. Tests prove mapped, unmapped, blocked and ready cases without service calls. |
| IC-03 release job ordering | WP02 | Privilege-separated planning, read-only smoke and verified handoff, explicit guard tests of each action and failure state. No-publish simulations must exercise the same decision function reached by actual publish. Preserve separate verify/superseded/no-release and downstream image behavior. |
| IC-04 native pack activation and mission generation | Deferred acceptance | Wait for a demonstrably compatible version pair; perform in isolated repository-contained QA workspace, compare original config, check effective five profiles and qa type, and inspect actual generated mission metadata/criteria dates. Formal completion, enabling the real release and first live smoke stay pending. |

WP01 precedes WP02. The independently executable staged design permits implementing and reviewing both without representing a native QA mission as created. Put an explicit fail-closed native-registration prerequisite on any real publication once these changes are integrated; do not make a blanket flag capable of substituting for it. Never add or remove repository release settings. If WP02 is only partly implemented, report precisely which package/evidence/gating capabilities are present and keep the draft. Prefer verified pinned, installed-once stdlib/ruamel evidence assets plus SHA-256 integrity and license over a new service. Conventional standalone runner and Vitest exercise the actual tarball entrypoint; no new application runtime dependencies.

WP02 hands back a local and structural demonstration: two real local evidence bundles and workflow tests of the no-publish boundary and artifact routing. The held Release workflow is never dispatched here. Retained hosted CI artifacts for both healthy and intentionally regressed non-publishing cases are still due for final issue acceptance, independently of native QA activation.
