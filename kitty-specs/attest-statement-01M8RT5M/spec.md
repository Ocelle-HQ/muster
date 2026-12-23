# Unsigned report attestation statement

Issue #148, programme #142. Product base `5eed91571eb553159a798150b1a7cba06756bc88` includes the #144 suite bindings and #94 merged report contract. An operator who already has a validated report and artifact digests needs an unsigned local JSON file for a separate signer. The issue asks for “a standard file to ingest,” including distinct skipped and errored counts.

BD-001. The owner approved the permanent predicate type `https://ocelle-hq.github.io/muster/attestation/report/v1`. BD-002. Accept one or more explicitly supplied named subjects by repeating --subject. BD-003. Only prepare unsigned evidence locally. Leave signing, credentials, publishing, storage services and verification policy to the operator's external tooling.

| ID | Requirement |
| --- | --- |
| FR-001 | Add top-level `muster attest --report <file> --subject <name>@sha256:<hex> [--subject ...] [--output <file>]`. Help explains unsigned output. --report is this command’s required input. |
| FR-002 | Read the report into one Buffer, hash those exact bytes and validate that same JSON with the shipped structural and semantic report-v1 validator. Accept valid failing, skipped, errored, legacy and merged inputs. |
| FR-003 | Emit an in-toto Statement v1 with the approved predicate type and named SHA-256 ResourceDescriptors. Produce sorted unique subject pairs and canonical UTF-8 output according to the contract. |
| FR-004 | Publish a closed Draft 7 predicate schema and a human-readable page at the approved URI. Include actual producer versions, report schema identifier, raw report digest, all five counters, source-suite method and only observed model records. Preserve unknown/mixed provenance and source suite boundaries. |
| FR-005 | Write a complete result to stdout or a named new file. A valid statement exits 0 independently of the underlying grading exit. Invalid arguments, invalid report or output failure exit 2 with useful stderr and empty stdout; preserve the input and existing destinations. |
| FR-006 | Document external Cosign whole-statement blob signing and GitHub Actions custom predicate mode, plus independent verifier steps. Explicitly distinguish caller-supplied subject digest, report digest, signing identity and verifier policy. |
| NFR-001 | Identical report bytes and logical subject set yield identical output, independent of subject order, checkout path, cwd, time or credentials. Read no key, perform no network operation and add no runtime dependency. |
| C-001 | Preserve existing report/envelope/merge/CLI behavior, actions and release workflow. The new predicate is a distinct schema. Use benign fixtures and fake/offline tests. |

SC-001. A golden statement parses as Statement v1 and its predicate independently validates with the published schema. Its report digest equals an independent hash of the raw input and each declared subject is present. SC-002. Permutation, duplicate subjects, repeat/cwd, non-ASCII and presentation-only report changes satisfy the byte contract. SC-003. Cover all five counts, static/live/replay, homogeneous and mixed suites, incomplete/absent provenance, opt-in and omitted requested models, and genuine #94 multi-suite input. SC-004. Assert process status, stdout, stderr and destination bytes for malformed subjects, bad input, shape-valid semantic negatives, and output collisions. SC-005. Built package runs offline from a lookalike cwd; built site contains the documentation URI and canonical schema bytes. Signing recipes are source-checked examples only.
