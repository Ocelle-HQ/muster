# Implementation plan — Markdown report renderer

## Technical Context

**Language/Version**: TypeScript 6.0.3 strict on Node 22.23.5.
**Primary Dependencies**: Existing frozen pnpm 10.27.0 lockfile and Vitest 4.1.9. No new package.
**Testing**: Independent offline controls, source and test typechecks, build and hosted CI.

**Base** `0e1b89b` (#141) · **Branch** feat/report-markdown-renderer · **Status** Author draft

Implement one pure renderer over the shipped frozen ReportV1. Add Markdown as a sibling serialization inside the existing side-file writer. Keep all existing legacy output code and JSON serialization byte-stable. The format-specific writer action starts only after a single native projection and its established privacy pass.

## Technical and contract choices

Use Node 22.23.5, pnpm 10.27.0, TypeScript 6.0.3, Vitest 4.1.9, Commander 15.0.0, Ajv 8.20.0 and Node crypto. Retain the frozen dependency graph and existing CI pins. Read [research](research.md) and [Markdown contract](contracts/markdown.md). No environment or administrative change.

Do not add a generic report renderer interface or duplicate the union's schemas. The shared Markdown parts receive only frozen types. Envelope orchestration walks the report's finding owners inventory once and buckets by rule ID. Keep findings in their retained order within each group, show their owner contexts, and avoid duplicating full finding text in case rows. Data walking uses explicit fields and a never-checked layer switch as a compile-time change detector. Most branches simply dispatch shared sections. At most two functions can render layer-specific evidence: crosslayer survival and crosslayer contradiction. Record the exact count and justify each against the crosslayer row in the shipped #92 evidence-model composition table (AC-9). Case ordering is a stable sort over a copy. Formatting preserves native string, boolean and numeric values and distinguishes absent from zero. Do not derive a trial or threshold from aggregate case fields.

A pure renderer outputs structural syntax plus escaped literal content. Encode punctuation to inert entities before insertion, including syntax that can start autolinks, and use renderer-owned continuation rows for multi-line input. No external parser or renderer dependency. A canonical identity-and-body-checksum footer gives Markdown-only writes the same safety boundary as JSON same-identity replacement. This explicitly chooses a reproducible ownership signal over blindly overwriting any file at the deterministic path.

The existing writer remains the only filesystem publisher. Validate the envelope once, render selected bytes and preflight all selected destinations under their ordered locks, then use the same temp/no-clobber/recheck/replace path for each. Reuse exact JSON bytes. Keep the source-alias check and preserve unrelated temporaries. Partial success after a mid-publication fault is documented. Do not promise multi-file transactionality, add rollback, silently delete user-modified files, or replace absent destinations by rename. Keep the report finalizer responsible for preserving legacy stderr and exit status. Test staged preflight and a deterministic fault during second publication with both an absent first target and a valid same-identity first target. Compare exact before/after bytes to prove which publication committed and which target and unrelated files were preserved. Reject malformed UTF-8 in a prior Markdown file before validating its exact raw-body digest.

## Implementation concern map

| Concern | Work package | Scope and output |
| --- | --- | --- |
| IC-01 · literal formatting and native evidence fidelity | WP01 | New `src/core/report/markdown/parts.ts` with shared text, location, measurement, trial, finding and run group rendering and focused part tests. First work captures shipped references and red fixture controls. |
| IC-02 · complete pure envelope and stable public format | WP02 after WP01 | New `src/core/report/markdown.ts` and envelope tests. Summary, suite/case layout and sort, rule grouping, exhaustive union, timing and identity/checksum metadata. Document installed API and fixtures. |
| IC-03 · CLI and publication | WP03 after WP02 | Actual shared registration is `src/cli/report/options.ts`; this WP extends it and `writer.ts` and makes only format forwarding in `src/cli/index.ts`. Integration, same-root byte parity, reruns/faults and collision tests. |
| IC-04 · goldens, package and independent verification | WP03 | Twelve Markdown siblings under `fixtures/report`, separate regression fixtures where needed; generator; exact equality test and empty-output plant; extend the released pack inventory assertion; real tarball and installed consumer. Scope freeze before release. |

Three work packages in one dependent lane match the issue's shared-parts → envelope → integration ordering. The separate Markdown entry module avoids changing the core barrel while #94 adds merge independently. #93 does not change the merge registration or behavior. The exact package fixture list in `tests/report/release-contract.test.ts` is also shared. #93 inserts a separate single-line `groups.map` for root Markdown siblings immediately beside the root JSON `groups.map`. #94 appends only its exact merged paths after the existing control entries. On integration retain the original JSON/control entries and both additions under the existing exact sorted assertion. Check anchor-sensitive rubric citations and rerun ordinary legacy/report matrices. If #93 lands second, run the epic compatibility smoke with an already-valid merged envelope using the ordinary renderer. That smoke does not authorize a merge-aware branch.

## Proof matrix

- WP01 writes red whitespace, injection, location degradation, and group-shape controls before the helpers. Verify zero available measurements vs unavailable, optional coordinates, exact literal punctuation, and that bare URL/email autolinks and diagnostic text cannot activate GFM syntax. No live transport.
- WP02 exercises all twelve discriminants with direct typed envelopes, adds a disposable unhandled variant to require a compiler error at the never check, and runs status sorting, owner-aware rule grouping, one case/many trials and report footer stability. Preserve all fields, including evidence-local locations, rule locations, nested finding contradictions, provenance fields and root timing.
- WP03 compares legacy stdout/stderr/status under same-root independently staged invocations using existing matrix and offline clock/client controls. Capture the report sibling inventory and raw bytes before scratch cleanup for the existing parity harness, then compare original default JSON artifacts to the JSON from both explicit token orders. Exercise individual formats in all twelve groups, fatal paths with configured reports, explicit resolve refusal and invalid selections. Run all four timing/transcript switch combinations through actual CLI invocations with separate writable report directories. Inspect each artifact destination as well as the streams. For both-format partial success prove already-published bytes remain valid.
- Verify all Markdown siblings under deterministic regeneration twice. Include a true crosslayer with three observed groups and a baseline-failure negative, a skills aggregate, and SOP privacy/timing recipes in targeted tests using in-process mocks. Reuse existing fixtures where their semantics suffice. Recipes and test-only valid envelopes do not become additional package fixtures.
- Run both typechecks, build, full Vitest and nonempty V8 LCOV under the pinned frozen install, then existing secret and citation checks. Inspect an actual offline npm pack, test installed module and golden bytes in an isolated consumer, and record exact paths/counts. Hosted checks and ordinary PR ownership remain with the orchestrator.
