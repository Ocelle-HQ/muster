# Static findings SARIF projection

## Technical Context

**Language/Version**: TypeScript 6.0.3 strict on Node 22.23.5.
**Primary Dependencies**: Existing frozen pnpm 10.27.0 lockfile and Vitest 4.1.9. No new runtime dependency.

Language/Version: strict TypeScript ESM, Node 22. Primary dependencies: existing canonical JSON, report types, shared projection and CLI writer; test-only draft-04 support. Storage: local explicit SARIF destinations, packaged fixtures and test-only normative schema. Platform: offline CLI and consumers of validated v1. Testing: Vitest, real built CLI, strict TS, existing parity and full CI. Complexity: one catalog index plus a linear walk of eligible findings; stable ordering without input mutation. No upload, registry, provider or code-scanning setup.

## Implementation concerns

1. IC-01 / WP01. Establish the compatibility matrix and mixed/historical proof before emitter code. Exercise source evidence for every supported layer and reconcile issue-era assumptions with actual dev. Treat unlocated results and exclusions separately.
2. IC-02 / WP02. Implement renderSARIF pure serializer and intact-file proof in core; consume shared catalog and location structures. Classify origins using typed observations/evidence, never private files, synthesized merged suite IDs, or generic absence of trials. Use the contract for ambiguous content. Apply results and invocation metadata, policy annotations, optional rule fields, normalized URI and canonical bytes.
3. IC-03 / WP03. Integrate with shared direct and merge format dispatch/filename checks, identity checks and side-file I/O including policy aliases. Across direct modes preserve help/legacy bytes except explicit format listing. Reuse JUnit merge placement and scope errors. Regenerate without modifying any existing JSON, Markdown or JUnit fixture. Include all positive report-v1 fixture inputs as goldens (behavioral controls have explicit notifications); explicitly skip recipes and known-invalid reports. Keep additional source/line, policy, URI and mixed controls in tests to avoid changing other generators' inventories.
4. IC-04 / WP03. Validate OASIS schema offline, actual installed-package artifact inclusion, writer repeat/collision, stdout/exit preservation, fixture secrecy and docs. No new native source-location features or envelope changes. Report a schema representability defect upstream rather than widening v1.

Single serial lane, WP01 → WP02 → WP03. Rebase latest dev before integration, preserving other waves' CLI/help/report behavior. Run build, strict types, targeted and full suites, native legacy matrix, JUnit/Markdown parity and package contents, then hosted normal CI/Sonar. All proof uses passive fixture data or imported recorded envelopes.
