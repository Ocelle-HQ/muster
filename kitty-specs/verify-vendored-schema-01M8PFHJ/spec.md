# Verify the vendored Spec Kitty schema

**Mission** `verify-vendored-schema-01M8PFHJ` · **Branch** `fix/verify-vendored-schema` · **Status** Draft for review

> Every schema-conformance finding's citation becomes an unverified claim rather than a verified fact — the exact failure mode the SHA-pinning practice exists to prevent.

Issue #66 asks Muster to verify the local schema behind each Spec Kitty profile schema citation. A maintainer running `muster skprofile run <manifest>` must be able to trace a finding to the reviewed upstream revision whose schema was used. An operator accidentally pairing a stale pin with another local file must receive an execution error before a report is emitted. The issue specifies neither a separate “Done when” section nor an ADR. The original adapter’s schema-pinning decision and drift policy supply its existing contract. [Issue #66](https://github.com/Ocelle-HQ/muster/issues/66) · [Original adapter specification](../spec-kitty-profile-adapter-01KYG7KR/spec.md)

## Current behavior and compatibility

The manifest’s `schemaSha` identifies a **Git commit** in `Priivacy-ai/spec-kitty`. Citations point to `src/doctrine/schemas/agent-profile.schema.yaml` at that commit. The manifest’s `schemaPath` resolves to a local file. Today the adapter compiles this file on first profile use and caches the validator by path. A different pin or different bytes at the same path can therefore escape detection. The CLI already converts adapter execution errors into exit 2 before printing a report.

The shipped fixture and example manifests both declare `ebfbaddd653789417f89b040320ccfe452f15424`. Their schema files differ in vendoring comments. Their observed full-file SHA-256 values are:

| Existing representation | SHA-256 |
| --- | --- |
| `fixtures/skprofile/agent-profile.schema.yaml` | `67861fac2c48646246f92cdf31aeb258cade59bfcad254219cbd1794a5712961` |
| `examples/skprofile/agent-profile.schema.yaml` | `b32b6606e9d4197fb0f9fe0f46d7c2735d5cddca0813d682979006654944bf79` |

The recorded historical real-profile manifest instead declares `c425bc188995b5b9a04bece05b511ba81896ce7f` for a schema in an external Spec Kitty checkout. These artifacts distinguish the canonical upstream blob from independently reviewed local representations. A local file’s header or its apparent YAML meaning alone cannot establish provenance.

## Requirements

| ID | Required behavior |
| --- | --- |
| FR-001 | Ship an offline, independently reviewed binding from the upstream repository, full commit and upstream path to accepted exact-byte SHA-256 digest(s). The manifest selects a pin and a local path. Neither the manifest nor that local file supplies the trusted expected digest. Record how a maintainer verifies each canonical upstream blob and each accepted local variant against the pinned source before adding it, including the precise vendoring differences. |
| FR-002 | At the start of every adapter run verify the resolved schema as raw bytes against the selected pin. Compile the verified bytes once for that run using the existing draft-2020-12 behavior. Profile validation consumes that compiled schema. A path read after verification, a path-only cache hit or an empty set of profiles must not bypass verification. |
| FR-003 | On unknown pin, digest mismatch or unreadable schema, reject the adapter run and use the existing CLI execution-error path in human and JSON modes. Emit an actionable diagnostic on stderr distinguishing unknown pin from byte mismatch; exit 2, with no result on stdout and no schema-conformance citations. |
| FR-004 | Preserve successful and nonconforming results, severities, ordering, exit codes and exact normative citation URLs for verified pairs. Accept both existing reviewed vendored variants at arbitrary valid manifest-relative or resolved locations. Preserve use of a verified canonical upstream copy for supported revisions. Document the review/update procedure for a newly supported revision. |
| NFR-001 | Normal execution remains deterministic and offline. No credentials, upstream checkout, Git executable, API call or download is needed at runtime. Read and verify once per run regardless of profile count. |
| C-001 | Keep manifest fields, existing finding kinds, public report shape, upstream citation path, and adapter boundaries. Limit the change to schema provenance and directly related tests and guidance. Retain existing Ajv conformance, YAML, graph and projection checks. |
| C-002 | Hash the complete raw file, including comments and line endings. Trust only specifically reviewed representations. Identical bytes copied to another path remain valid. Do not normalize arbitrary schema text, rely on the self-declared header, make an unverified path exception, or add a manifest-supplied trust override. |

## Acceptance evidence

| ID | Reproducible observation |
| --- | --- |
| SC-001 | On the untouched baseline use a temporary copy of a supported schema with a harmless byte change and a known-invalid profile. Demonstrate that the run still emits a schema finding citing the unchanged declared commit. Save the revision, exact command, status, streams and hashes. On the candidate the same setup exits 2 before a report. Restore the original bytes and demonstrate the original valid/invalid profile outcome and citation. |
| SC-002 | Verify both shipped vendored digests against the independently reviewed binding, including from a relocated copy. Compare representative clean, warning-only and invalid fixture and example outputs with baseline. Check an independently verified raw upstream copy at a supported commit. Provide the authoritative commit/path evidence for each listed mapping. A new arbitrary commit, even paired with recognized bytes, exits 2. |
| SC-003 | In the same process run once with verified bytes, change bytes at the same path and run again. Require a mismatch on the second run; restore and rerun successfully. Repeat with unchanged bytes but an unknown pin. Verify the trusted lookup runs for an empty profile set and before a malformed/untrusted schema can reach YAML parsing or Ajv. Include a multi-profile run to demonstrate reuse of the same verified compilation. With a missing profiles directory, an unknown pin or mismatched bytes must produce the schema diagnostic first. Verified schema bytes with the same missing directory must retain the existing directory diagnostic. |
| SC-004 | Exercise the public CLI in both output modes for unknown pin, byte mismatch and unreadable input. Assert exit 2, useful stderr, empty stdout and no misleading finding. Verified invalid profiles continue to produce ordinary findings and exit 1. Prove the negative controls distinguish a bypassed verification and a stale path-only cache; leave the restored tree green. |
| SC-005 | Run focused adapter/CLI tests, production and test TypeScript checks, clean build and full offline suite under Node 22 and frozen pnpm. Verify the shipped CLI accepts the self-contained example from outside the project root. Document how to verify and deliberately update the binding without a runtime network dependency. |

## Verified upstream bindings

The canonical upstream schema at both supported commits is 8,666 bytes and has SHA-256 `8111d1952ee5fb9890fbcdaa51ab9bd1c38c6b1a610b9e173a129da65bafc6ff`. Both local vendored files end with those exact bytes; only their prepended comment headers differ. The repository marks both schema paths LF on checkout. Bind the canonical representation to both full commits. Bind the two locally annotated representations to their documented `ebfbaddd653789417f89b040320ccfe452f15424` provenance. Exercise the historical run through a relocated manifest and an exact canonical copy. Its actual manifest field spells out the full 40-character commit. No historical manifest requires prefix matching. Previously unseen pins require the documented trust-update procedure. [Original upstream schema](https://github.com/Priivacy-ai/spec-kitty/blob/ebfbaddd653789417f89b040320ccfe452f15424/src/doctrine/schemas/agent-profile.schema.yaml) · [Historical upstream schema](https://github.com/Priivacy-ai/spec-kitty/blob/c425bc188995b5b9a04bece05b511ba81896ce7f/src/doctrine/schemas/agent-profile.schema.yaml)
