# Contract: skprofile manifest hygiene diagnostics

Binding text for every stderr line and finding message this mission adds or changes. Each template has exactly one owner function; callers only supply values. "Owner" paths are relative to `src/adapters/spec-kitty-profile/` unless they start with `src/`.

## 1. Stream and exit contract (FR-010, FR-013)

- Every line in §3 is printed by the top-level handler as `muster: <message>` plus a newline: exactly one stderr line, nothing on stdout, exit 2, identical with and without `--json`.
- `--report` still writes its usual exit-2 "Execution stopped before grading" report; no PASS report is written for any §3 input.
- No §3 line contains an absolute path that muster derived or read from the environment, file content, a code frame, a stack trace, `unexpected error`, or errno text. The exception is the FR-013 token (§3 L16), which may be an errno code or error class name and nothing else.
- Repo mode (`muster run`) runs the same code with the adapter's stderr dropped: the exit code changes as in spec C-003, and the line is not shown.

## 2. Value display rules (BD-4, BD-6, FR-016)

| Name | Used for | Rule | Owner |
|---|---|---|---|
| `isAbsoluteManifestValue(v)` | all below | `^(?:\/(?!\/)\|[A-Za-z]:[\\/]\|\\\\)` (moved unchanged from src/cli/skprofile-diagnostics.ts) | input-errors.ts |
| `cleanControlRuns(v)` | all below | each run of `[\u0000-\u001f\u007f-\u009f]` becomes one space | input-errors.ts |
| `defaultDisplayPath(v)` → *shown* | library default for findings | absolute → `"[absolute path]"`; else `"` + clean(v) + `"` | input-errors.ts |
| `displayManifestPath(v)` → *shown* | every CLI line and every finding in a CLI run | `portableDiagnosticText(defaultDisplayPath(v), () => undefined)`; output identical to #236 | src/cli/skprofile-diagnostics.ts |
| `echoManifestValue(v)` → *echo* | FR-016 kept wordings | absolute → `[absolute path]`; else clean(v); **no quotes added** (the kept template has its own) | input-errors.ts |
| `profileFileLabel(dir, name, display)` → *label* | FR-012 findings | `isAbsoluteManifestValue(dir)` → `"[absolute path]/` + clean(name) + `"`; else `display(dir + "/" + name)`, joined as written | input-errors.ts |
| `positionText(pos?)` → *at* | YAML parse problems | `pos` present → ` (line <line>, column <col>)` from `linePos[0]`; absent → empty | input-errors.ts |

- *shown* for a manifest **field** is computed from the pre-resolution manifest (`checkSkProfileManifestInput` output), never from `resolve()` output.
- *shown* for the **manifest file** (L10, L11) is computed from the CLI argument as typed (BD-6), never from `toAbsolute()` output.
- *shown* for `output_path` is the raw string from the projection manifest file.

## 3. Stderr lines

Prefix `P` = `spec-kitty-profile manifest:`. Type words: *found* = `missing | null | number | boolean | list | mapping | blank string` (existing `SkProfileFoundType`); *cases-found* = `missing | null | number | boolean | string | mapping | empty list`; *entry-found* = `null | number | boolean | string | list`; *reason* = `does not exist | is not a directory | is a directory, not a file | cannot be read` (existing `UNAVAILABLE_TEXT`).

Order (FR-009): L1, L2 (`profilesDir`, `schemaPath`, `doctrineRoot`), L3, L4, L5 (entries in list order; per entry mapping, `id`, `profileId`), L6 (`activationConfigPath`, `projectionManifestPath`). The first failure is the only line. After the shape check, the adapter keeps today's order: L13 → schema L7/L9 → `profilesDir` L7 → L14/L15 → `doctrineRoot` L7 → activation L7/L8 → projection L7/L8 → L12.

