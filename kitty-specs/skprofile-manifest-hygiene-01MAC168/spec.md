# Mission Specification: skprofile manifest hygiene

**Mission Branch**: `fix/241-skprofile-manifest-hygiene`
**Created**: 2026-12-21
**Status**: Draft
**Input**: GitHub issue Ocelle-HQ/muster#241 — "[M54 follow-up] skprofile manifest: cases/schemaSha hygiene, manifest-read and optional-field diagnostics". Follow-up to #236 (merged to `dev` by PR #242); programme #204, does not gate PR #203.

## Source and baseline

#236 gave the three required path fields of a Spec Kitty profile manifest (`doctrineRoot`, `profilesDir`, `schemaPath`) a controlled, field-named, path-free input error. #241 lists what the same manifest still gets wrong, and asks to reuse the #236 seam (`src/adapters/spec-kitty-profile/input-errors.ts`, the one `muster: <message>` line, `tests/skprofile/leak-helper.ts`).

### Reproduction at baseline (origin/dev 415bda9, built CLI, Windows, run from another working directory)

Each case copies `examples/skprofile/` (or `fixtures/skprofile/` for projection rows) and changes only the named part. `<abs>` stands for the full local path that was printed. Direct mode (`muster skprofile run`) unless marked.

| Input | Observed | Exit |
|---|---|---|
| untouched example | `spec-kitty-profile: PASS` | 0 |
| `cases` omitted / `null` | `adapter run failed: Cannot read properties of undefined/null (reading 'length')` | 2 |
| `cases` a string, number or mapping | `adapter run failed: manifest.cases.map is not a function` | 2 |
| `cases: []` | `adapter run failed: spec-kitty-profile manifest: cases must be a non-empty array` | 2 |
| `cases: [null]` | `adapter run failed: Cannot read properties of null (reading 'id')` | 2 |
| `cases: [abc]` or `[{}]` | **PASS**, listing `case undefined` | **0** |
| `cases: [abc]` with `--report` | **PASS**, then `could not write report: report failed v1 validation` | **0** |
| `cases: [{id: 1}, {id: 2}]` | **PASS** | **0** |
| `cases: [{id: "  "}]` (blank id) | **PASS** | **0** |
| `cases` omitted and `doctrineRoot: ./nope` | only the `cases` TypeError | 2 |
| `schemaSha` omitted / `null` / number / `""` | `adapter run failed: unknown schemaSha: undefined` (`null`, `5`, empty) | 2 |
| `schemaSha` holding an absolute path and a newline | two stderr lines, the path echoed raw | 2 |
| `activationConfigPath` missing file | `adapter run failed: ENOENT … open '<abs>'` | 2 |
| `activationConfigPath` a directory or `""` | `adapter run failed: EISDIR …` | 2 |
| `activationConfigPath` not parseable YAML | multi-line `adapter run failed: Flow sequence …` with a code frame quoting file content | 2 |
| `projectionManifestPath` missing, directory or `""` | `… projection manifest: could not read "<abs>": …` | 2 |
| `projectionManifestPath` not JSON | `… projection manifest: could not parse "<abs>" as JSON: …` | 2 |
| either optional field `null`, number or list | `unexpected error: The "path" argument must be of type string` | 2 |
| either optional field holding a NUL | line with `<abs>` | 2 |
| activation config without either expected key | warning finding containing `"<abs>"`, also when the field is written absolute | 0 |
| projection entry whose output file is missing | `projection-output-missing` error finding containing the resolved `<abs>` | 1 |
| projection entry whose `output_path` is `""`, `"."`, absent, a directory or unreadable | `adapter run failed: EISDIR: illegal operation on a directory, read` (unreadable: `EACCES … '<abs>'`, code read), no field named | 2 |
| a profile that breaks the schema | `[error] architect (root): <abs>: must NOT have additional properties` | 1 |
| a profile file that cannot be read | error finding with `ENOENT … open '<abs>'` | 1 |
| a profile file that cannot be parsed | multi-line error finding with a code frame quoting file content | 1 |
| `profilesDir` directly holding no `*.agent.yaml`, no case naming a `profileId` | **PASS across 0 profiles** (repo mode: effective exit 0) | **0** |
| a YAML tag such as `extra: !foo bar` in the manifest | extra `(node:PID) [TAG_RESOLVE_FAILED] YAMLWarning …` lines quoting the file | as without it |
| manifest absent or a directory | `cannot read spec-kitty-profile manifest: … could not read "<abs>": …` (the errno text repeats `<abs>`) | 2 |
| manifest not parseable | `… could not parse "<abs>": <parser message>` | 2 |

