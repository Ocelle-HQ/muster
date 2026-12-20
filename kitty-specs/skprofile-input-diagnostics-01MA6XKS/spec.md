# Mission Specification: skprofile input diagnostics

**Mission Branch**: `fix/236-skprofile-input-diagnostics`
**Created**: 2026-12-19
**Status**: Draft
**Input**: GitHub issue Ocelle-HQ/muster#236 — "[M54] skprofile-input-diagnostics — report missing doctrineRoot before resolving profile paths" (programme #204, wave 2, non-blocking for PR #203). Follows the diagnostic and redaction conventions of #228 (`kitty-specs/cli-recording-diagnostics-01M9ZMJC/`, closed) and #210.

## Source and baseline

QA3-004 reported a raw `TypeError` when `doctrineRoot` was absent from a Spec Kitty profile manifest. The manifest type requires the field (`src/adapters/spec-kitty-profile/manifest.ts`, `SkProfileManifest`) and path resolution consumes it (`resolveSkProfileManifestPaths`, manifest.ts:87-105). The CLI casts the parsed document to `SkProfileManifest` without validating it and resolves it outside any `try` (`doSkProfileRun`, `src/cli/index.ts:2852`), so the first bad value throws inside Node's `path` module and reaches the top-level handler as `muster: unexpected error: …` (index.ts:3519).

### Reproduction at baseline (based on origin/dev 2208901, built CLI, run from a different working directory)

Each case copies `examples/skprofile/`, changes only the named field (or the whole document), and runs `muster skprofile run <copy>/manifest.yaml`. Rows marked *code* were derived by reading the cited code at HEAD; the others were also run by the squad.

| Field / document | Value | Observed | Exit |
|---|---|---|---|
| — | untouched example | `PASS …` | 0 |
| `doctrineRoot` | omitted | `muster: unexpected error: The "path" argument must be of type string. Received undefined` | 2 |
| `doctrineRoot` | `null` | same, `Received null` | 2 |
| `doctrineRoot` | `42` | same, `Received type number (42)` | 2 |
| `doctrineRoot` | `true`, a list, a mapping (*code*: `isAbsolute` at manifest.ts:76 rejects non-strings) | same raw `"path" argument` TypeError | 2 |
| `doctrineRoot` | `""` | resolves silently to the manifest directory; a finding-shaped `FAIL …` report with every reference unresolvable | 1 |
| `doctrineRoot` | `"  "` (*code*: manifest.ts:76 keeps the spaces) | Linux: `adapter run failed: … doctrineRoot "<absolute path>" does not exist on disk`; not run on Windows, where trailing-space path normalisation may instead behave like `""` | 2 |
| `doctrineRoot` | `./nope` | `muster: spec-kitty-profile adapter run failed: … doctrineRoot "<full private absolute path>" does not exist on disk` (references.ts:73-81) | 2 |
| `doctrineRoot` | a regular file (*code*) | `… doctrineRoot "<absolute path>" is not a directory` (references.ts:82-85) | 2 |
| `profilesDir` | omitted / `null` / number (*code*: manifest.ts:93) | same raw `"path" argument` TypeError | 2 |
| `profilesDir` | `""` | resolves to the manifest directory, which holds no `*.agent.yaml` (profile.ts:171-178): `PASS … 0 error finding(s) across 0 profile(s)`, a false PASS | 0 |
| `profilesDir` | `./nope` | `adapter run failed: ENOENT: no such file or directory, scandir '<absolute path>'` (profile.ts:172) | 2 |
| `schemaPath` | omitted / `null` / number (*code*: manifest.ts:94) | same raw `"path" argument` TypeError | 2 |
| `schemaPath` | `""` | `adapter run failed: EISDIR: illegal operation on a directory, read` | 2 |
| `schemaPath` | `./nope` (*code*: schema.ts:71 `readReportInputSync`) | `adapter run failed: ENOENT: … open '<absolute path>'` | 2 |
| `schemaPath` | a file with the wrong digest (*code*) | `adapter run failed: schema digest mismatch at <absolute path>: …` (schema.ts:73-75) | 2 |
| document root | empty file (YAML `null`) | `muster: unexpected error: Cannot read properties of null (reading 'profilesDir')` | 2 |
| document root | a scalar or a list (*code*: `raw.profilesDir` is `undefined`) | `muster: unexpected error: The "path" argument must be of type string. Received undefined` | 2 |

