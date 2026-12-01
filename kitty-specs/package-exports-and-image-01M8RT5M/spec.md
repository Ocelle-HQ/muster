# Public report entry points and release container

**Issue** #150
**Baseline** Muster development commit 5eed915
**Release target** 2.0.0, subject to the existing release hold

| Requirement | Acceptance |
|---|---|
| FR-001 | Export exactly @ocelle/muster/report/types, @ocelle/muster/report/validate and @ocelle/muster/schemas/report-v1.json. Preserve ESM, the muster executable, and the packed reports. |
| FR-002 | Installed consumers can type-check against the report declarations, invoke validateReport and the existing documented loader/Markdown helpers, and resolve or read the exact installed schema bytes. Migrate the current documented deep imports. |
| FR-003 | Build a Linux AMD64 OCI CLI image from the same package bytes and pinned production dependencies. Run as numeric UID/GID 65532 on digest-pinned Node 22 distroless with an exec entrypoint. |
| FR-004 | Publish a matching immutable version tag to GHCR only following npm release verification. Provide a reviewed image-only retry from the exact published version and source tag. |
| FR-005 | Verify sealed package and cached image locally offline. Preserve npm release trust gates, hold, and historical install guidance. |

The supported validator entry point retains named validateReport, loadReportSchema and renderMarkdown exports used in today’s docs. No new runtime dependency, service, port, or root package entry point.

## Success criteria

1. A scratch tarball consumer compiles all documented imports with NodeNext and runs the CLI/validator against fixture reports. All previously packaged report fixture bytes compare exactly.
2. An actual local OCI image returns the same version and an offline static check writes a report valid against the installed package schema; user/provenance checks pass.
3. Offline release controls cover unverified outputs, matching and conflicting existing image tags, retry, and prerelease behavior. Execution of either public release remains held.
