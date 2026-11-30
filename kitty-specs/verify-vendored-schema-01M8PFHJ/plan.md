# Implementation plan — Verify the vendored Spec Kitty schema

**Branch** `fix/verify-vendored-schema` · **Mission** `verify-vendored-schema-01M8PFHJ` · **Date** 2026-11-30

Use one dependency-free WP to ship the schema verification boundary, adapter wiring, tests and operator guidance together. Production dependencies are Node 22's crypto/fs, existing YAML and Ajv2020. The CLI already translates adapter errors to exit 2 on stderr before printing a report. Keep manifest path resolution, real-path portability, the upstream citation URL and the current finding machinery.

## Technical Context

**Language/Version**: TypeScript 6.0.3 on Node.js 22.

**Primary Dependencies**: Existing lockfile pins pnpm 10.27.0, Ajv 8.20.0, YAML 2.9.0 and Vitest 4.1.9. Existing integrity hashes remain in pnpm-lock.yaml. No dependencies, workflow actions or images are added.

## Carried from specification review

IC-01 owns raw-byte verification and the per-pin trust inventory in schema.ts. IC-02 threads the prepared validator through the existing adapter entry and preserves its direct helper API. IC-03 owns offline parity and refusal evidence in the two adapter test files. IC-04 documents the operator process. IC-01 precedes IC-02, both precede IC-03, and evidence from IC-03 informs IC-04. One WP owns all four concerns.

## Trust inventory

The upstream path for both commits is `Priivacy-ai/spec-kitty:src/doctrine/schemas/agent-profile.schema.yaml`.

| Manifest commit (exact string) | Reviewed SHA-256 digests of complete files |
| --- | --- |
| ebfbaddd653789417f89b040320ccfe452f15424 | Canonical `8111d1952ee5fb9890fbcdaa51ab9bd1c38c6b1a610b9e173a129da65bafc6ff`; fixture `67861fac2c48646246f92cdf31aeb258cade59bfcad254219cbd1794a5712961`; example `b32b6606e9d4197fb0f9fe0f46d7c2735d5cddca0813d682979006654944bf79`. |
| c425bc188995b5b9a04bece05b511ba81896ce7f | Canonical `8111d1952ee5fb9890fbcdaa51ab9bd1c38c6b1a610b9e173a129da65bafc6ff` only. |

Reject the fixture digest and the example digest separately under c425, as well as any unknown pin paired with canonical bytes. Relocate the historical canonical copy and induce a known schema violation: assert the exact citation https://github.com/Priivacy-ai/spec-kitty/blob/c425bc188995b5b9a04bece05b511ba81896ce7f/src/doctrine/schemas/agent-profile.schema.yaml.

Both remotely retrieved canonical blobs measure 8,666 bytes. Each local file has that exact suffix after a distinct reviewed comment prefix. Both checkout paths are LF-governed. The raw blob can be reproduced in an offline test from the documented canonical suffix and its pinned whole-blob digest, avoiding a third committed copy. Runtime always hashes the entire provided buffer. Historical verification uses the full commit, including in the checked-in historical manifest. Preserve the two commits as separate identities.

## Implementation and review boundaries

1. **Baseline and real evidence.** Record candidate base and runtime versions, run the test-only red probe for harmless changed bytes on a known schema-invalid profile, and capture streams/status. Capture clean and known-broken checked-in CLI baselines in human and JSON modes. Run from a second cwd with manifest-relative schema input. For every T001 clean, warning-only and invalid case, compare candidate stdout bytes, stderr bytes and numeric status to the saved baseline in both human and JSON modes, at identical input paths and cwd. Preserve empty streams and trailing newlines. The deliberately mismatched probe is a separate expected red-to-green behavioral change. Use only isolated scratch and synthetic data.
2. **Schema gate.** In `src/adapters/spec-kitty-profile/schema.ts`, own an explicitly typed, module-private readonly per-pin mapping of full commit strings to readonly SHA-256 digest sets (for example ReadonlyMap<string, ReadonlySet<string>>), exposing no mutator; own the reviewed digest mapping and a per-run prepared schema. Resolve the exact own listed pin, read a raw Buffer once, compute SHA-256, compare only within that pin's accepted set, then decode and compile that same buffer using existing draft-2020-12 settings. Unknown names including prototype keys cannot resolve. Prepare a citation bound to this verified pin, and reuse the prepared conformance function for raw profiles. No module-level path-only validator reuse. Keep the existing pure citation builder as appropriate to source compatibility.
3. **Real run entry.** In `src/adapters/spec-kitty-profile/index.ts`, prepare verification before `loadProfileSet`, then thread it through collection into schema findings. Call the existing finding factory to preserve paths, kinds, ordering, message and citation. Preserve existing missing-profile errors for authorized pairs. No change needed to `src/cli/index.ts` or the manifest parser.
4. **Tests.** Use `tests/skprofile/schema.test.ts` for exact bindings, wrong-pin swapped variants, same-path same-process changes and restoring a passing file, wrong-pin malformed YAML before compilation, and multi-profile reuse. Preserve direct draft-2020-12/$defs and finding-path controls when replacing synthetic untrusted pins in production-path examples. Use `tests/skprofile/cli.test.ts` for both output modes, empty and missing profile sets, missing input and valid/invalid outcomes. Distinguish verifying before profile enumeration from simply reusing one cached validator. Run a restored, isolated mutation disabling the provenance gate and one reintroducing stale path reuse; require the intended tests to go red independently.
5. **Operator guidance and final gates.** Amend `site/src/content/docs/guides/spec-kitty-conformance.md` with the two trusted pins, offline behavior, exit meanings and maintainer update procedure. Bind a new upstream commit by obtaining its exact blob from an independently verified upstream source, checking any deliberate local header diff and recording digests in review. Never derive trust from the candidate manifest. Check source and built CLI, actual packed example when practical, full tests/coverage and ordinary hosted PR outcomes.

## Charter and hand-back

Keep the adapter offline; ship the trust table with compiled adapter code. Use existing Node/pnpm lockfile and retain strict production/test checks, the full fixture suite, published contracts and Sonar new-code gate. Scratch stores fault injections and baseline logs. The independent reviewer checks the four allowed pairs, all other pair rejections, stderr/exit precedence, scoped diff and restored green state. Hosted checks and PR/merge actions belong to the orchestrator.