| ID | Trigger | Template | Owner | Example |
|---|---|---|---|---|
| L1 | root not a mapping | `P the manifest root must be a mapping (found: <root-type>)` | `invalidRootMessage` (unchanged) | `spec-kitty-profile manifest: the manifest root must be a mapping (found: list)` |
| L2 | required path field | `P field "<f>" must be a non-empty path string (found: <found>)` | `invalidFieldMessage` (unchanged) | `… field "doctrineRoot" must be a non-empty path string (found: null)` |
| L3 | `schemaSha` | `P field "schemaSha" must be a non-blank string (found: <found>)` | `invalidValueMessage` | `spec-kitty-profile manifest: field "schemaSha" must be a non-blank string (found: number)` |
| L4 | `cases` | `P field "cases" must be a non-empty list (found: <cases-found>)` | `invalidValueMessage` | `spec-kitty-profile manifest: field "cases" must be a non-empty list (found: empty list)` |
| L5a | entry not a mapping | `P field "cases[<i>]" must be a mapping (found: <entry-found>)` | `invalidValueMessage` | `spec-kitty-profile manifest: field "cases[0]" must be a mapping (found: string)` |
| L5b | entry `id` | `P field "cases[<i>].id" must be a non-blank string (found: <found>)` | `invalidValueMessage` | `spec-kitty-profile manifest: field "cases[1].id" must be a non-blank string (found: number)` |
| L5c | entry `profileId` (unless `undefined`) | `P field "cases[<i>].profileId" must be a non-blank string (found: <found>)` | `invalidValueMessage` | `spec-kitty-profile manifest: field "cases[0].profileId" must be a non-blank string (found: null)` |
| L6 | optional path field (unless `undefined`; `null` is checked) | `P field "<f>" must be a non-empty path string (found: <found>)` | `invalidFieldMessage` (field union widened) | `spec-kitty-profile manifest: field "activationConfigPath" must be a non-empty path string (found: number)` |
| L7 | path unavailable (now also both optional fields; a NUL in the value is `cannot be read`) | `P field "<f>" path <shown> is unavailable: <reason>` | `unavailableMessage` (unchanged text) | `spec-kitty-profile manifest: field "projectionManifestPath" path "./nope.json" is unavailable: does not exist` |
| L8 | optional file does not parse | `P field "<f>" path <shown> could not be parsed as <YAML\|JSON><at>` (JSON: *at* always empty) | `fileParseMessage` | `spec-kitty-profile manifest: field "activationConfigPath" path "./act.yaml" could not be parsed as YAML (line 2, column 1)` |
| L9 | schema digest (unchanged) | `spec-kitty-profile adapter run failed: schema digest mismatch at <shown>: SHA-256 <d> is not trusted for <sha>` | `digestMismatchMessage` | — |
| L10 | manifest file unavailable | `cannot read spec-kitty-profile manifest: path <shown> is unavailable: <reason>` | `manifestFileMessage` | `cannot read spec-kitty-profile manifest: path "nope.yaml" is unavailable: does not exist` |
| L11 | manifest file does not parse | `cannot read spec-kitty-profile manifest: path <shown> could not be parsed as YAML<at>` | `manifestFileMessage` | `cannot read spec-kitty-profile manifest: path "[absolute path]" could not be parsed as YAML (line 2, column 1)` |
| L12 | zero `*.agent.yaml` and run would PASS | `P field "profilesDir" path <shown> directly contains no *.agent.yaml profile` | `noProfilesMessage` | `spec-kitty-profile manifest: field "profilesDir" path "./empty" directly contains no *.agent.yaml profile` |
| L13 | unknown `schemaSha` (kept, FR-016) | `spec-kitty-profile adapter run failed: unknown schemaSha: <echo>; use a supported upstream commit` | `manifestValueMessage` | `… unknown schemaSha: [absolute path]; use a supported upstream commit` |
| L14 | duplicate `case.id` (kept) | `spec-kitty-profile adapter run failed: P duplicate case.id "<echo>"` | `manifestValueMessage` | `spec-kitty-profile adapter run failed: spec-kitty-profile manifest: duplicate case.id "a"` |
| L15 | unknown `profileId` (kept) | `spec-kitty-profile adapter run failed: P case "<echo>" references unknown profileId "<echo>"` | `manifestValueMessage` | `… case "a" references unknown profileId "ghost"` |
| L16 | any other adapter-run error | `spec-kitty-profile adapter run failed` + optional ` (<token>)` | `runFailedMessage` + `failureToken` | `spec-kitty-profile adapter run failed (EISDIR)` |

