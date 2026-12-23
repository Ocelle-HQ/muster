---
work_package_id: WP01
title: Vocabulary and manifest shape
dependencies: []
requirement_refs:
- FR-001
- FR-002
- FR-003
- FR-004
- FR-007
- FR-009
- FR-010
- FR-016
- FR-017
- NFR-003
planning_base_branch: fix/241-skprofile-manifest-hygiene
merge_target_branch: fix/241-skprofile-manifest-hygiene
branch_strategy: Planning artifacts for this mission were generated on fix/241-skprofile-manifest-hygiene. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into fix/241-skprofile-manifest-hygiene unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
- T004
- T005
- T006
history: []
agent_profile: implementer-ivan
authoritative_surface: src/adapters/spec-kitty-profile/
create_intent:
- tests/skprofile/hygiene-errors.test.ts
execution_mode: code_change
model: sonnet
owned_files:
- src/adapters/spec-kitty-profile/input-errors.ts
- src/adapters/spec-kitty-profile/manifest.ts
- src/adapters/spec-kitty-profile/schema.ts
- tests/skprofile/hygiene-errors.test.ts
- tests/skprofile/manifest-input.test.ts
- tests/skprofile/manifest.test.ts
- tests/skprofile/unavailable-paths.test.ts
- tests/skprofile/input-diagnostics-cli.test.ts
role: implementer
tags: []
tracker_refs: []
---

## Do This First: Load Agent Profile

Load your profile before anything else: `/spk-doctrine-profile-load implementer-ivan` (legacy alias `/ad-hoc-profile-load implementer-ivan`). Then continue.

# WP01 — Vocabulary and manifest shape

## Objective

Give every malformed `schemaSha`, `cases`, case entry and optional path field a typed, field-named, path-free `SkProfileManifestInputError` before any path is resolved (FR-001..FR-004, FR-009), make the manifest-file read/parse and the three kept FR-016 messages typed errors, and add every template the later WPs need. No finding text changes in this WP.

## Read first (do not copy)