On stdout these findings show `<abs>`; `--report` and repo-mode reports already show the finding paths root-relative.

Four defect classes: a raw internal error; a false PASS; a diagnostic that does not name the field; an absolute-path leak (in error lines and in findings).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A bad `cases` or `schemaSha` is named, and never passes (Priority: P1)

An operator or CI job runs `muster skprofile run manifest.yaml` with a malformed `cases` or `schemaSha`. It gets one line naming the field (and the entry position for a case), exit 2.

**Independent Test**: apply each bad value to a copy of the example, run the built CLI, assert the line, exit code and empty stdout.

**Acceptance Scenarios**:

1. **Given** `cases` is omitted, `null`, not a list or empty, **Then** the line names `cases`, states that a non-empty list is expected, exit 2.
2. **Given** a case entry that is not a mapping, has no non-blank string `id`, or has a `profileId` that is not a non-blank string, **Then** the line names the entry by its position (and the key), exit 2. No PASS report is printed or written; `--report` still writes its usual exit-2 stopped report.
3. **Given** `schemaSha` is omitted, `null`, blank or not a string, **Then** the line names `schemaSha`, exit 2.

### User Story 2 - A bad optional path field is named and leaks nothing (Priority: P1)

An operator sets `activationConfigPath` or `projectionManifestPath` to something unusable and gets a field-named line with no private path.

**Independent Test**: for each field: `null`, blank, number, list, NUL, missing file, directory, wrong content.

**Acceptance Scenarios**:

1. **Given** the key is present as `null`, blank or a non-string, **Then** it is rejected like a required path field, exit 2 (BD-5).
2. **Given** a well-formed path to a missing file or a directory, or a value holding a NUL, **Then** the line names the field, says the path is unavailable, shows it per BD-4, exit 2.
3. **Given** a file that exists but cannot be parsed, **Then** one line names the field and shows the path per BD-4, with no absolute path and no code frame.
4. **Given** the key is omitted, **Then** behaviour is unchanged.

### User Story 3 - Skprofile output leaks no local path (Priority: P2)

**Independent Test**: run with an absent, directory and unparseable manifest, by relative and by absolute argument; run each finding case below with plain output, `--json` and `--report`, asserting stdout and the report file separately; run from a temporary directory whose path holds a space and an apostrophe.

**Acceptance Scenarios**:

1. **Given** a manifest argument typed as a relative path, **When** it cannot be read or parsed, **Then** the line shows that path as typed; **given** an absolute one, it shows `[absolute path]` (BD-6). No errno text carries a path.
2. **Given** an activation config of unrecognised shape (with `activationConfigPath` written relative or absolute), or a projection entry with a missing output, **Then** the finding keeps its type and severity and shows the path as written per BD-4 (BD-8).
3. **Given** a profile that breaks the schema, cannot be read or cannot be parsed, **Then** the finding keeps its kind, severity and exit 1, and holds no absolute path and no file content (BD-9).
4. **Given** a projection entry whose `output_path` is empty, absent, `"."`, a directory or unreadable, **Then** a `projection-output-missing` error finding is reported for it, checking continues, exit 1 (BD-10).
5. **Given** the adapter fails with an error none of the FRs covers, **Then** stderr has exactly one line naming no path (BD-9).

### User Story 4 - An empty profile folder does not pass (Priority: P2)

**Acceptance Scenarios**:

1. **Given** `profilesDir` directly holds no `*.agent.yaml` file (empty, only subfolders, or only `*.agent.yml`) and the run would otherwise PASS, **Then** one line names `profilesDir` and says it directly contains no `*.agent.yaml` profile, nothing on stdout, exit 2 (BD-11).
2. **Given** the same folder and a case naming a `profileId`, **Then** today's unknown-`profileId` line is kept, exit 2.