Four defect classes follow: (1) a raw internal error for absent, null and wrong-type path values and for a non-mapping document; (2) a misleading result for a blank value (a finding-shaped FAIL for `doctrineRoot`, a false PASS for `profilesDir`); (3) an absolute-path leak in every unavailable-path message; (4) whitespace-only values misclassified as unavailable directories.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A manifest with a bad `doctrineRoot` gets a clear input error (Priority: P1)

An operator runs `muster skprofile run manifest.yaml` with `doctrineRoot` omitted, null, blank or not a string. They get a one-line diagnostic that names the field, states the expected shape, and exits 2, with no stack trace or `TypeError` text.

**Why this priority**: This is the reported bug (QA3-004).

**Independent Test**: Copy `examples/skprofile/`, apply each bad value, run the packaged CLI from another directory, and assert the message, the exit code and the absence of internal error text.

**Acceptance Scenarios**:

1. **Given** a manifest without `doctrineRoot`, **When** `muster skprofile run` is invoked, **Then** stderr names `doctrineRoot`, states that a non-empty path string is expected, and the exit code is 2.
2. **Given** `doctrineRoot` is `null`, `""`, whitespace only, `42`, `true`, a list or a mapping, **When** the command runs, **Then** each is rejected with the same kind of diagnostic naming the field and the offending type from the FR-002 vocabulary (never echoing a wrong-type value).
3. **Given** `--json` is requested, **When** any of the above occurs, **Then** stdout is empty, stderr carries the same single `muster: <message>` line as without `--json`, and the exit code is 2 (FR-006).

### User Story 2 - An unavailable path is distinguishable from a missing field (Priority: P1)

An operator whose `doctrineRoot`, `profilesDir` or `schemaPath` is a well-formed path that does not exist, has the wrong kind, or cannot be read gets a diagnostic that says the path is unavailable, not that the field is missing, and that contains no private absolute path.

**Why this priority**: The two failures need different fixes; conflating them sends the operator in the wrong direction. It also closes the path leak.

**Independent Test**: Point each field at `./nope` and at the wrong kind of entry (a file for a directory field, a directory for `schemaPath`); for `doctrineRoot`, also inject an unreadable-subtree error; compare messages with User Story 1.

**Acceptance Scenarios**:

1. **Given** `doctrineRoot: ./nope`, **When** the command runs, **Then** the message names the field and echoes `./nope` as written, uses the unavailable-path phrase, differs from the missing-field message, and contains no absolute path.
2. **Given** an absolute `doctrineRoot` that does not exist, **When** the command runs, **Then** the value appears as `[absolute path]` (BD-4).
3. **Given** a valid relative or absolute path, **When** the command runs, **Then** it resolves exactly as before.

### User Story 3 - Adjacent required path fields and the document root get the same guard (Priority: P2)

`profilesDir` and `schemaPath` demonstrate the same failures at baseline (see the table), so they get the same shape guard and the same unavailable-path messages. A manifest whose root is not a mapping gets a diagnostic of the same class. Optional path fields (`activationConfigPath`, `projectionManifestPath`) keep their current behaviour.

**Why this priority**: Resolves OQ-16 (BD-1, BD-5) without widening scope beyond demonstrated defects.

**Independent Test**: Run the FR-001 value matrix against `profilesDir` and `schemaPath`, and run an empty, scalar and list document; assert the diagnostics.

**Acceptance Scenarios**:

1. **Given** a bad value for `profilesDir` or `schemaPath`, **When** the command runs, **Then** it produces the same diagnostic shape as for `doctrineRoot`, naming its own field.
2. **Given** `profilesDir: ""`, **When** the command runs, **Then** it is rejected as a blank value with exit 2 (today a false PASS, exit 0).
3. **Given** an empty, scalar or list document, **When** the command runs, **Then** one line says the manifest root must be a mapping, exit 2, and no `unexpected error:` prefix appears.
4. **Given** an optional path field is absent or a valid string, **When** the command runs, **Then** behaviour is unchanged.

