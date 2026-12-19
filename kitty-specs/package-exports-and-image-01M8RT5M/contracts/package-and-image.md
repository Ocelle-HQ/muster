# Supported package and image contract

| Export key | Node artifact |
|---|---|
| ./report/types | An ESM type-only façade with explicit report declarations and an empty runtime module |
| ./report/validate | An ESM façade with declarations and named validateReport, loadReportSchema and renderMarkdown |
| ./schemas/report-v1.json | Existing portable JSON Schema file at schemas/report-v1.json |

Each code export has explicit types and import destinations; expose no root export, wildcard or private dist/src paths. Keep the existing bin and file allowlist semantics. The JSON file remains accessible to consumers through the documented subpath, and can be resolved/read without using a Node-version-sensitive import attribute example.

The image uses the reviewed Linux AMD64 manifest digest and UID/GID 65532:65532; the executable invocation is /nodejs/bin/node /app/dist/cli/index.js. Package inputs and installed production graph are assembled outside the image build, which has no network. Run with a separate read-only input and writable report destination. Version metadata derives from the checksum-verified tarball and exact reviewed revision.

The canonical registry reference uses ghcr.io/ocelle-hq/muster:<released-version>. Publish version tags only. Existing identical verified manifests are idempotent and a conflicting existing tag fails. An image-only retry requires a reviewed workflow and a safely parsed exact version with registry checksum, release and source evidence; it does not have npm publishing credentials. Preflight cannot claim registry or image success. Existing public-release hold applies to both destinations.

Automatic publication requires a successful verified main release. Manual image-only recovery must run the reviewed main workflow and verify its exact release version, source tag and npm tarball integrity. Neither path publishes on a dev push or pull request. Keep the 2.0.0 production hold in effect.

Serialize automatic and manual writers with the same version-keyed concurrency group and cancel-in-progress disabled. An approved build records the exact OCI manifest digest over its actual serialized manifest, tied to the verified npm integrity, source, platform and smoke-tested image. Transfer this exact image and receipt between build and publish. A retry may verify and reuse that trusted artifact and receipt, or independently reproduce the same immutable digest. If an existing version tag has a different digest or the expected original digest cannot be established independently, stop without replacing the tag. Following a push, resolve the remote tag and compare its manifest digest with the approved receipt. Metadata labels alone cannot establish byte equality.
