# Implementation plan

## Technical Context

**Language/Version**: TypeScript 6.0.3 strict on Node 22.23.5.
**Primary Dependencies**: Existing frozen pnpm 10.27.0 lockfile and Vitest 4.1.9. No new runtime dependency.

Pinned source 5eed91571eb553159a798150b1a7cba06756bc88; owner-approved permanent predicate and repeatable named subject contract in spec.md and contracts/statement.md. Two work packages; develop pure mapping first, then register the command and publish the interface documentation.

| Concern | Implementation and evidence | Owner |
| --- | --- | --- |
| IC-01 Report binding and predicate identity | Pure core constructor takes the validated ReportV1, independently obtained raw buffer digest and validated subjects. Reuse the shipped loadReportSchema $id and existing canonicalJson. Root predicate schema is the only hand-maintained schema source. Golden contains stable fixture bytes, not a local build version or dynamic timestamps. | WP01 |
| IC-02 Provenance and ordering | Explicit truth table for missing, mixed and homogeneous suite/run methods; distinguish caseIndex from case ID and merger from producer. Emit only approved projection fields. Test nested permitted model, same model across roles/cases, old/merged and inconsistent input. | WP01 |
| IC-03 CLI and publication | A separate registerAttestCommand wires directly next to registerMergeCommand; no report-finalizer path or provider setup. Read one Buffer, strict UTF-8/JSON, call validateReport, hash the same Buffer, build canonical output. Use a fresh sibling temporary file and atomic no-replace publication (e.g. exclusive link), with cleanup and diagnostics on failure. No new runtime packages. | WP02 |
| IC-04 Public docs and integration | Starlight page at attestation/report/v1, static build endpoint for schema.json, link from CLI reference. Verify built paths under the /muster base and compare schema content. Include both external signer recipes with accurate input distinctions. | WP02 |

Baseline controls: exact dev source lacks registerAttestCommand and the predicate schema. WP01 proves a semantic emitter failure with a benign synthetic test; WP02 records unknown-command red before registration. Compare one committed report, whitespace-only alternative and validator semantic negatives. Evaluate canonical UTF-8 output against independently authored golden and Draft 7 Ajv validation. Mutate dropping skipped/errored counts or hashing parsed JSON and demonstrate specific failure in scratch. For legacy reports without suite provenance, no default method or model is defensible.

Acceptance commands use Node 22/pnpm 10, frozen lock, shared heavyweight lock and repository AGENTS. Focused Vitest, production/test typecheck, build, site build, packed-install CLI smoke from unrelated cwd and canonical citation/register checks. Verify new golden independently without regenerating #144 report fixtures. No actual signing identity, action dispatch, external upload, registry or credential is needed.
