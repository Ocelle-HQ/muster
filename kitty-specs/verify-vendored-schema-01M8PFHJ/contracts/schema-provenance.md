# Spec Kitty profile schema provenance contract

The manifest field schemaSha identifies a full upstream Git commit. The trusted repository is Priivacy-ai/spec-kitty and the path is src/doctrine/schemas/agent-profile.schema.yaml. Resolve schemaPath using existing manifest path semantics. Pair the selected commit with a reviewed SHA-256 of the entire local buffer, including headers, line endings and trailing bytes. These are the four permitted pairs:

| Full commit | Representation | Bytes | SHA-256 |
| --- | --- | ---: | --- |
| ebfbaddd653789417f89b040320ccfe452f15424 | Upstream canonical YAML | 8666 | 8111d1952ee5fb9890fbcdaa51ab9bd1c38c6b1a610b9e173a129da65bafc6ff |
| ebfbaddd653789417f89b040320ccfe452f15424 | Fixture with reviewed comment prefix | 9356 | 67861fac2c48646246f92cdf31aeb258cade59bfcad254219cbd1794a5712961 |
| ebfbaddd653789417f89b040320ccfe452f15424 | Example with reviewed comment prefix | 9518 | b32b6606e9d4197fb0f9fe0f46d7c2735d5cddca0813d682979006654944bf79 |
| c425bc188995b5b9a04bece05b511ba81896ce7f | Upstream canonical YAML only | 8666 | 8111d1952ee5fb9890fbcdaa51ab9bd1c38c6b1a610b9e173a129da65bafc6ff |

Each annotated representation has the exact canonical suffix. The fixture prepends 690 bytes and the example prepends 852. Both annotated digests must be rejected under the historical commit. Relocating a permitted representation leaves its identity intact.

## Operator behavior

Verify a fresh snapshot before profile discovery on every adapter run, including empty profile sets. Compile the same verified bytes once with the existing Ajv draft-2020-12 behavior and reuse the compiled validator within that run. Check changed pins or changed bytes anew on subsequent runs in the same process. If the schema is unreadable, the pin unknown or the digest mismatched, exit 2 with actionable stderr and empty stdout in human and JSON modes. Schema failure precedes a missing profiles-directory diagnostic. A verified schema preserves ordinary directory errors, findings, sort order, citations, successful exits and conformance-failure exit 1.

## Maintainer update

Obtain the exact blob at the proposed full commit from an independent authenticated upstream source. Confirm the repo and exact path, save the full commit and retrieval provenance, measure length and SHA-256 on raw bytes, and compare each proposed local representation byte-for-byte against that blob. Inspect and account for every added or changed byte. Bind each independently reviewed variant to its specific commit in the shipped trust table. Add paired positive and negative tests, including the wrong-commit combination and a changed byte at the same path. Keep snapshots and citations reviewable. Runtime verification remains offline and uses no Git, credential, repository lookup or network fetch. A manifest-supplied digest, embedded comment and syntactic YAML equivalence cannot add a trusted representation. [Current source](https://github.com/Priivacy-ai/spec-kitty/blob/ebfbaddd653789417f89b040320ccfe452f15424/src/doctrine/schemas/agent-profile.schema.yaml) · [Historical source](https://github.com/Priivacy-ai/spec-kitty/blob/c425bc188995b5b9a04bece05b511ba81896ce7f/src/doctrine/schemas/agent-profile.schema.yaml)