L16 token rule (`failureToken`): `error.code` if it is a string matching `^E[A-Z]+$`; else `error.name` if it matches `^[A-Za-z]*Error$` and is not exactly `Error`; else no token. Never the message. No `portableDiagnosticText`.

Library default messages (thrown by the adapter, shown only to library callers or through L16-free paths): the same templates with no *shown* (`path` alone, as #236's `unavailableMessage(field, reason)`), and for L13-L15 today's exact text with raw values (that is, without the `spec-kitty-profile adapter run failed: ` prefix and without echo). L10/L11 defaults: `P the manifest path is unavailable: <reason>` and `P the manifest could not be parsed as YAML<at>`.

## 4. Finding messages

Kind, severity, `ok`, exit code, `path` field and citation are unchanged (FR-008, FR-011, FR-012). The text is identical on stdout, in `--json`, and in `--report` / repo-mode reports (the report fold leaves it unchanged; research.md R2).

| ID | Kind (severity) | Template | Owner | Example (examples/skprofile, `profilesDir: ./profiles`) |
|---|---|---|---|---|
| F1 | `schema-conformance-violation` (error) | `<label>: <ajv message \| "schema validation failed">` | schema.ts closure (format), `profileFileLabel` (label) | `"./profiles/architect.agent.yaml": must NOT have additional properties` |
| F2 | `profile-parse-error` (error), read failure | `<label> is unavailable: <reason>` | adapter index.ts (join), `profileReadProblem` (reason) | `"./profiles/zz.agent.yaml" is unavailable: is a directory, not a file` |
| F3 | `profile-parse-error` (error), parse failure | `<label> could not be parsed as YAML<at>` | adapter index.ts (join), `parseProblem` (text) | `"./profiles/zz.agent.yaml" could not be parsed as YAML (line 2, column 1)` |
| F4 | `activation-config-unrecognized-shape` (warning) | `activation config <shown> exposes neither activated_directives nor activated_tactics` | references.ts | `activation config "[absolute path]" exposes neither activated_directives nor activated_tactics` |
| F5 | `projection-output-missing` (error), absent | `matched projection-manifest entry's output_path <shown> does not exist on disk` | projection.ts | `… output_path "./skprofile/broken/projection/outputs/output-missing-does-not-exist.md" does not exist on disk` |
| F6 | `projection-output-missing` (error), raw value blank, key absent or not a string | `matched projection-manifest entry's output_path is empty, absent or not a string` | projection.ts | (as template) |
| F7 | `projection-output-missing` (error), directory (incl. `"."`) | `matched projection-manifest entry's output_path <shown> is a directory, not a file` | projection.ts | `… output_path "." is a directory, not a file` |
| F8 | `projection-output-missing` (error), unreadable | `matched projection-manifest entry's output_path <shown> cannot be read` | projection.ts | (as template) |

The no-entry `projection-output-missing` message and every other finding text are unchanged. F6-F8 are reported per entry and checking continues (FR-014).

## 5. Classes (raise site → rendering)

| Class (input-errors.ts) | Raised at | CLI line |
|---|---|---|
| `SkProfileManifestInputError` | `checkSkProfileManifestInput` (CLI pre-check and `adapter.run`), `validateManifest` (`cases`) | L1-L6 (message as is) |
| `SkProfilePathUnavailableError` | schema.ts, profile.ts `loadProfileSet`, references.ts doctrine and activation read, projection.ts manifest read | L7 |
| `SkProfileFileParseError` | references.ts activation parse, projection.ts JSON parse | L8 |
| `SkProfileSchemaDigestError` | schema.ts (unchanged) | L9 |
| `SkProfileManifestFileError` | manifest.ts `loadSkProfileManifest` | L10, L11 |
| `SkProfileNoProfilesError` | adapter index.ts end of `run()` | L12 |
| `SkProfileManifestValueError` | schema.ts (unknown sha), manifest.ts `validateManifest` (duplicate, unknown profileId) | L13-L15 |
| anything else | anywhere in `adapter.run` | L16 |
