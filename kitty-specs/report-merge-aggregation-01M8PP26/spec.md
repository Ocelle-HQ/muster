# Aggregate versioned reports

**Mission** report-merge-aggregation-01M8PP26 · **Branch** feat/report-merge-aggregation · **Source** [Ocelle-HQ/muster#94](https://github.com/Ocelle-HQ/muster/issues/94)

Issue #94 requires “one merged report that is itself a valid report-v1 envelope”. A CI job can run checks independently and then consume one stack verdict without interpreting twelve private output formats. Its thirteen acceptance criteria form the completion conditions. Epic #91 owns downstream renderer integration. No new schema version or ADR is requested. [Normative report evidence model](../../docs/rubric/report-evidence-model.md)

## Functional requirements

- **FR-001**: Provide `muster report merge <dir> [--report-format json] [--output <name.json>]`. Default to canonical JSON on stdout; explicit output selects a side file in the given directory and leaves stdout empty. Existing commands retain their own option sets.
- **FR-002**: Apply the published validateReport function to every candidate envelope and to the assembled result before emitting bytes. Preserve the v1 structural and semantic contract.
- **FR-003**: Discover direct regular JSON files only; never descend into subdirectories or follow links. Recognize M10's deterministic files and renamed reports. Warn deterministically on ignored unrelated entries. Publish this convention for the action.
- **FR-004**: Sort source basenames by UTF-16 code units before validation/combination. Retain native suite/case/finding/trial order within each source and sort the unioned rules by ID with the same comparator.
- **FR-005**: Sum total, passed, failed, skipped and errored over validated top-level case populations. Preserve upstream native execution exit 2 even for a valid zero-case report; otherwise any source exit 1, false root ok or failed/errored case yields 1, including a native exit 1 with zero cases. Only the remaining all-pass/skip stack yields 0. Apply this conservative rule to every cardinality, including contradictory roots admitted by validateReport. Return the same code carried by a successfully emitted artifact.
- **FR-006**: Preserve native nesting and one-hot top-level case outcomes. A three-trial k-of-n case contributes exactly one to the suite and run counts.
- **FR-007**: Deduplicate exactly equal rule records by canonical bytes for a given ID. Reject differing metadata for the same ID with exit 2 and both source names. Preserve rule references, fingerprints and all nested findings.
- **FR-008**: Reject every unsupported schemaVersion before aggregation, identifying the source basename, encountered version and expected version "1". Never summarize a silently selected compatible subset.
- **FR-009**: Namespace suite and case identities injectively using source identity, native layer and original ordinal/ID so repeated IDs, including duplicates within one source, remain distinguishable.
- **FR-010**: Preserve source traceability using the portable source identity and original suite/case IDs; preserve evidence.layer and every measured observation. A documented lookup derives the same source token from the source report's basename.
- **FR-011**: Empty or all-ignored input fails with code 2. A singleton preserves counts, rule and evidence content and preserves its verdict whenever its root and case outcomes agree. Contradictions use FR-005’s conservative precedence. The explicitly selected prior output must match the merger’s own command, merge inputId namespace and validator; unrelated destinations remain intact. Invalid JSON, broken report structure, semantic violations and unreadable directories produce actionable diagnostics; identify the offending basename when available. Produce no new/partial artifact on input or publication error.
- **FR-012**: Carry timing only when every source supplied its designated nondeterministic object; namespace subjects by source, preserve observation order and retain an explicitly measured empty list. Mixed or wholly untimed input omits the entire object.
- **FR-013**: Ship a reproducible merged golden plus literal controls under fixtures/report/merged/. Test the actual npm package contents and document generation.

## Constraints

- **C-001**: Maintain legacy stdout/stderr/exit behavior and #92's subprocess comparison corpus. Neither renderers nor format choices on existing commands change here.
- **C-002**: Exit 0/1/2 as specified. Input or write errors exit 2 without a false successful partial summary. A valid input with native exit 2 still produces a valid merged report and exit 2. Invalid input and publication errors return 2 without publishing a result.
- **C-003**: Identical inputs with the same filenames produce identical canonical UTF-8 bytes across fresh roots, shuffled directory order, and locales; no host path, clock or environment-derived metadata.
- **C-004**: Local filesystem only. Treat the caller-selected root and its ancestors as stable and trusted; inspect direct entries through no-follow handles, checking regular-file identity after open and before read. Constrain discovery and output to direct children of the supplied directory; reject traversal, symlink input/output escape and clobbering unrelated/source files.
- **C-005**: Own src/core/report/merge.ts; retain src/core/merge.ts and the published v1 schema unchanged. Core remains adapter-independent.
- **C-006**: Operate only on projected input evidence. No environment lookup for secrets/endpoints, dereference of locations, transcript reconstruction or inclusion of raw filenames in report metadata. Existing permissible normative URLs survive.

## Nonfunctional requirements

- **NFR-001**: A standard v1 consumer can validate the output offline without merge-specific decoding.
- **NFR-002**: Repeatability, output confinement and preservation of source files are observable in CLI tests.

## Success criteria

- **SC-001**: Merge all twelve #92 checked-in reports. Validate through the installed v1 structural and semantic entry point.
- **SC-002**: At least three layers with all four nonzero status buckets yield the arithmetic sum and traceable identities.
- **SC-003**: One shared M10 k-of-n fixture supplies both the original and merged counting tests. Three child trials remain in order under exactly one counted case.
- **SC-004**: Repeated and deliberately reversed input orders produce identical bytes.
- **SC-005**: Suite, evidence, direct-trial and observed-group-trial references resolve. Equal rules deduplicate; conflicting metadata and dangling references fail.
- **SC-006**: A mixed-v1/unsupported pair yields exit 2, both versions and the offending source.
- **SC-007**: Distinct sources and duplicate native IDs produce distinct traceable case IDs without dropping cases.
- **SC-008**: Empty, single, malformed, unreadable and unsafe output paths behave as documented; failed runs preserve existing files.
- **SC-009**: Observe all-timed, mixed and no-timing input cases. Only all-timed input exposes measurements.
- **SC-010**: Run the report-directory guide commands verbatim in an offline review scratch directory.
- **SC-011**: Regeneration reproduces checked-in merged bytes; actual packed archive includes merged golden and controls.
- **SC-012**: #92's 76-case raw comparison remains green, and src/core/merge.ts and the schema have no diff.
- **SC-013**: Strict source and test typechecks, build, full tests, coverage, NI guards and applicable hosted Sonar gate pass.