### Edge Cases

- JSON manifests get the same diagnostics as YAML ones.
- Several bad fields: order fixed by FR-009.
- Duplicate `case.id` and unknown `profileId` keep their current check and wording; the echoed value follows FR-016.
- Extra unknown keys in a manifest or a case entry are still accepted.
- A projection entry whose `output_path` is written as an absolute path shows as `[absolute path]`.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `cases` MUST be rejected before any path resolution unless it is a non-empty list.
- **FR-002**: Every case entry MUST be a mapping with a non-blank string `id`; `profileId`, when the key is present, MUST be a non-blank string. The diagnostic names the zero-based position and the key, and never echoes a wrong-type value.
- **FR-003**: `schemaSha` MUST be a non-blank string; otherwise the diagnostic names `schemaSha`. A well-formed but unknown value keeps today's wording, with the echo per FR-016.
- **FR-004**: `activationConfigPath` and `projectionManifestPath`, when the key is present, MUST be a non-blank string; `null` is rejected (BD-5).
- **FR-005**: A well-formed optional path whose target is absent, a directory or unreadable, or whose value holds a NUL, MUST be reported in #236's unavailable-path class, naming the field, with the value displayed as #236 displays required fields (control runs become one space).
- **FR-006**: An optional file that exists but cannot be parsed MUST be reported in one line with the field name, no absolute path and no code frame.
- **FR-007**: The manifest-read and manifest-parse messages MUST show the manifest argument per BD-6 and carry no absolute path from any part of the message.
- **FR-008**: The `activation-config-unrecognized-shape` finding MUST show `activationConfigPath` as written in the manifest, and the `projection-output-missing` finding MUST show `output_path` as written in the projection manifest, both per BD-4. Type, severity, `ok` and exit code are unchanged.
- **FR-009**: All shape checks run before any filesystem access beyond reading the manifest, in this order: root, `profilesDir`, `schemaPath`, `doctrineRoot` (as #236), then `schemaSha`, `cases` (entries in list order), `activationConfigPath`, `projectionManifestPath`. The first failure produces the only line.
- **FR-010**: Every input error covered here writes nothing to stdout and exactly one `muster: <message>` line to stderr, the same with and without `--json`, exit 2. No `unexpected error`, `TypeError`, stack trace or raw errno line.
- **FR-011**: Manifests that are valid under FR-001 to FR-004 keep their results, findings and exit codes, except: finding text under FR-008 and FR-012, the `output_path` entries under FR-014, and the zero-profile run under FR-015.
- **FR-012**: The profile findings keep kind, severity and exit 1, and show the profile file as `profilesDir` as written per BD-4, plus `/` and the file name:
  - schema conformance: today's schema message after that path;
  - unreadable profile: a fixed reason from #236's filesystem classification, no errno text;
  - unparseable profile: a fixed reason plus line and column, no parser text and no code frame.
- **FR-013**: In direct mode, any other error out of the skprofile adapter run MUST print exactly one line, `muster: spec-kitty-profile adapter run failed`, except for errors this spec gives their own wording (the typed input, path and digest errors, and the FR-016 messages), which keep it. The line is optionally followed by the error's errno code or class name when it matches a fixed token pattern (`E[A-Z]+`, `[A-Za-z]*Error`); never the error's message. Exit 2. It does not rely on `portableDiagnosticText`.
- **FR-014**: A projection entry whose `output_path` is empty, absent, resolves to a directory, or cannot be read MUST yield a `projection-output-missing` error finding for that entry, with a reason that is not today's "does not exist on disk" text and the value shown per FR-008; the remaining entries are still checked; exit 1.
- **FR-015**: When `profilesDir` directly contains no `*.agent.yaml` file and the run would otherwise PASS, the run MUST stop with one line naming `profilesDir` and saying it directly contains no `*.agent.yaml` profile, nothing on stdout, exit 2. Any other diagnostic for the same input takes precedence.
- **FR-016**: Values echoed by kept wordings (unknown `schemaSha`, duplicate `case.id`, unknown `profileId`) MUST have control runs replaced by one space and an absolute value shown as `[absolute path]`. Quoting is unchanged, so ordinary values stay byte-identical.
- **FR-017**: YAML parses of the manifest, the activation config and the profile files MUST emit no library warning to stderr.
- **FR-018**: `skprofile run --help`, `docs/guides/spec-kitty-conformance.md`, `site/src/content/docs/guides/spec-kitty-conformance.md` and an `## Unreleased` CHANGELOG entry MUST name `schemaSha`, `cases` and the two optional path fields, and record the exit-code changes in C-003.

### Non-Functional Requirements

- **NFR-001**: The same input yields byte-identical output. No stdout, stderr or `--report` output of `muster skprofile run` holds an absolute path that muster derived or read from the environment, on Windows or Linux (identifiers the author writes, such as case or profile ids, print as written). Out of scope: the shared report writer's line naming the operator's own `--report` argument.
- **NFR-002**: No `src/core/` import from `src/adapters/`, and no adapter import from `src/cli/`.
- **NFR-003**: No new dependency, network or process use.

### Constraints

- **C-001**: Spec Kitty profile manifest input, its profile files and the skprofile diagnostics above only. Sibling adapters, doctrine contents, scoring, activation policy and schema pinning are unchanged. `version` validation is not part of #241. No repo-mode (`muster run`) code changes; the shared skprofile checks and finding text also apply to its skprofile layer. FR-004, FR-009, FR-010, FR-013 and FR-015's line are direct-mode contracts: repo mode drops the adapter's stderr, so for the new `cases`, `schemaSha` and zero-profile rejections a `muster run` user sees exit 2 with no field-named line. Repo mode keeps its own capture messages for `activationConfigPath`, and its rejection of any `projectionManifestPath` (so FR-014 has no repo-mode effect).
- **C-002**: The fix ships as an unscoped `fix:`.
- **C-003**: Intentional behaviour changes, and no others to exit codes of inputs that pass today:
  - direct mode: inputs that pass today and have a case entry FR-002 rejects (`[abc]`, `[{}]`, numeric or blank ids) move from exit 0 to 2; a zero-profile `profilesDir` (FR-015) moves from exit 0 to 2; an empty, absent, directory or unreadable `output_path` (FR-014) moves from exit 2 to exit 1;
  - repo mode: a blank string case id and a zero-profile `profilesDir` move from exit 0 to 2; `[abc]`, `[{}]` and numeric ids already exit 2 there (`report publication failed`) and now exit 2 as an operational failure;
  - finding text (FR-008, FR-012) changes on stdout and in reports: report messages move from root-relative to the value as written, and an absolute `profilesDir` shows as `[absolute path]`. Finding fingerprints exclude the message (`src/cli/report/static.ts:124-135`), so identity is unchanged.
- **C-004**: Legal fields: none apply.

### Key Entities

- **SkProfileManifest**: `version`, `profilesDir`, `schemaPath`, `schemaSha`, `doctrineRoot`, `cases` (required in use), `activationConfigPath`, `projectionManifestPath` (optional).
- **SkProfileCase**: `id`, optional `profileId`.

## Binding decisions

- **BD-1 (operator, triage)**: All five items of #241. This lifts #236 BD-1 (optional-field behaviour frozen).
- **BD-2 (operator, triage)**: Based on `origin/dev`, PR targets `dev`, merged only after release PR #203 lands.
- **BD-3 (inherited, #236 BD-3)**: spec-kitty activation lists are restored in `.kittify/config.yaml` locally only and never committed.
- **BD-4 (inherited, #236 BD-4)**: Messages are built from the value as written, never from `resolve()`/`join()` output. Relative values are echoed (sanitised); absolute values show as `[absolute path]`.
- **BD-5 (DM-01MAC16G4G93QDZZCKB9Z75QCZ, operator)**: Optional path fields present as `null` or blank are rejected, not treated as omitted.
- **BD-6 (DM-01MAC1PCTSRBDZBFZ0D68ZD9RX, operator)**: The manifest-read path is shown as typed when relative, `[absolute path]` when absolute.
- **BD-7 (DM-01MAC1SV4CJYM17Z3A1XN7YMMA, operator)**: Malformed case entries are rejected.
- **BD-8 (DM-01MAC1SYMBZCA8923TW8B34SQ2, operator)**: The two report-finding path leaks are in scope.
- **BD-9 (DM-01MAC32WB7C5XNS0SD53P1W1RR, operator)**: The schema-conformance, unreadable-profile and unparseable-profile findings lose their path leaks, and any unexpected skprofile adapter error becomes one pathless line, accepting lost detail. Finding text changes, including in `--report`.
- **BD-10 (DM-01MAC32ZV2XF3E97G8PFN83EWM, operator)**: A projection entry with an empty, directory or unreadable `output_path` yields the existing `projection-output-missing` error finding (exit 1), and checking continues.
- **BD-11 (DM-01MAC333BNPPQMDCZHQJTAZ63J, operator)**: A `profilesDir` with no `*.agent.yaml` directly in it, where the run would otherwise PASS, is rejected with exit 2 and a line naming `profilesDir`; `muster run` then exits 2 without that line.
- **BD-12 (DM-01MAC4ETS4X62KP3NR4AC5H29V, operator, plan)**: Library callers of `adapter.run` that pass no display options also get absolute paths folded to `[absolute path]` in findings.

Details these decisions left open, settled here on the narrowest reading: an absent `output_path` is treated as empty (same code path); an absolute `profilesDir` shows as `[absolute path]/<file name>`, a relative one is joined as written with no normalisation; the FR-013 line names at most an errno code or error class; FR-015 replaces only a PASS (an exit-1 run with zero profiles keeps exit 1).

## Success Criteria *(mandatory)*

- **SC-001**: 100% of the baseline rows with a defect end as specified: exit 2 with a field-named line, or the finding with no private path, or (FR-014) the error finding. No output, stdout or report, contains the test's temporary, working or home directory, including when that path holds a space or an apostrophe.
- **SC-002**: No input that any FR rejects yields a PASS; the false-PASS rows end at exit 2.
- **SC-003**: `examples/skprofile/` still reports PASS, 0 errors, exit 0; the full offline suite passes on Linux.

## Assumptions

- "Unreadable" is tested with an injected filesystem error, as in #236.

## Carried to plan

- The FR-016 messages are plain `Error`s that reach the CLI only through the generic fallback: make them recognisable before FR-013 applies (`tests/skprofile/cli.test.ts:292` pins "unknown schemaSha").
- FR-012: a parser error may carry no line and column (for example a `yaml` alias-count error); show them only when present. Clean control characters in the displayed profile file name as FR-005 does.
- C-003's repo-mode list should cover `cases: [{}]`; verify its exit today.
- Findings are built in the adapter from resolved paths; decide how the as-written values (`activationConfigPath`, `output_path`, `profilesDir`) reach them without an adapter-to-`src/cli` import.
- Decide what parser detail the FR-006 and FR-007 parse messages keep: a YAML or JSON parser message can quote file content, including a path written in the file. FR-012 already fixes line and column only for profiles.
- Exact wording of the FR-014 reasons (empty or absent, not a file, cannot be read).
- Where the FR-015 check sits, so that it fires only where the run would otherwise PASS.
- Keep the library entry point (`adapter.run`) failing loudly for the same bad input.
- Existing tests that flip or pin text: `tests/skprofile/input-diagnostics-cli.test.ts:320-331` (expects `unexpected error:` for `activationConfigPath: 42`); `tests/skprofile/manifest-input.test.ts:183-186` (a manifest with only the three paths passes `checkSkProfileManifestInput`); `tests/skprofile/unavailable-paths.test.ts:209-215` ("non-empty array"); `tests/skprofile/cli.test.ts:122` and `tests/skprofile/projection.test.ts:286,292` (`adapter run failed`, `/could not read/`, `/could not parse/`); repo-mode pin `tests/repo/run.test.ts:395-417`.
- A change to `src/cli/index.ts` shifts line citations checked in `docs/rubric/recorded-gaps.md`.