- `kitty-specs/skprofile-manifest-hygiene-01MAC168/contracts/diagnostics.md` §2 (helpers), §3 (L1-L16 templates and type words), §5 (classes). **Normative for every string.**
- `…/data-model.md` §1-§3 and §5 (manifest.ts, schema.ts rows).
- `…/plan.md` PD-1, PD-2, PD-3, PD-4, PD-6 (adapter half), PD-11, PD-12 (WP01 rows), PD-15, and "WP01".
- `…/spec.md` FR-001..FR-004, FR-007, FR-009, FR-010, FR-016, FR-017, BD-4, BD-5, BD-12.
- Code: `src/adapters/spec-kitty-profile/input-errors.ts` (the #236 seam), `manifest.ts` (`checkSkProfileManifestInput`, `resolveSkProfileManifestPaths` :147-154, `validateManifest`, `loadSkProfileManifest` :73/:79), `schema.ts` (unknown-sha throw, parse :92), `src/cli/skprofile-diagnostics.ts` (`isAbsoluteManifestValue`, control-run regex, :53).

## Hard rules

1. Touch only `owned_files`, plus the one allowance below. No `src/core/`, no import from `src/cli/` in the adapter; `input-errors.ts` keeps an **empty import list**.
2. "Absent" means `value === undefined` (PD-2). An own-property test would reject every resolved manifest. `null` is checked and rejected (BD-5).
3. Input-error messages never echo the offending value. Default `.message` of every class carries no path.
4. `logLevel: "error"` on parses, **never `"silent"`** (research R3).
5. Allowance A1: in `src/cli/skprofile-diagnostics.ts` change exactly `input[error.field]` to `input[error.field] ?? ""` and nothing else. The CLI's helper copies stay until WP03.
6. Never commit, merge, checkout, stash, reset or push; no GitHub writes. A red test in a file you do not own: stop and report. Delete any scratch copy when its run ends (check for junctions/symlinks first). No personal path in the WP log.
7. Builds and tests only via `H` = `bash ~/.claude/skills/ocelle-implement/scripts/heavy.sh npx -y pnpm@10.27.0`, one heavy job at a time.
8. Absolute-path plants in tests use `/srv/x`, `C:\x` or `\\srv\share\x`, never `/home/<name>/` or a `Users` path (`keycheck.sh` refuses them). A test that relies on `assertNoPathLeak` plants a path under its own temp directory; a literal plant is asserted by exact text.

## Subtasks

### T001 — Windows baseline (before any edit)

On the unmodified lane (source = `origin/dev` 415bda9): `H vitest run tests/skprofile tests/report tests/repo tests/scripts`, `H typecheck`, `H typecheck:tests`. Record pass counts and every failing test file and title (or `none`) in the WP log. Expected: all `tests/skprofile` pass; about 50 failures across `tests/report`, `tests/repo` and `tests/scripts` (symlink EPERM and path cases, e.g. merge-cli, diff-cli, merge-release, writer, repo/run, legacy-compatibility). This list is the Windows baseline for all four WPs. Later WPs compare by test file and test title, never by file alone or by count.

### T002 — Vocabulary in `input-errors.ts` (red first)

Write `tests/skprofile/hygiene-errors.test.ts` first, against stubs (classes exist, templates return `""`, helpers return input), and record per-describe red counts. Then implement per data-model §1-§3: the new field/type unions; `SkProfilePathUnavailableError.field` widened to `SkProfileManifestPathField` (keep `SkProfilePathField` and `SK_PROFILE_PATH_FIELDS` = the three required fields); new classes `SkProfileFileParseError`, `SkProfileManifestFileError`, `SkProfileManifestValueError`, `SkProfileNoProfilesError` (all keep `cause`); helpers `isAbsoluteManifestValue`, `cleanControlRuns` (moved verbatim), `defaultDisplayPath`, `echoManifestValue`, `profileFileLabel`, `yamlErrorPosition` (duck-typed `linePos[0]`), `positionText`; templates `invalidValueMessage`, `fileParseMessage`, `manifestFileMessage`, `noProfilesMessage`, `manifestValueMessage`, `profileReadProblem`, `parseProblem`, `runFailedMessage`, `failureToken`. Test every template against its contract line (with and without *shown*), the library default messages (contract §3 last paragraph; L13-L15 defaults byte-identical to today's text), every type word, the token rule (`EISDIR` yes, `ERR_INVALID_ARG_VALUE` no, `TypeError` yes, `Error` no, no message ever), and display inputs `C:\x`, `\\srv\share\x`, `/srv/x`, `//x`, `a\nb`, `./x`.

### T003 — Full shape check (red first)

Add red cases to `manifest-input.test.ts`: every L3/L4/L5a-c/L6 type word, FR-009 order plants (bad `schemaSha` + bad `cases` names `schemaSha`; bad `cases[0]` + bad `activationConfigPath` names `cases[0]`; bad `cases[0]` + bad `cases[1]` names `cases[0]`; bad `id` + bad `profileId` in one entry names `id`; bad `activationConfigPath` + bad `projectionManifestPath` names `activationConfigPath`; a required-path failure still wins), no-echo plants, extra keys accepted, the example manifest accepted raw **and** after `resolveSkProfileManifestPaths` (PD-2). Then extend `checkSkProfileManifestInput` in the contract order. `validateManifest` reuses the `cases` sub-check; duplicate id and unknown `profileId` stay where they are but throw `SkProfileManifestValueError` (PD-3). Update the JSDoc's "does not check" list (only `version` and unknown keys remain).

### T004 — Typed manifest file, schema sha and YAML warnings

`loadSkProfileManifest`: read failure → `SkProfileManifestFileError` unavailable with `classifyFsError(e, "file")`; parse failure → parse with `yamlErrorPosition(e)`. `schema.ts`: unknown sha → `SkProfileManifestValueError("unknown-schema-sha")`; rename the check closure's second parameter to `label` (no behaviour change). `{ logLevel: "error" }` on the `parseYaml` calls in `manifest.ts` and `schema.ts`. Red first in `manifest.test.ts` (class, fields, pathless message; a `!foo` tag emits no warning, observed via `process.on("warning")` or a `process.emitWarning` spy). Existing pins `manifest.test.ts:123/128/133` and `schema.test.ts:95/111` must stay green untouched.

### T005 — Deliberate pin flips and the allowance

Per plan PD-12 WP01 rows: `manifest-input.test.ts:183-186`, `unavailable-paths.test.ts:209-215`, `input-diagnostics-cli.test.ts:320-331` (exact L6 line `(found: number)`, exit 2, empty stdout, `assertNoRawErrorText`). Show each one red for the right reason before you change its assertion. Apply allowance A1 (`?? ""`).

### T006 — Gate

`H vitest run tests/skprofile tests/report/binding-static-sources.test.ts tests/report/static-projections.test.ts tests/repo`; `H typecheck`; `H typecheck:tests`. Compare with the T001 baseline; no new failure. Expected and acceptable until WP03: the manifest-read CLI line repeats its prefix (`cannot read spec-kitty-profile manifest: spec-kitty-profile manifest: …`).

## Definition of Done

- [ ] T001 baseline recorded; every contract L1-L16 template and §2 helper asserted verbatim in a test.
- [ ] Red-first evidence (right reason, per-describe counts) in the WP log for T002-T005.
- [ ] `input-errors.ts` imports nothing; no adapter import from `src/cli`; no `package.json`/lockfile change.
- [ ] Gate green against the baseline; only owned files plus the A1 hunk changed.

## Reviewer guidance

Re-run the gate. Check absent = `undefined`; order equals FR-009; no message echoes a wrong-type value; L13-L15 defaults byte-identical to today; `logLevel` is `"error"`; the A1 hunk is exactly one expression.

## Activity Log

### WP01 implementation (implementer-ivan)

**Files changed** (lane worktree, uncommitted):
- Owned: `src/adapters/spec-kitty-profile/{input-errors,manifest,schema}.ts`; `tests/skprofile/{hygiene-errors (new),manifest-input,manifest,unavailable-paths,input-diagnostics-cli}.test.ts`.
- Out of map, allowance A1: `src/cli/skprofile-diagnostics.ts`, one hunk, `input[error.field]` -> `input[error.field] ?? ""`.
- Created in the lane, untracked build state: `node_modules` (`install --frozen-lockfile`), `dist` (`build`). `package.json` and the lockfile are unchanged.

**T001 Windows baseline** (unmodified lane, code identical to 415bda9, after `build`): `vitest run tests/skprofile tests/report tests/repo tests/scripts` = 53 failed, 913 passed, 2 skipped (968); files 21 failed, 46 passed (67). No `tests/skprofile` failure. `typecheck` pass, `typecheck:tests` pass. Failing tests:

```
tests/repo/config.test.ts :: resolves direct refs from the config root and identifies missing or symlinked inputs
tests/repo/init.test.ts :: discovers single direct checks and refuses ambiguous direct sources
tests/repo/init.test.ts :: rejects ambiguous existing choices, foreign target files and a linked config without overwriting
tests/repo/input-custody.test.ts :: stages the exact transitively selected Tools bytes and rejects traversals through a replaced ancestor
tests/repo/run.test.ts :: names the given absolute config path verbatim on the run-action stderr line
tests/repo/run.test.ts :: refuses report output aliases and paths inside a checked directory before dispatch
tests/repo/run.test.ts :: rejects output under an enumerated manifest directory, including an invalid input directory
tests/report/attest-cli.test.ts :: preserves input aliases, other files, and unrelated targets across a publish race
tests/report/diff-cli.test.ts :: keeps report-controlled identifiers, locations, version strings and filenames private in both formats
tests/report/diff-cli.test.ts :: prints the same descriptive paired observations and MDE limitation in JSON and human output
tests/report/diff-cli.test.ts :: prints the same sorted finding result for files, directories and mixed sources
tests/report/diff-cli.test.ts :: rejects empty or malformed inputs on either side
tests/report/diff-cli.test.ts :: retains duplicate source ambiguity and stable bytes when directory entries are renamed
tests/report/diff-cli.test.ts :: treats descriptive behavioral reports as inconclusive and rejects invalid input without partial output
tests/report/finding-policy-consumer.test.ts :: validates the generated baseline and waiver example through the native report merge
tests/report/junit-cli.test.ts :: matches regenerated XML bytes and excludes recipes and invalid report controls
tests/report/legacy-compatibility.test.ts :: preserves original process bytes and exit status with and without a report
tests/report/merge-cli.test.ts :: emits a valid fatal report but no output on input, format or directory errors
tests/report/merge-cli.test.ts :: excludes a prior output discovered under a different native spelling
tests/report/merge-cli.test.ts :: keeps a concurrently created output and rejects a forged prior merge marker
tests/report/merge-cli.test.ts :: leaves no XML or temporary after a pre-publication JUnit destination fault
tests/report/merge-cli.test.ts :: preserves a destination changed after temporary creation and cleans only owned files
tests/report/merge-cli.test.ts :: preserves a published failing report's exit after .lock cleanup fails
tests/report/merge-cli.test.ts :: preserves a published failing report's exit after .tmp cleanup fails
tests/report/merge-cli.test.ts :: preserves inputs, unrelated output, aliases and external files
tests/report/merge-cli.test.ts :: preserves native JUnit exit 0 and exact XML after a cleanup fault
tests/report/merge-cli.test.ts :: preserves native JUnit exit 1 and exact XML after a cleanup fault
tests/report/merge-cli.test.ts :: preserves native JUnit exit 2 and exact XML after a cleanup fault
tests/report/merge-cli.test.ts :: projects the merged report through stdout, named XML and the deterministic --report side file
tests/report/merge-cli.test.ts :: rejects incompatible JUnit path options before reading merge inputs
tests/report/merge-cli.test.ts :: rejects invalid UTF-8 within otherwise valid JSON without printing report data
tests/report/merge-cli.test.ts :: retains the previous report and unrelated temp after a publication fault
tests/report/merge-cli.test.ts :: uses deterministic candidate order, warns on unrelated entries and prints only canonical bytes
tests/report/merge-cli.test.ts :: writes only a side file and safely replaces its own previous output without recounting it
tests/report/merge-release.test.ts :: preserves a measured k-of-n case alongside a genuine errored case in a mixed stack
tests/report/merge-release.test.ts :: regenerates the published stack from all fourteen sources in either creation order
tests/report/merge-release.test.ts :: rejects the packaged bad-counts.json control at the intended validation boundary
tests/report/merge-release.test.ts :: rejects the packaged dangling-rule.json control at the intended validation boundary
tests/report/release-contract.test.ts :: ships portable schemas and examples and only the report fixture collection
tests/report/rule-pack-cli.test.ts :: runs a Markdown pack offline and binds exact declaring and checked bytes
tests/report/sarif-cli.test.ts :: merges mixed input to stdout or create-only .sarif files, preserving native exit and exclusions
tests/report/static-projections.test.ts :: portable static CLI reports removes absolute reference diagnostics and remains stable across external roots
tests/report/writer.test.ts :: keeps a symlink JUnit destination and its siblings during preflight
tests/report/writer.test.ts :: report persistence preserves source bytes when json target is a symbolic link
tests/report/writer.test.ts :: report persistence preserves source bytes when md target is a symbolic link
tests/scripts/check-rubric-citations.test.ts :: check-rubric-citations CLI exits 0 against the real docs/rubric/ corpus (FR-002 merge-blocking gate)
tests/scripts/image-release.test.ts :: binds the signed-release identity and transferred archive to its exact OCI manifest bytes
tests/scripts/release-guard.test.ts :: requires independently bound controlled observations and a successful upload at either publication boundary
tests/scripts/release-smoke.test.ts :: measures four tagged Cucumber completions and continues after the second assertion fails
tests/scripts/release-smoke.test.ts :: never marks an undefined step passed and refuses missing, repeated or mislabeled identities
tests/scripts/release-tarball-plugin.test.ts :: admits a real package file and refuses substituted digest, identity, and a symlink
tests/scripts/release-tarball-plugin.test.ts :: checks release identity before tag and sends only the admitted file to the npm runner
tests/scripts/release-tarball-plugin.test.ts :: keeps the existing release lifecycle and lets pinned npm obtain OIDC authentication
```

**Red-first evidence**
- T002 (`hygiene-errors.test.ts` against stubs): 66 of 139 red, all wrong value (no import errors). Per describe: isAbsoluteManifestValue 4/12; cleanControlRuns 1/1; display of path values 8/8; YAML position 3/3; L3-L5 value templates 26/26; L8 2/2; L10-L11 5/5; L12 1/1; L13-L15 2/2; F2/F3 5/5; L16 5/13; error classes 4/7. Green under stubs: L1, L2/L6, L7, L9 (existing templates, widened in type only).
- T003: 68 of 163 red, all "expected undefined to be an instance of SkProfileManifestInputError" (nothing thrown): schemaSha 9/9; cases 8/8; case entries 23/23; optional fields 16/16; FR-009 order 6/7 (the required-path case already held); no-echo 6/6.
- T004 (`manifest.test.ts` against the 415bda9 `manifest.ts` and `schema.ts`, restored afterwards): 8 red: manifest read/parse errors 3/3 (plain Error); typed value errors 4/4 (plain Error); YAML warning 1/1 (`emitWarning` called once).
- T005 (old assertions after T003): exactly three red. manifest-input "does not check fields outside the three paths": threw `schemaSha ... (found: missing)`; unavailable-paths precedence: new `cases ... (found: empty list)` line; input-diagnostics-cli `activationConfigPath: 42`: stderr no longer `unexpected error`.

**Gates (T006)**
- `vitest run tests/skprofile tests/report/binding-static-sources.test.ts tests/report/static-projections.test.ts tests/repo`: 45 failed, 1057 passed, 2 skipped (1104); files 16 failed, 43 passed. No failure outside the baseline (compared by file and title).
- Full baseline set again after `build`: 53 failed, 1132 passed, 2 skipped (1187); files 21 failed, 47 passed. No new failure.
- `typecheck` pass; `typecheck:tests` pass; `keycheck.sh` ok.

**Interpretations**
- `manifestValueMessage(kind, values, echo?)`: without `echo` it gives today's raw text (class default); with `echo` it adds the `spec-kitty-profile adapter run failed: ` prefix, so WP03 calls `manifestValueMessage(e.kind, e.values, echoManifestValue)`.
- `manifestFileMessage(problem, shown?)` and `fileParseMessage(field, format, position?, shown?)` take `shown` last; `fileParseMessage` drops the position for JSON.
- `invalidValueMessage(field, found)` picks the phrase from the field name.
- `failureToken` follows the rule as written: a `TypeError` carrying `ERR_INVALID_ARG_VALUE` yields `TypeError`, never the `ERR_` code.
- The role profile was taken from the dispatch prompt; no spec-kitty command was run.