### Edge Cases

- `doctrineRoot` is an absolute path to an existing directory: still accepted, unconfined (standalone mode).
- The manifest is JSON rather than YAML: one `parseYaml` call handles both (manifest.ts:58-72), so the same validation applies; a test covers it (SC-005).
- Several fields are bad at once: the order is fixed by FR-013.
- `" ./doctrine"` (leading space, non-blank): passed to resolution untrimmed, as today (FR-001), and reported in the unavailable-path class.
- The shipped clean example and the existing profile checks keep their exact results.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Before any path resolution, the system MUST validate that `doctrineRoot` is a string that is non-empty after trimming, and reject omitted, `null`, blank/whitespace-only, and non-string values (number, boolean, list, mapping). The trim is used only to test for blank; a non-blank value is passed to resolution untrimmed (FR-007).
- **FR-002**: A rejected `doctrineRoot` MUST produce a controlled input error (`ExecutionError`) that names the field `doctrineRoot`, states the expected shape (a non-empty path string) and the offending type, and exits 2, the documented execution-error code (`src/cli/index.ts:11-14`; `site/src/content/docs/reference/cli.md`, "Exit codes"). The offending type comes from the fixed vocabulary: missing, null, number, boolean, list, mapping, blank string. A wrong-type value is never echoed.
- **FR-003**: No raw `TypeError`, stack trace, errno text, or `unexpected error:` prefix MAY reach the user for any value in FR-001, for the same values of the FR-008 fields, or for a FR-010 document.
- **FR-004**: A well-formed in-scope path whose target is unavailable MUST be reported in an unavailable-path class whose fixed message phrase differs from the FR-002 missing/invalid phrase, naming the field and echoing the value per FR-005.
  - **MUST**: absent; wrong kind (for `doctrineRoot` and `profilesDir`, not a directory; for `schemaPath`, a directory). Tested on Windows and Linux.
  - **SHOULD**: unreadable. For `doctrineRoot` this arrives through the subtree walk, not the root `statSync` (an unreadable directory passes `statSync`; `walkRecursive` rethrows non-`ENOENT` errors raw, references.ts:97-103). Tested with an injected fs error, which is deterministic on both platforms; a POSIX chmod test is optional.
  - The `schemaPath` digest-mismatch message (schema.ts:74) keeps its meaning but shows the field value per FR-005.
