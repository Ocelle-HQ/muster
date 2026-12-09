# Baseline and waiver integration

## Technical Context

**Language/Version**: TypeScript 6.0.3 strict on Node 22.23.5.
**Primary Dependencies**: Existing frozen pnpm 10.27.0 lockfile and Vitest 4.1.9. No new runtime dependency.

Language/Version: strict TypeScript ESM, Node >=22. Primary dependencies: existing Commander, yaml, Ajv, Vitest. Storage: user-selected JSON baseline or YAML waiver file and optional existing report output. Target platform: current CLI on supported Node including Windows portable path IDs. Testing: pnpm typecheck, typecheck:tests, build, targeted Vitest, offline installed command smoke, full CI. Constraints: no new product schema; optional gate; no wall clock below CLI. Performance: visit projected findings once per classification; bounded glob matching and deterministic ordering.

IC-01 WP01 owns pure format/selector/date/evaluation and shared fingerprint-scheme constant. IC-02 WP02 owns evidence attribution at the native projection boundary and proves a residual cause cannot disappear; keep the metadata internal and retain original serializations. IC-03 WP03 owns opt-in file IO, finalization and flag registration. One shared CLI editor; WP03 consumes WP02 handoff after rebase. IC-04 WP04 owns consumer example, docs and final CLI proof. Preserve simultaneous #145+ and other policy/CLI changes on their own branches. Rebase latest dev, inspect shared chunks, resolve sequentially and rerun full fixture/process parity. Never premerge another feature.

Use contracts/policy.md for the two stage policy load, stale vs invalid outcomes, retained native report verdict and explicit gate status. Use temporary same-directory publication and no destructive pre-validation rewrite. Resolve strict offline route eligibility and policy shape before sender construction. Policy modes must never dispatch a live or replay operation. Reject unsafe or unclassifiable routes at exit 2; retain current nonpolicy execution. No policy grading rerun. Keep requested report side-file publication failure fatal only in explicit policy mode and publish it before any mutable policy output. Do not publish a baseline assembled from a partial inventory. Hand back any real unrepresentable attribution before enabling gate, with native fixtures and proposed smallest extension.
