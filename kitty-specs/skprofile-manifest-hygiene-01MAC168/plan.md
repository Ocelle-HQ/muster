# Implementation Plan: skprofile manifest hygiene

**Branch**: `fix/241-skprofile-manifest-hygiene` (base `origin/dev` 415bda9; PR targets `dev`, merged only after release PR #203, BD-2) | **Date**: 2026-12-21 | **Spec**: [spec.md](./spec.md)
**Input**: Ocelle-HQ/muster#241, follow-up to #236 (PR #242). Prior seam: [skprofile-input-diagnostics-01MA6XKS](../skprofile-input-diagnostics-01MA6XKS/plan.md).

## Summary

`muster skprofile run` still crashes, passes falsely, or prints private paths for a bad `cases`, `schemaSha`, manifest file, optional path field, profile file or projection entry (spec "Reproduction at baseline", re-probed in research.md R1/R9).

The fix extends the #236 seam without a new mechanism:

1. **Shape check** (`checkSkProfileManifestInput`, manifest.ts) grows from four checks to the full FR-009 order: root, the three path fields, `schemaSha`, `cases`, each case entry, then the two optional path fields. `adapter.run` calls it too, so the library fails loudly on the same input.
2. **Typed, path-free errors** (input-errors.ts) for every remaining throw site: manifest file read/parse, optional-file read/parse, the three kept FR-016 wordings, and the zero-profile stop. Every template lives in input-errors.ts.
3. **The CLI renders** (skprofile-diagnostics.ts) each typed error from the value as written (BD-4) or as typed (BD-6). Anything else becomes the one pathless FR-013 line.
4. **Findings get as-written text** through the existing, empty `RunOptions` of the adapter. The CLI passes the pre-resolution values and its display function. The adapter never imports `src/cli` (research.md R2).

No new dependency, no new finding kind, no change to repo-mode input checks.

## Technical Context

**Language/Version**: TypeScript 6.x (`typescript ^6.0.3`), `strict: true`, ESM/NodeNext; Node `>=22.12.0` (CI ubuntu-latest on Node 22; local Windows box runs Node 23.11.0)
**Primary Dependencies**: `yaml` 2.9.1 (parse with `logLevel: "error"`, research.md R3), `ajv/dist/2020` (unchanged), `commander` (unchanged). **No new dependencies**; `package.json` and `pnpm-lock.yaml` are not touched.
**Storage**: N/A (local manifest, schema, profile, doctrine, activation and projection files, read only)
**Testing**: vitest. In-process `runCli` tests (tests/skprofile/cli.test.ts pattern), subprocess tests (tests/skprofile/input-diagnostics-process.test.ts pattern), `tests/skprofile/leak-helper.ts` for path-leak and raw-token checks, `vi.mock("node:fs")` / `vi.mock("node:fs/promises")` injection for unreadable files (sync vs async read; as #236 PD-8). `pnpm typecheck` and `pnpm typecheck:tests`. Commands: `npx -y pnpm@10.27.0 …` under `bash ~/.claude/skills/ocelle-implement/scripts/heavy.sh`.
**Target Platform**: CLI on Linux (CI, primary) and Windows (operator). Templates and folds are textual, so output is byte-identical across both for the same value and reason (NFR-001).
**Project Type**: single package (pnpm workspace root)
**Performance Goals**: no new filesystem call except the activation/projection/profile reads that already happen; shape checks are O(cases). Charter budget (single static check under 5 s) unaffected.
**Constraints**: offline and deterministic; no `src/core` → `src/adapters` import; no adapter → `src/cli` import (NFR-002, boundary-guard.test.ts); `input-errors.ts` imports nothing; unscoped `fix:` (C-002); only the C-003 behaviour changes; index.ts line citations in `docs/rubric/` must still resolve (PD-13).
**Scale/Scope**: 9 src files edited (adapter `input-errors.ts`, `manifest.ts`, `schema.ts`, `references.ts`, `projection.ts`, `profile.ts`, `index.ts`; `src/cli/skprofile-diagnostics.ts`, `src/cli/index.ts`), 0 src files added, about 4 new test files and 8 edited, the `skprofile-fail` rows of the legacy byte corpus (PD-12), CHANGELOG, 2 guide pages, rubric taxonomy §7.2 (one sentence), 2 report fixtures (hash only), 1 rubric citation.

## Charter Check

*Gate before research and again after design. Result: PASS both times, no violations.*

| Charter / house rule | How this plan complies |
|---|---|
| Testing: vitest, fixture suites pass fully | `examples/skprofile` stays PASS/0 findings; `fixtures/skprofile` manifests keep results (only finding text changes, FR-011, WP03). Every C-003 change has a test. |
| Every check cites a normative source | No new conformance check or finding kind. New lines are exit-2 input errors. FR-014 reuses `projection-output-missing` and its §7.2 citation. |
| An errored run never reported as graded | The false PASS rows (`[abc]`, `[{}]`, numeric and blank ids, zero profiles) become exit 2 (SC-002). |
| Quality gates: tsc strict, full vitest green, Sonar ≥ 80 % new-code coverage | New code is small and pure. Each template, type word, reason and token branch gets a unit test (WP01). Full suite verified on Linux. |
| Offline, byte-stable determinism | No network or process use (NFR-003). JSON parse messages are dropped because V8 wording varies by version (research.md R4). The YAML position is the parser's own `linePos`. Fixed check order (FR-009). |
| Directive 2: keep documentation synchronised | WP04: CHANGELOG, both guides, rubric taxonomy §7.2. WP03: `--help` exit line and the `doSkProfileRun` JSDoc. |
| Exception policy | No deviation from the spec. The C-003 repo-list correction (PD-14) is already applied in spec.md. |
| AGENTS.md: no `src/core/` import from `src/adapters/` | No `src/core` file is touched. |
| AGENTS.md: no secrets | Diagnostics echo only manifest values the author wrote, sanitised. |
| AGENTS.md: Conventional Commits, one logical change per commit | PR title `fix: report malformed skprofile manifest fields without local paths (#241)`. |
| NFR-002 (adapter → cli) | Display arrives as a function value in `RunOptions`; no module specifier changes. boundary-guard.test.ts stays green unchanged. |

## Project Structure

### Documentation (this mission)

```
kitty-specs/skprofile-manifest-hygiene-01MAC168/
├── spec.md              # committed
├── plan.md              # this file
├── research.md          # R1..R9 probes with evidence
├── data-model.md        # types, error classes, raise sites, flow
├── quickstart.md        # before/after repro, test commands, Linux-only claims
├── contracts/
│   └── diagnostics.md   # every stderr line and finding message, one owner each
└── tasks.md             # /spec-kitty.tasks (not created here)
```

### Source Code (repository root)

```
src/adapters/spec-kitty-profile/
├── input-errors.ts   # WP01: new classes, vocabularies, ALL new templates, display/echo helpers (moved from cli), token rule; still imports nothing
├── manifest.ts       # WP01: full shape check (FR-001..004, FR-009), typed manifest read/parse errors (FR-007), typed FR-016 errors in validateManifest, logLevel
├── schema.ts         # WP01: typed unknown-schemaSha (FR-016), logLevel on the schema parse
├── references.ts     # WP02: activation read/parse typed (FR-005/006), unrecognized-shape text as written (FR-008), logLevel
├── projection.ts     # WP02: projection read/parse typed (FR-005/006), output_path as written (FR-008), FR-014 reasons
├── profile.ts        # WP03: pathless parseError reason (FR-012), logLevel
└── index.ts          # WP03: RunOptions {written, displayPath}, shape check in run(), profile labels, FR-015 stop, logLevel on re-read
src/cli/
├── skprofile-diagnostics.ts  # WP01: the one `?? ""` expression (see WP01); WP03: render every typed error, FR-013 fallback, displayManifestPath on shared helpers
└── index.ts                  # WP03: doSkProfileRun (~L2863-2895) + JSDoc (~L2846-2862), --help exit line (~L3388), import line and L432 edited in place
docs/rubric/a2a-card-input.md # WP03: re-point `src/cli/index.ts:3549` only if the net line count moves (PD-13)
tests/report/fixtures/legacy-expected.json, tests/report/legacy-matrix.json   # WP03: skprofile-fail rows + revision only (PD-12)
tests/skprofile/
├── manifest-input.test.ts         # WP01: pin flip :183-186; new shape-check matrix; resolved example manifest accepted (PD-2)
├── manifest.test.ts               # WP01: validateManifest typed errors (existing regex pins stay green)
├── unavailable-paths.test.ts      # WP01: pin flip :209-215
├── input-diagnostics-cli.test.ts  # WP01: pin flip :320-331 (the WP01 shape check is what turns it)
├── hygiene-errors.test.ts         # NEW WP01: templates, vocabularies, echo/display helpers, token rule
├── references.test.ts             # WP02: activation typed errors, as-written finding text
├── projection.test.ts             # WP02: pin flips :286, :292; FR-014 cases
├── optional-files.test.ts         # NEW WP02: EACCES injection, vi.mock("node:fs/promises") for activation/projection reads, vi.mock("node:fs") for output reads
├── profile-findings.test.ts       # NEW WP03: FR-012 labels and reasons, FR-015, FR-017 (adapter level), library loud, example run() PASS
├── cli.test.ts                    # WP03: pin flips :122 and the --help case :209
├── hygiene-cli.test.ts            # NEW WP03: SC-001/002 CLI matrix, --json/--report, space+apostrophe cwd, FR-013, FR-016, external directory manifest + --report (PD-6)
└── leak-helper.ts                 # read-only (see PD-4 on RAW_ERROR_TOKENS)
tests/repo/run.test.ts             # WP03: append repo-mode pins (C-003)
CHANGELOG.md, docs/guides/spec-kitty-conformance.md, site/src/content/docs/guides/spec-kitty-conformance.md, docs/rubric/spec-kitty-profile-taxonomy.md (§7.2), fixtures/report/skprofile.json and fixtures/report/merged/stack.json (rubricSha256 only)   # WP04
```

**Structure Decision**: single package. Adapter-owned vocabulary and errors stay in `src/adapters/spec-kitty-profile/`, CLI rendering in `src/cli/skprofile-diagnostics.ts`, tests in `tests/skprofile/` and `tests/repo/`.

## Design decisions (PD)

**PD-1: One seam, three roles.** As #236 PD-2/PD-3: input-errors.ts owns every template and type word; adapter sites throw typed errors whose default `.message` has no path; the CLI supplies the display value. Two pure helpers move from `src/cli/skprofile-diagnostics.ts` into input-errors.ts so the adapter can use them too: `isAbsoluteManifestValue` (the PD-14 prefix regex) and `cleanControlRuns` (the control-run regex). `displayManifestPath` keeps its exact output (unit block in input-diagnostics-cli.test.ts stays green).

**PD-2: Shape check (FR-001..FR-004, FR-009, FR-010).** `checkSkProfileManifestInput(raw)` checks in this order and throws `SkProfileManifestInputError` on the first failure: root; `profilesDir`, `schemaPath`, `doctrineRoot` (unchanged); `schemaSha` non-blank string; `cases` non-empty list; for each entry in order: mapping, `id` non-blank string, `profileId` (unless absent) non-blank string; `activationConfigPath`, `projectionManifestPath` (unless absent; `null` is not absent) non-blank string. **Absent means `value === undefined`**, not "not an own property": `resolveSkProfileManifestPaths` always writes both optional keys (value `undefined` when omitted, manifest.ts:147-154), and `run()` re-checks the resolved manifest (PD-15), so an own-property test would reject every manifest without them. Parsed YAML never yields `undefined`, so `key:` / `null` is still rejected (BD-5). Messages never echo the value. Exact templates: contracts/diagnostics.md L1-L6. `validateManifest` reuses the `cases` sub-check (so `cases: []` gives the new line; manifest.test.ts:123 `/non-empty/` stays green) and keeps the duplicate and unknown-profileId checks at their current position.

**PD-3: FR-016 values become typed (carried item 1).** `SkProfileManifestValueError` (`kind`: `unknown-schema-sha` | `duplicate-case-id` | `unknown-profile-id`; `values`) replaces the three plain `Error`s in schema.ts and manifest.ts. Its default `.message` is today's exact text with raw values, so schema.test.ts:95/111 and manifest.test.ts:128/133 stay green. The CLI renders `spec-kitty-profile adapter run failed: ` + the same template with each value through `echoManifestValue` (control runs to one space; an absolute value to `[absolute path]`; quoting unchanged). Ordinary values stay byte-identical (cli.test.ts:292 green).

**PD-4: FR-013 fallback.** `describeSkProfileRunFailure(error, input)` returns a string for every error (no `?? …` at the call site). Typed errors get their own wording; anything else gets `runFailedMessage(failureToken(error))`: `spec-kitty-profile adapter run failed`, or the same with ` (<token>)`. Token rule: `error.code` if it matches `^E[A-Z]+$`; else `error.name` if it matches `^[A-Za-z]*Error$` and is not exactly `Error`; else no token. Never the message, no `portableDiagnosticText`. Note: `leak-helper.ts` `RAW_ERROR_TOKENS` contains `TypeError` and `EISDIR`, which the fallback may now print by design. Fallback tests therefore assert the exact line and `assertNoPathLeak`, not `assertNoRawErrorText`. Input-error tests keep `assertNoRawErrorText`.

**PD-5: Optional files (FR-005, FR-006; carried item 5).** At the existing read sites (`loadActivationConfig` in references.ts, `loadProjectionManifest` in projection.ts), the whole read is wrapped. A failure throws `SkProfilePathUnavailableError(field, classifyFsError(error, "file"))`. Its `field` widens to the new `SkProfileManifestPathField` (required + optional); `SkProfilePathField` and `SK_PROFILE_PATH_FIELDS` keep meaning the three required fields (data-model.md §1). A parse failure throws `SkProfileFileParseError(field, format, position?)`. Parser detail kept: **YAML: line and column from `linePos[0]` when present, nothing else. JSON: nothing.** Reason: YAML and V8 messages quote file content (probe: a code frame and `"nope /home/u/x" is not valid JSON`), and V8 wording varies across Node versions (research.md R4). The same rule applies to FR-007 and FR-012.

**PD-6: Manifest read and parse (FR-007, BD-6).** `loadSkProfileManifest` throws `SkProfileManifestFileError` (`problem`: unavailable with reason from `classifyFsError(…, "file")`, or parse with optional position). The CLI renders it with `displayManifestPath(manifestPath)`, the argument **as typed**, not `absManifestPath`. Relative is echoed and absolute becomes `"[absolute path]"`, which is BD-6 exactly. The prefix `cannot read spec-kitty-profile manifest:` is kept (cli.test.ts:96 green). With `--report`, a manifest outside the project root that is a directory or unreadable must not add a second line: the report writer re-reads an external input when no digest was observed and rethrows anything but ENOENT (src/cli/report/writer.ts:83-91), and src/cli/index.ts:432 passes `undefined` for skprofile. WP03 edits that line in place to `digest ?? (command === "check" || layer === "skprofile" ? "missing" : undefined)` (no line shift, PD-13 unaffected; other `run` layers unchanged). Test: a directory manifest outside cwd with `--report` gives exactly one stderr line and the stopped report (FR-010).

**PD-7: As-written values reach findings (carried item 4).** `RunOptions` (reserved, empty today, one caller at src/cli/index.ts:2884) becomes:

```ts
export interface RunOptions {
  /** Pre-resolution values as written in the manifest. Default: the run manifest's own values. */
  readonly written?: Pick<SkProfileManifest, "profilesDir" | "activationConfigPath">;
  /** Renders one as-written path value, quotes included. Default: defaultDisplayPath (input-errors.ts). */
  readonly displayPath?: (value: string) => string;
}
```

`doSkProfileRun` passes `{ written: input, displayPath: displayManifestPath }`. The adapter then:

- passes `{ path: manifest.activationConfigPath, shown: displayPath(written.activationConfigPath) }` to `checkReferences` (its third parameter accepts `string | { path; shown }`, so existing callers and tests are unchanged);
- passes `displayPath` to `checkProjectionDrift(profiles, entries, displayPath?)`. The projection loader keeps each raw `output_path` as `written_output_path` (optional field on `ProjectionEntry`, so test factories compile);
- builds each profile label with `profileFileLabel(written.profilesDir, basename(filePath), displayPath)`. An absolute dir gives `"[absolute path]/<clean name>"`; otherwise `displayPath(dir + "/" + name)`, joined as written with no normalisation.

`defaultDisplayPath(v)` = `"[absolute path]"` if `isAbsoluteManifestValue(v)`, else `"` + `cleanControlRuns(v)` + `"`. The CLI's `displayManifestPath(v)` = `portableDiagnosticText(defaultDisplayPath(v), () => undefined)`, the same output as today. Library callers without options get the default, which shows no absolute path either. The report fold (`portableStaticProjection`) leaves every new finding text unchanged (5/5 probe, research.md R2), so stdout and `--report` show the same text.

Rejected: (a) a copy of `portableDiagnosticText` in the adapter (second fold owner); (b) the CLI rewriting finding messages afterwards (string surgery on resolved paths); (c) extra fields on `SkProfileManifest` (changes the resolve contract and its test callers).

**PD-8: Profile findings (FR-012; carried item 2).** `loadAgentProfile` stores a **pathless reason** in `parseError`: `is unavailable: <UNAVAILABLE_TEXT[classifyFsError(e, "file")]>` for a read failure, or `could not be parsed as YAML` plus ` (line L, column C)` only when `linePos[0]` exists (the alias-count `ReferenceError` has none, research.md R4). Adapter index.ts builds the message `<label> <parseError>`. The schema check closure's second parameter becomes the label (`<label>: <ajv message>`; schema.test.ts:80 passes a plain name and stays green). The file name in a label has control runs cleaned. `parseError` remains the sentinel every other check reads (`!== undefined`), so identity, handoff and projection are untouched.

**PD-9: Projection outputs (FR-014, FR-008; carried item 6).** The loader always sets `written_output_path` to the raw value (`""` for an absent or non-string key, which `stringField` already yields). The check uses `const written = entry.written_output_path ?? entry.output_path` (hand-built test entries set only `output_path`). `existsSync` + hash is replaced by: `written.trim() === ""` → F6 (no read). Otherwise the output is read once in a `try` with `readReportInputSync(entry.output_path, "checked-file")` and those bytes are hashed (no second read; the helper records a source on success only, src/core/report/binding.ts:47-53, so tests/report/binding-static-sources.test.ts:241-260 stays green). The shown value is `displayPath(written)`. A read failure is classified with `classifyFsError(e, "file")`: `absent` → today's sentence with the value shown as written (FR-008); `is-a-directory` → the directory sentence; `unreadable` → the cannot-be-read sentence. All of them are `projection-output-missing`, error, path `projectionManifestPath`, and checking continues. `"."` and a directory classify as `is-a-directory` (EISDIR on both OSes, #236 R1). Exact reasons: contracts F5-F8.

**PD-10: Zero-profile stop (FR-015; carried item 7).** At the end of `run()`, after `collectFindings` and `ok`: `if (profiles.length === 0 && ok) throw new SkProfileNoProfilesError()`. Every earlier diagnostic wins because it throws first: schemaSha, schema read and digest, profilesDir listing, unknown `profileId` (validateManifest runs with an empty id list), doctrineRoot, and optional-file errors. An exit-1 run (`ok` false) keeps exit 1. A warning-only run (for example an unrecognized activation config) is a PASS and is stopped.

**PD-11: YAML warnings (FR-017).** Every `parseYaml` call in the adapter passes `{ logLevel: "error" }`: manifest.ts, schema.ts, references.ts, profile.ts and the index.ts re-read. **Never `"silent"`**: in yaml 2.9.1 it also swallows parse errors and returns a partial document (probe, research.md R3).

**PD-12: Deliberate test-pin updates (carried item 9).** Each one is owned by the WP whose landing turns it red:

| Pin | Today | Turns red in | New assertion |
|---|---|---|---|
| tests/skprofile/manifest-input.test.ts:183-186 | three paths only → accepted | WP01 | the full example manifest is accepted, raw **and** after `resolveSkProfileManifestPaths` (PD-2); the three-path manifest throws `field "schemaSha"` (`found: missing`) |
| tests/skprofile/unavailable-paths.test.ts:209-215 | `cases must be a non-empty array` | WP01 | `SkProfileManifestInputError`, `field "cases" … (found: empty list)`; precedence over `doctrineRoot` kept |
| tests/skprofile/input-diagnostics-cli.test.ts:320-331 | `activationConfigPath: 42` → `unexpected error:` | WP01 | exact L6 line `(found: number)`, exit 2, empty stdout |
| tests/skprofile/projection.test.ts:286, :292 | `/could not read/`, `/could not parse/` | WP02 | `SkProfilePathUnavailableError` `{field: "projectionManifestPath", reason: "absent"}`; `SkProfileFileParseError` `{format: "JSON"}`; message has no path |
| tests/skprofile/cli.test.ts:122 | `adapter run failed` for bad projection JSON | WP03 (stays green through WP02 via the old fallback) | exact L8 line with the path as written |
| tests/skprofile/cli.test.ts:209 (`--help`) | exit-code contract text | WP03 (extended, not flipped) | also asserts the PD-16 field names and exit codes |
| tests/report/fixtures/legacy-expected.json:235-243 + tests/report/legacy-matrix.json row `skprofile-fail` (:28) | `{{MUSTER_ORIGINAL_CHECKOUT}}/fixtures/skprofile/broken/<name>.agent.yaml: …` (F1) in human and json stdout | WP03 (label change and CLI wiring land together) | `"./broken/<name>.agent.yaml": …`; re-pin only those two rows' `human`/`json` and set `revision` (matrix) and `productRevision` (expected) to `skprofile-manifest-hygiene-01MAC168`, as in 7295b08. The new text has no path token, so it is written by hand and is platform-independent. No other of the 76 rows may move. |
| tests/repo/run.test.ts:395-417 | doctrineRoot repo pins | none | unchanged; WP03 appends new pins (PD-14) |

Stay green with no edit (verified by reading): cli.test.ts:96 (prefix kept), cli.test.ts:181-188 (kind, profileId, path), cli.test.ts:292 (`unknown schemaSha`), schema.test.ts:80/95/111, manifest.test.ts:123/128/133/292, references.test.ts:285-300 (kind, path, severity), fixtures.test.ts:136-145, tests/report/binding-static-sources.test.ts:210-260 (PD-2, PD-9), tests/report/static-projections.test.ts:253, tests/repo/dispatch.test.ts:58. Every WP runs its gate (Work packages) and fixes any other pin it turns red inside its own files. A pin in another WP's file is a stop-and-report, not an edit.

**PD-13: Line citations (carried item 10).** `node scripts/check-rubric-citations.mjs` (guarded by tests/scripts/check-rubric-citations.test.ts on the real corpus) resolves `src/cli/index.ts` citations, all at or below L3549 (`exitCode = 2;` in docs/rubric/a2a-card-input.md:93; others at L549-2636 in a2a-card-input.md and recorded-gaps.md). Rules for WP03: (1) add no line above the `doSkProfileRun` JSDoc: the CLI's new imports go into the existing `./skprofile-diagnostics.js` import statement on its line, not new lines; (2) if the net line count of the `doSkProfileRun` + JSDoc + `--help` edits is not zero, update `src/cli/index.ts:3549` in a2a-card-input.md:93 to the new line of `exitCode = 2;`; (3) run the checker before handing in.

**PD-14: Repo mode (C-001; carried item 3).** Probed today (research.md R5): `cases: [{}]`, `[abc]` and `[{id: 1}]` exit 2 with `report publication failed: report failed v1 validation`; a blank id, a zero-profile `profilesDir` and an unrecognized activation config exit 0. C-003's repo-mode clause already reads "`[abc]`, `[{}]` and numeric ids already exit 2 there" (applied in spec.md). No repo-mode code changes: repo dispatch runs `doSkProfileRun` in-process with stderr dropped (repo-dispatch.ts:57-67), so the new rejections reach it unchanged. WP03 appends pins: blank id → exit 2; zero profiles → exit 2; `[{}]` → exit 2 and stderr no longer contains `report publication failed`. Existing repo rejection of any `projectionManifestPath` (repo-inputs.ts:194) is untouched.

**PD-15: Library stays loud (carried item 8).** `SpecKittyProfileAdapter.run` first calls `checkSkProfileManifestInput(manifest)`. It is pure and idempotent on an already-resolved manifest, so a library caller gets the same typed error, with a pathless default message, as the CLI. Every typed error keeps the native error as `cause`, never rendered. Because of PD-2's `undefined` rule the check accepts the resolved example manifest; WP03 proves `run()` on it returns PASS (profile-findings.test.ts).

**PD-16: Documentation (FR-018).** WP03: the `--help` exit text names `schemaSha`, `cases` and both optional path fields, and states their exit codes: a bad case entry or a `profilesDir` with no `*.agent.yaml` profile exits 2; a projection `output_path` that is empty, absent, a directory or unreadable is an error finding, exit 1. No "was 0" history in help. WP04: one `### Fixed` bullet under CHANGELOG `## Unreleased` naming the fields and the C-003 exit changes (case entries and zero profiles 0 → 2; bad `output_path` 2 → 1); the skprofile exit sentence in site guide :83 and docs guide :187 names the same fields and exit codes; one sentence in docs/rubric/spec-kitty-profile-taxonomy.md §7.2 (:419-426) says an empty or absent, directory or unreadable `output_path` is reported as `projection-output-missing` the same way (no `file:line` citation points into §7.2, so the citation checker is unaffected; the edit changes the taxonomy's `rubricSha256`, pinned in `fixtures/report/skprofile.json` and `fixtures/report/merged/stack.json`, which WP04 regenerates).

## Complexity Tracking

No charter violations; nothing to justify.

## Work packages

> Four packages in a strict chain, each green on its own. `H` = `bash ~/.claude/skills/ocelle-implement/scripts/heavy.sh npx -y pnpm@10.27.0`. "Green" on Windows means no failure beyond the Windows baseline recorded at 415bda9 before WP01 (about 50 failures across tests/report, tests/repo and tests/scripts, compared by test file and title); legacy-compatibility.test.ts and the new repo pins are judged on Linux only. Ownership is exclusive; the one shared file, src/cli/skprofile-diagnostics.ts, is dependency-ordered (WP01 then WP03).

### WP01 — Vocabulary and manifest shape

- **Requirements**: FR-001, FR-002, FR-003, FR-004, FR-007 (adapter half), FR-009, FR-010 (shape half), FR-016 (typed errors), FR-017 (manifest, schema).
- **Owns**: `src/adapters/spec-kitty-profile/input-errors.ts`, `manifest.ts`, `schema.ts`; in `src/cli/skprofile-diagnostics.ts` only the expression `input[error.field]` (:53), which becomes `input[error.field] ?? ""` because the widened `field` makes it `string | undefined` (TS2345 otherwise); `unavailableMessage` and `invalidFieldMessage` widen with it. Tests: `tests/skprofile/hygiene-errors.test.ts` (new), `manifest-input.test.ts`, `manifest.test.ts`, `unavailable-paths.test.ts`, `input-diagnostics-cli.test.ts`.
- **Notes**: absent = `undefined` (PD-2); the moved helpers are added to input-errors.ts and the CLI copies stay until WP03. No finding text changes, so the legacy corpus does not move.
- **Gate**: `H vitest run tests/skprofile tests/report/binding-static-sources.test.ts tests/report/static-projections.test.ts tests/repo`; `H typecheck`; `H typecheck:tests`.

### WP02 — Optional files

- **Requirements**: FR-005, FR-006, FR-008 (activation and projection text), FR-014, FR-017 (activation).
- **Owns**: `src/adapters/spec-kitty-profile/references.ts`, `projection.ts`; `tests/skprofile/references.test.ts`, `projection.test.ts`, `optional-files.test.ts` (new, covers activation and projection).
- **Depends on**: WP01.
- **Notes**: PD-5, PD-9 (`written ?? output_path`; one read through `readReportInputSync`). `checkReferences` keeps the `string` overload and `written_output_path` stays optional; broken-manifest.yaml has no optional field, so legacy rows do not move; cli.test.ts:122 stays green through the old fallback.
- **Gate**: as WP01.

> Note for the WP01 and WP02 reviewers: until WP03 lands, the manifest-read line repeats its prefix; that is expected. WP01 also adds the FR-012, FR-013 and FR-015 templates, used only from WP02/WP03. Under WSL there is no `~/.claude` heavy wrapper: run the Linux gate directly, one heavy job at a time.

### WP03 — Profile findings, run orchestration, CLI rendering

- **Requirements**: FR-005..FR-007 and FR-016 (rendering), FR-008 (wiring), FR-010, FR-011, FR-012, FR-013, FR-015, FR-017 (profiles), FR-018 (`--help`), NFR-001, NFR-002, SC-001, SC-002, SC-003, C-003.
- **Owns**: `src/adapters/spec-kitty-profile/profile.ts`, `index.ts` (adapter); `src/cli/skprofile-diagnostics.ts` (rest; deletes the moved helper copies); `src/cli/index.ts` (`doSkProfileRun`, its JSDoc, the `--help` exit text, the skprofile-diagnostics import line, L432 in place, PD-6); `docs/rubric/a2a-card-input.md` (one citation, PD-13); `tests/report/fixtures/legacy-expected.json` and `tests/report/legacy-matrix.json` (`skprofile-fail` rows and revision only, PD-12). Tests: `tests/skprofile/profile-findings.test.ts` (new), `cli.test.ts`, `hygiene-cli.test.ts` (new), `tests/repo/run.test.ts` (append only).
- **Depends on**: WP01, WP02.
- **Notes**: the adapter label change and the CLI wiring land together, so the legacy corpus is re-pinned once. FR-011 proof: fixtures.test.ts, the example `run()` PASS test, tests/repo/dispatch.test.ts:58, and a built-CLI run of `examples/skprofile` (PASS, 0 findings, exit 0). FR-015 last in `run()` (PD-10).
- **Gate**: `H vitest run tests/skprofile tests/report tests/repo`; `H typecheck`; `H typecheck:tests`; `node scripts/check-rubric-citations.mjs`; `H build` and the quickstart §1 rows; on Linux (WSL or CI, under heavy.sh): `vitest run tests/report/legacy-compatibility.test.ts tests/repo`, with no other legacy row changed.

### WP04 — Documentation

- **Requirements**: FR-018 (CHANGELOG, guides), charter directive 2.
- **Owns**: `CHANGELOG.md`, `docs/guides/spec-kitty-conformance.md`, `site/src/content/docs/guides/spec-kitty-conformance.md`, `docs/rubric/spec-kitty-profile-taxonomy.md` (§7.2, one sentence), `fixtures/report/skprofile.json` (regenerated by `H fixtures:report`) and `fixtures/report/merged/stack.json` (hash replaced by hand; no generator). Wording per PD-16.
- **Depends on**: WP03 (final help and line wording).
- **Gate**: `node scripts/check-rubric-citations.mjs`; `cd site && npx -y pnpm@10.27.0 install && bash ~/.claude/skills/ocelle-implement/scripts/heavy.sh npx -y pnpm@10.27.0 build`. No other guide sentence cites skprofile exit codes (grep at plan time: guide :187, site :83 only). `H vitest run tests/report/release-contract.test.ts tests/report/junit-cli.test.ts tests/report/merge-release.test.ts`, no failure beyond the baseline (merge-release judged on Linux); the `tsx` stack check in WP04 T022 prints `true`.

```
WP01 ──► WP02 ──► WP03 ──► WP04
```

## Verification

- Per WP: its gate above.
- Acceptance, **Linux only** (WSL or CI): the full `H test` (SC-003; Windows has about 67 baseline failures); the POSIX chmod variant of unreadable files; UNC CLI values (skipped on win32 as in #236 PD-9).