- **FR-005**: No diagnostic covered by this mission (FR-002, FR-004, FR-010) MAY contain a private absolute path. Messages are built from the pre-resolution manifest value, never from `resolve()`/`join()` output (BD-4). A relative value is echoed as written, inside the existing `"${value}"` quoting, with control characters replaced by a space (the `repo-run.ts:34` convention). An absolute value (POSIX, drive-rooted, UNC) is shown as `[absolute path]` through the existing `portableDiagnosticText` helper (`src/cli/report/static.ts:700`; precedents index.ts:377, repo-run.ts:33). No new redaction mechanism and no length cap are added.
- **FR-006**: With `--json`, an input error covered by this mission writes nothing to stdout (no partial report and no error JSON), writes exactly one `muster: <message>` line to stderr, the same line as without `--json`, and exits 2. No JSON error object is introduced: #228 defines only the stderr prefix, exit codes and stream discipline (`src/cli/index.ts:16-18`, top-level handler :3516-3521).
- **FR-007**: Valid relative and absolute values of `doctrineRoot`, `profilesDir` and `schemaPath` MUST resolve exactly as before (relative to the manifest's directory; absolute untouched, manifest.ts:75-77). `resolveSkProfileManifestPaths` keeps its behaviour for valid input.
- **FR-008**: `profilesDir` and `schemaPath` are demonstrated (baseline table) and MUST receive FR-001 to FR-005. "Demonstrated" means the baseline shows, for a field, any of: a raw internal error, a misleading result (silent or false PASS, finding-shaped FAIL), or an absolute-path leak. Optional-field behaviour MUST NOT change (BD-1); see C-001 for the known residual.
- **FR-009**: The shipped clean example (`examples/skprofile/`) and the existing skprofile check fixtures MUST retain their current results, findings and exit codes.
- **FR-010**: A manifest document whose root is not a mapping (empty file, scalar, list) MUST produce one controlled input error of the FR-002 class stating that the manifest root must be a mapping, exit 2.
- **FR-011**: Repo mode is unchanged: the `muster run` guard for `skprofile.*` paths (`src/cli/repo-inputs.ts:77-80`, order schemaPath, profilesDir, doctrineRoot at :195-199), its order and its messages stay byte-stable. A shared predicate is allowed; shared wording is not required. Standalone mode keeps accepting absolute and `..` values without confinement.
- **FR-012**: Validation (FR-001, FR-008, FR-010) runs before `resolveSkProfileManifestPaths` is called. Placement (CLI or an adapter pre-check) is a plan decision.
- **FR-013**: Diagnostic order is deterministic. All shape checks run before any filesystem access other than reading the manifest: first the document root (FR-010), then `profilesDir`, `schemaPath`, `doctrineRoot` (manifest.ts:93-95). The first failing check wins and produces the only line. Unavailable-path errors stay at their current adapter position (schema, then profiles, then manifest checks, then references; adapter `index.ts:170-172`, :133), so precedence among already-failing inputs is unchanged; only their text changes.

### Non-Functional Requirements

- **NFR-001**: Diagnostics are deterministic: the same input yields byte-identical output, on Windows and Linux.
- **NFR-002**: The core/adapter boundary holds: no `src/core/` import from `src/adapters/`.
- **NFR-003**: Validation adds no network or process dependency; file reads stay plain `node:fs`.

### Constraints

- **C-001**: Scope is Spec Kitty profile manifest input and its diagnostics only (BD-5). No change to doctrine contents, profile scoring, activation policy, or schema pinning. Out of scope: sibling adapters with the same unvalidated cast (for example `memory-utilization`, index.ts:1417-1418); `cases` and `schemaSha` hygiene and the manifest-read message (the BD-5 follow-up). Known residual kept by BD-1: an optional path field present as `null` or a non-string (manifest.ts:96-105 tests only `=== undefined`) still raises the raw `"path" argument` TypeError; it is not fixed here. Second known residual (BD-6): an optional path field (`projectionManifestPath`, `activationConfigPath`) that points at a missing file or a directory still prints the resolved absolute path in a raw `ENOENT`/`EISDIR` line (exit 2, empty stdout); this predates the mission and is deferred to the BD-5 follow-up.
- **C-002**: Output stays byte-stable for inputs that were already valid.
- **C-003**: The fix ships as an unscoped `fix:` (it touches `src/`, which the npm package ships).
- **C-004**: Legal fields: none apply. Make no AI Act role claims.
- **C-005**: Intentional exit changes: blank `doctrineRoot` moves from exit 1 with a FAIL report on stdout to exit 2 with empty stdout; blank `profilesDir` moves from exit 0 (false PASS) to exit 2. C-002 does not apply because the input was never valid. On these exit-2 paths no report is printed or captured (index.ts:2864 runs only after a successful adapter run).

### Key Entities

- **SkProfileManifest**: the adapter's input document; `doctrineRoot`, `profilesDir`, `schemaPath`, `schemaSha` are required; `activationConfigPath`, `projectionManifestPath` are optional.
- **Input diagnostic**: a single controlled stderr line naming a manifest field (or the manifest root), the problem class (missing/invalid or unavailable) with its fixed phrase, and the expected shape.

## Binding decisions

- **BD-1 (issue OQ-16)**: Apply the guard to other required path fields only where the same failure is demonstrated at baseline; preserve optional-field behaviour. Source: issue #236, "Open questions".
- **BD-2 (operator, this session)**: The mission is based on `origin/dev` (the code cited by the issue exists only there) and its PR targets `dev`.
- **BD-3 (operator, this session)**: The `.kittify/config.yaml` activation lists removed on dev by fba69cc are restored locally only and never committed in this mission; the dev breakage is reported separately.
- **BD-4 (DM-01MA703J38EP923B8WEP240N4A, operator)**: Redaction = fold absolute. Messages are built from the pre-resolution manifest value, never from `resolve()`/`join()` output. Relative values are echoed as written (sanitised per FR-005); absolute values (POSIX, drive-rooted, UNC) are shown as `[absolute path]` using the existing `portableDiagnosticText` helper (#210 precedent), no new mechanism.
- **BD-5 (DM-01MA703RR1BGH6NYN46XHQMQ4Z, operator)**: Scope = same seam, rest deferred. In scope: shape validation of `doctrineRoot`/`profilesDir`/`schemaPath`; a non-mapping manifest root as a same-class diagnostic; unavailable-path and absolute-path leaks for `doctrineRoot`, `profilesDir`, `schemaPath` and the schema digest-mismatch message. Deferred, with one named follow-up issue filed by the operator: `cases` and `schemaSha` hygiene (a missing `cases` raises a raw TypeError wrapped as `adapter run failed`, manifest.ts:109; a missing `schemaSha` already gives a controlled but not field-named `unknown schemaSha: undefined`, schema.ts:70), and the manifest-read error's absolute manifest path (an operator-typed CLI argument, #228 DQ-1).
- **BD-6 (DM-01MA8AN176YJHRRG4H6ETKSK9G, operator, pre-merge squad)**: Optional-field absolute-path leak = document and defer. Name it in C-001, the follow-up issue and the PR body; no code change (BD-1).

## Success Criteria *(mandatory)*

- **SC-001**: For every value in FR-001 applied to each of `doctrineRoot`, `profilesDir` and `schemaPath`, and for every FR-010 document, the run ends in a controlled diagnostic naming the field (or the manifest root), exit 2, and its stdout and stderr contain neither `unexpected error`, `TypeError`, nor the test's temporary directory, working directory or home directory. The same path check holds for the FR-004 MUST cases and the digest-mismatch case. Every run in this matrix uses a readable, parseable manifest, so the deferred manifest-read message is outside it.
- **SC-002**: The missing/invalid and unavailable-path messages use different fixed phrases, and a test asserts both for each in-scope field.
- **SC-003**: The packaged CLI, run from a different working directory, passes the SC-001 assertions, and under `--json` stdout is exactly empty with the same single stderr line and exit 2.
- **SC-004**: `examples/skprofile/` still reports `PASS`, 0 errors, exit 0; the existing absolute-`doctrineRoot` test (`tests/skprofile/cli.test.ts:124-144`) still passes; the full offline suite passes (verified on Linux, per the repo's test baseline).
- **SC-005**: A JSON-format manifest with an omitted `doctrineRoot` gives the same diagnostic as the YAML case.
- **SC-006**: A test pins the unchanged `muster run` message for an absent `skprofile.doctrineRoot` in repo mode (FR-011).

## Assumptions

- Unreadable directories cannot be produced deterministically on Windows or as root on POSIX, so the SHOULD arm of FR-004 is tested by injecting the fs error.

## Carried to plan

- Mirror #228's stream discipline and #210's fold; do not add a parallel mechanism. `portableDiagnosticText` lives in `src/cli/report/static.ts` and no adapter imports `src/cli/` today, while the unavailable-path messages are raised in the adapter from resolved paths: the plan decides how the pre-resolution value reaches those messages (BD-4).
- Decide where validation lives (FR-012).
- Verify the repo-mode whitespace-only path: `relative()` accepts `"  "` (repo-inputs.ts:78), so whether it reaches the new standalone guard depends on the capture order. Record the result; repo-mode behaviour is not changed here (FR-011).
- Import direction (R5-n1): `src/cli/report/static.ts:19` already imports the spec-kitty-profile adapter, so an adapter import of `portableDiagnosticText` would create a cycle. The plan must place the fold where both sides can use it without one (for example a small neutral helper, or folding at the CLI boundary while the adapter keeps pre-resolution values), and must still satisfy US2-AC1 for the adapter-raised messages.
- Extend NFR-002 in the plan's design notes: no adapter-to-`src/cli` import (R5-n2).
- Pin the repo-mode outcome for whitespace-only values (R5-n3) and the meaning of "adapter pre-check" in FR-012 (R5-n4).
- CI is Linux-only, so Windows-specific path checks cannot run there; the plan names the Linux-checkable equivalents (R5-n5).
