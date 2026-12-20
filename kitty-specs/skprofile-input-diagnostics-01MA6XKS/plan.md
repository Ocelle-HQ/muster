# Implementation Plan: skprofile input diagnostics

**Branch**: `fix/236-skprofile-input-diagnostics` (base `origin/dev` 2208901, PR targets `dev`, BD-2) | **Date**: 2026-12-19 | **Spec**: [spec.md](./spec.md) (R6 PASS, [reviews/spec.squad.md](./reviews/spec.squad.md))
**Input**: Ocelle-HQ/muster#236 (M54, programme #204 wave 2), QA3-004.

## Summary

Today `muster skprofile run` casts the parsed manifest to `SkProfileManifest` and resolves it unvalidated. Bad path values crash inside `node:path` (`unexpected error: … "path" argument …`), blank values give a misleading FAIL or a false PASS, and every unavailable-path message leaks the resolved private absolute path (research.md R1, re-probed).

The fix has three parts:

1. A pure **adapter pre-check** (`checkSkProfileManifestInput`, manifest.ts) runs between manifest load and `resolveSkProfileManifestPaths`. It rejects a non-mapping root, then bad `profilesDir`/`schemaPath`/`doctrineRoot` values, in that order, with one field-named line.
2. The adapter's existing availability sites (schema read, profiles `readdir`, `doctrineRoot` stat and walk) raise **typed, path-free errors** (`field` + `reason`) at their current positions.
3. The **CLI renders** those errors from the validated *pre-resolution* value. An absolute value becomes the literal `"[absolute path]"` by a prefix check first (PD-14); every other value goes through the existing `portableDiagnosticText` fold (BD-4). Everything is sent through the existing `ExecutionError` path: stdout empty, one `muster: …` stderr line, exit 2.

No adapter imports `src/cli`, and there is no import cycle (research.md R2). Repo-mode input checks (`src/cli/repo-inputs.ts`) are untouched. Repo mode does dispatch valid captured manifests through `doSkProfileRun`, so its native-stage text (unavailable, digest) changes the same way (PD-7).

## Technical Context

**Language/Version**: TypeScript 5.x, `strict: true`, `target: ES2022`, `module: NodeNext` (tsconfig.json); Node 22 LTS (CI ubuntu-latest; local Windows dev box runs Node 23.11)
**Primary Dependencies**: `yaml` (manifest parse, unchanged), `commander` (CLI, unchanged), `node:fs`/`node:path`. **No new dependencies**. Supply-chain note: `package.json` and `pnpm-lock.yaml` are not changed.
**Storage**: N/A (reads local manifest, schema, profile and doctrine files only)
**Testing**: vitest (`pnpm test`, `pnpm vitest run tests/skprofile`); in-process `runCli` tests (tests/skprofile/cli.test.ts pattern); subprocess tests with the tests/repo/quickstart.test.ts:14-15 invocation (`spawnSync(process.execPath, ["--import", import.meta.resolve("tsx"), <absolute src/cli/index.ts>, …], { cwd: <fresh temp dir outside the repo>, env: { PATH }, timeout: 15_000 })`, and an `it` timeout of 30 s as at quickstart.test.ts:83); `vi.mock("node:fs")` with `vi.hoisted` state in dedicated files for injected errors (PD-8); `pnpm typecheck` + `pnpm typecheck:tests`. Full suite is verified on Linux/WSL (Windows has about 67 baseline path failures).
**Target Platform**: CLI on Linux (CI, primary) and Windows (operator). NFR-001: the fold and the templates are platform-independent, so a given value and reason render byte-identically on both. The reason word is what the OS reports, and the planned fixtures use values that classify the same on both.
**Project Type**: single package (pnpm workspace root)
**Performance Goals**: the pre-check is O(1) over four keys, with no extra filesystem calls (classification reuses the errno of the read that already happens). Charter budget: single static check under 5 s, which this does not affect.
**Constraints**: offline, deterministic, no `src/core` → `src/adapters` import (AGENTS.md), no adapter → `src/cli` import (R5-n2), no secrets, `fix:` PR title (C-003), unchanged output for valid input (C-002)
**Scale/Scope**: 5 src files edited (`manifest.ts`, `schema.ts`, `profile.ts`, `references.ts` under `src/adapters/spec-kitty-profile/`; `src/cli/index.ts`: `doSkProfileRun` with its JSDoc, plus the `--help` exit-code line), 2 src files added (`src/adapters/spec-kitty-profile/input-errors.ts`, `src/cli/skprofile-diagnostics.ts`), 5 test files added and 3 extended, 2 deliberate test-pin updates in 3 assertions (PD-11), CHANGELOG + 2 guide pages

## Charter Check

*Gate before research and again after design. Result: PASS both times, no violations.*

| Charter / house rule | How this plan complies |
|---|---|
| Testing standards: vitest, fixture suites pass fully | `examples/skprofile` and `fixtures/skprofile` keep exact results (IC-04 preservation tests; FR-009, SC-004). |
| Every check cites a normative source | No new conformance check or finding kind. These are input-error diagnostics on the existing exit-2 contract (index.ts:11-14; site `reference/cli.md` "Exit codes"). |
| An errored run never reported as graded | Every bad input becomes exit 2 with no report. Blank `doctrineRoot` (was exit 1 FAIL) and blank `profilesDir` (was exit 0 false PASS) are fixed (C-005). |
| Quality gates: tsc strict, full vitest green, Sonar ≥ 80 % new-code coverage | New modules are small and pure. Every branch (each type word, each reason, each errno mapping) has a unit test (IC-01/02/03). |
| Offline, byte-stable determinism | No network or process access (NFR-003); the UNC CLI case is skipped on win32 so no test triggers an SMB lookup (PD-9). The prefix check and the fold are textual and platform-independent (research.md R3, PD-14). Field order is fixed (FR-013). |
| Directive 2: keep documentation synchronised | IC-04: CHANGELOG `### Fixed` entry, guide sentence in site (:83) + docs (:187) `spec-kitty-conformance.md`, `--help` exit-code line. IC-03: the stale `doSkProfileRun` JSDoc. |
| Exception policy | No deviation from the spec. The deliberate test-pin updates (PD-11) are recorded here. PD-14 (operator) reads FR-005's "no new redaction mechanism" as "no new folding rule": a prefix check only decides absoluteness and emits the helper's own token. |
| AGENTS.md: no `src/core/` import from `src/adapters/` | No `src/core` file is touched. |
| AGENTS.md: no secrets | Diagnostics echo only manifest path values (absolute ones folded); no env value is read or printed. |
| AGENTS.md: Conventional Commits, one logical change per commit | PR title `fix: report invalid and unavailable skprofile manifest paths (#236)`. Site and docs edits ride in the same squash (title governs release). |
| NFR-002 extended (R5-n2) | New guard test: no module specifier (`from "…"`, `export … from "…"`, `import("…")`, `import "…"`) under `src/adapters/spec-kitty-profile/` references `/cli/` (IC-03). Comments are not scanned. |

## Project Structure

### Documentation (this mission)

```
kitty-specs/skprofile-input-diagnostics-01MA6XKS/
├── spec.md              # committed, R6 PASS
├── plan.md              # this file
├── research.md          # R1 probe matrix, R2 import direction, R3 fold, R4 placement, R5 injection, R6 supply chain
├── data-model.md        # validated manifest, diagnostic classes, raise sites, flow diagram
├── quickstart.md        # before/after repro, targeted and full test runs
├── contracts/
│   └── diagnostics.md   # class → template → example; stream/exit contract; ordering
└── tasks.md             # /spec-kitty.tasks (not created here)
```

### Source Code (repository root)

```
src/adapters/spec-kitty-profile/
├── input-errors.ts      # NEW (IC-01): error classes, type vocabularies, ALL message templates, classifyFsError; imports nothing
├── manifest.ts          # IC-01: + checkSkProfileManifestInput(raw: unknown); resolve/validate unchanged
├── schema.ts            # IC-02: prepareProfileSchema read/digest → typed errors
├── profile.ts           # IC-02: loadProfileSet readdir → typed error (loadAgentProfile unchanged)
└── references.ts        # IC-02: assertDoctrineRootExists + walkRecursive → typed errors
src/cli/
├── skprofile-diagnostics.ts  # NEW (IC-03): displayManifestPath (PD-14 prefix check), describeSkProfileRunFailure
├── index.ts             # IC-03: doSkProfileRun (~L2842-2866) + its JSDoc (L2830-2841); IC-04: --help exit-code line 2 (L3360-3361 at the base) only
└── report/static.ts     # read-only (portableDiagnosticText reused unchanged; its adapter import stays type-only)
tests/skprofile/
├── manifest-input.test.ts        # NEW (IC-01): pre-check, templates, vocabularies, classifyFsError table, field order
├── unavailable-paths.test.ts     # NEW (IC-02): real-fs absent/wrong-kind + default-message no-path checks
├── unreadable-adapter.test.ts    # NEW (IC-02): own vi.mock("node:fs") EACCES injection, adapter level
├── unreadable-cli.test.ts        # NEW (IC-03): own vi.mock("node:fs") EACCES injection, in-process CLI level
├── input-diagnostics-cli.test.ts # NEW (IC-03, WP04): SC-001/002/003/005 in-process matrix + displayManifestPath unit block
├── input-diagnostics-process.test.ts # NEW (IC-03, WP05; tasks split): SC-003 subprocess proof
├── boundary-guard.test.ts        # NEW (IC-03, WP05; tasks split): adapter → src/cli import guard, input-errors no-import, static.ts type-only edge
├── leak-helper.ts                # NEW (IC-03, WP04; tasks split): PD-9 needle helper (not a test file)
├── references.test.ts            # IC-02: deliberate pin update at :157 (PD-11)
└── cli.test.ts                   # IC-02: deliberate pin update at :290-291 only (PD-11); everything else read-only and green (SC-004 :124-144)
tests/repo/run.test.ts            # IC-04: SC-006 repo-mode pins (append)
CHANGELOG.md                      # IC-04: ## Unreleased → ### Fixed bullet
site/src/content/docs/guides/spec-kitty-conformance.md   # IC-04 (the skprofile exit sentence at :83)
docs/guides/spec-kitty-conformance.md                    # IC-04 (the same sentence at :187)
```

**Structure Decision**: single package. Adapter-owned contract and errors live in `src/adapters/spec-kitty-profile/`, CLI-owned rendering in `src/cli/`, and tests stay in the existing `tests/skprofile/` and `tests/repo/` suites.

## Design decisions (PD)

**PD-1: Validation placement (FR-012, R5-n4).** "Adapter pre-check" means `checkSkProfileManifestInput(raw: unknown): SkProfileManifest`, a pure, filesystem-free function exported from `src/adapters/spec-kitty-profile/manifest.ts` and **called by the CLI** in `doSkProfileRun` immediately after `loadSkProfileManifest` and before `resolveSkProfileManifestPaths`. It is not inside `adapter.run`. `resolveSkProfileManifestPaths` keeps its signature and behaviour (FR-007; it has direct test callers). Alternatives rejected (CLI-inline, inside resolve, inside run) are in research.md R4.

**PD-2: Classes, templates, vocabulary.** Four classes: INVALID-ROOT, INVALID-FIELD, UNAVAILABLE (reasons `absent`, `not-a-directory`, `is-a-directory`, `unreadable`) and DIGEST. Exact templates are in `contracts/diagnostics.md`.

- Fixed phrases: `must be a non-empty path string` and `must be a mapping` for missing/invalid; `is unavailable` for unavailable (SC-002).
- Field and root type words come from fixed vocabularies (data-model.md §1). INVALID classes never echo the value.
- All template text lives in `input-errors.ts` (one owner). The CLI only supplies the `shown` value.
- Prefix: `spec-kitty-profile manifest:` for INVALID and UNAVAILABLE. DIGEST keeps `spec-kitty-profile adapter run failed: schema digest mismatch at …` so its meaning and existing test substrings hold.

**PD-3: Fold at the CLI boundary (BD-4, R5-n1, R5-n2).** Adapter errors carry `field`/`reason` (plus `digest`/`schemaSha`) and a default `.message` with **no path**. They keep the native error as `cause`, which is never rendered. The CLI module `src/cli/skprofile-diagnostics.ts` renders:

- `displayManifestPath(value)`, in two steps (PD-14):
  1. **Prefix check first**, on the raw value: if `isAbsoluteManifestValue(value)` (POSIX `/` but not `//`, drive letter `X:\`/`X:/`, or backslash UNC `\\`), return the literal `"[absolute path]"`.
  2. Otherwise replace each run of control characters `[\u0000-\u001f\u007f-\u009f]+` with one space, wrap in `"…"`, then `portableDiagnosticText(text, () => undefined)` (unchanged #210 helper).
- `describeSkProfileRunFailure(error, input)`: uses `input[error.field]` from the **validated pre-resolution** manifest.

Absolute POSIX, drive-rooted and backslash-UNC values become `"[absolute path]"` whatever characters they contain, including `'` and `"`. Relative values are echoed as written (US2-AC1/AC2), quotes included. The residuals are listed in PD-13. `reportTextRedactor` is deliberately not applied (env-dependent output; research.md R3). Import edges: cli → static.ts (existing), cli → adapter `input-errors.ts`, adapter → `./input-errors.js`. static.ts → adapter stays `import type` (erased), so there is no cycle and no adapter → cli edge. Options A and B are rejected in research.md R2.

**PD-4: Classification at the existing adapter sites, keyed on errno, no new filesystem calls.** See data-model.md §4. Positions are unchanged, so the FR-013 adapter precedence (schemaSha → schema read/digest → profiles → cases → doctrineRoot) holds; research.md R1 confirmed that `cases` wins over a missing `doctrineRoot`. Errno mapping lives in one pure function, `classifyFsError(error, site)` in input-errors.ts (owner IC-01, table-tested; data-model.md §2 and §4). The three sites are `"file"` (schema read), `"dir-list"` (`profilesDir` `readdir`) and `"root-stat"` (`doctrineRoot` `statSync`): `ENOENT`/`ENOTDIR` → `absent` for `file` and `root-stat`, `ENOENT` → `absent` and `ENOTDIR` → `not-a-directory` for `dir-list`, `EISDIR` → `is-a-directory` for `file`, anything else (including a non-errno error such as Node's `ERR_INVALID_ARG_VALUE` for a NUL byte) → `unreadable`. IC-02 sites only call it; each site's `try` wraps the whole native call (for the schema, the whole `readReportInputSync` call). `EISDIR` and `ENOTDIR` were probed and behave the same on Windows and Linux (research.md R1 finding 4). `walkRecursive` keeps "`ENOENT` ⇒ empty" and turns every other error into `unreadable` for `doctrineRoot` directly, without the classifier (a subtree that is a file, `ENOTDIR`, is `unreadable` there, as PD-11 pins). A nested unreadable subtree reports the `doctrineRoot` value as written, not the subtree. This also covers the context-sources walk. `loadAgentProfile`, the optional-path reads, `unknown schemaSha` and the `cases` checks are untouched (BD-1/BD-5).

**PD-5: Transport (FR-006, C-005).** `doSkProfileRun` becomes:

```ts
const absManifestPath = toAbsolute(manifestPath);
let raw: unknown;                                   // load: unchanged
try { raw = await loadSkProfileManifest(absManifestPath); }
catch (error) { throw new ExecutionError(`cannot read spec-kitty-profile manifest: ${errorMessage(error)}`); }
let input: SkProfileManifest;
try { input = checkSkProfileManifestInput(raw); }
catch (error) { throw error instanceof SkProfileManifestInputError ? new ExecutionError(error.message) : error; }
const manifest = resolveSkProfileManifestPaths(input, dirname(absManifestPath));
...
try { result = await adapter.run(manifest); }
catch (error) {
  throw new ExecutionError(describeSkProfileRunFailure(error, input)
    ?? `spec-kitty-profile adapter run failed: ${errorMessage(error)}`);
}
```

The top-level handler prints `muster: <message>` and exits 2 (index.ts:3516-3521). Stdout stays empty because `io.outLine` and `capture` run only after success (probe-confirmed, research.md R1 finding 2). No JSON error object is added.

**PD-6: Non-mapping root (FR-010).** It is the first check in `checkSkProfileManifestInput`. `null`/`undefined` (empty file, `~`) render as `empty or null document`; scalar and list documents render as `number`, `boolean`, `string` or `list`. A JSON manifest goes through the same `parseYaml` and the same check (SC-005).

**PD-7: Repo-mode input checks unchanged (FR-011, R5-n3).** No edit to `src/cli/repo-inputs.ts` or `repo-run.ts`, and no shared predicate is introduced (allowed, but not needed). FR-011 byte stability covers the repo-inputs messages. Repo mode does dispatch a valid captured manifest through `doSkProfileRun` (repo-dispatch.ts:58-67, repo-config.ts `skprofile: ["skprofile", "run"]`), so native-stage text (unavailable, digest, unreadable) changes in repo mode exactly as in standalone mode. The INVALID path is unreachable in repo mode, because repo-inputs.ts rejects blank and non-string values first. Probed outcomes (research.md R1):

- absent `doctrineRoot`: `muster: skprofile: Repository input "skprofile.doctrineRoot" requires a local relative path.`, exit 2.
- whitespace-only `doctrineRoot`: capture fails first with `Repository input "profile/  " is missing or inaccessible.` The standalone guard is never reached; same code path on Linux.

SC-006 pins the absent case (`toContain` of the full line above, exit 2; not `toBe` on all of stderr, because the run.test.ts `invoke()` harness collects every stderr write). IC-04 also pins the whitespace case (two `toContain` anchors: `Repository input "profile/  "` and `is missing or inaccessible`, exit 2).

**PD-8: Unreadable (FR-004 SHOULD).** Deterministic injection, one file per level, each with its own file-scoped `vi.mock`: `tests/skprofile/unreadable-adapter.test.ts` (IC-02, asserts the adapter error `field: "doctrineRoot"`, `reason: "unreadable"`) and `tests/skprofile/unreadable-cli.test.ts` (IC-03, asserts the CLI line via in-process `runCli`). Mock hygiene, following tests/unit/invariants.test.ts:81-87:

```ts
const inject = vi.hoisted(() => ({ armed: false, hits: 0 }));
vi.mock("node:fs", async (importOriginal) => {
  const fs = await importOriginal<typeof import("node:fs")>();
  return { ...fs, readdirSync: ((path: string, options: { withFileTypes: true }) => {
    if (inject.armed && basename(String(path)) === "directives") {
      inject.hits += 1;
      throw Object.assign(new Error("EACCES: permission denied"), { code: "EACCES" });
    }
    return fs.readdirSync(path, options);
  }) as typeof fs.readdirSync };   // cast: readdirSync is overloaded (typecheck:tests)
});
afterEach(() => { inject.armed = false; inject.hits = 0; });
```

Each test arms the mock, runs against `examples/skprofile` read in place (the mock only throws, nothing is written; its profiles carry `directive-references`, so the `directives` walk is reached), and asserts `inject.hits > 0`. One disarmed control run exits 0, which proves the passthrough. Optional: a `node:fs/promises` `readdir` mock for `profilesDir` unreadable. The existing POSIX chmod test (references.test.ts:160-179) remains.

**PD-9: Linux-checkable equivalents of Windows path checks (R5-n5).** CI runs only on Linux, so:

| Windows concern | Linux-checkable equivalent |
|---|---|
| drive-rooted value `C:\x` folds | `C:\nope` is relative on Linux, so it resolves under the manifest directory and is absent. The CLI line must still show `"[absolute path]"`, because the fold is textual. This also gives byte identity across platforms. A unit test feeds `displayManifestPath` the inputs `C:\x`, `C:/x`, `\\srv\share\x` and `/x`. |
| UNC value folds | same unit test (`\\srv\share\x`, kept on every platform because it is pure). The CLI case uses `\\srv\share\nope`, which is relative and absent on Linux; it is wrapped in `it.skipIf(process.platform === "win32")`, because on Windows it is a real UNC path and the read would attempt an SMB lookup (NFR-003 offline). Linux CI is the evidence. The manual Windows pass uses no UNC value. |
| trailing-space normalisation of `"  "` | the shape guard rejects blank before any filesystem access, so it is platform-free by construction; test on Linux |
| `EISDIR` / `ENOTDIR` errno differences | probed equal on Windows (research.md R1); the `classifyFsError` table test (IC-01) feeds each errno × site to the classifier |
| unreadable directory | injected `EACCES` (PD-8); a NUL-byte value (`"a\u0000b"`) is a cross-platform, injection-free `unreadable` (Node throws the non-errno `ERR_INVALID_ARG_VALUE` before any OS call) |
| path leak assertion | a shared helper builds needles from `tmpdir()`, `process.cwd()`, `os.homedir()` and the test's own `mkdtemp` manifest directory, each in raw and `/`-normalised spellings. It drops needles shorter than 3 characters or equal to `/` (an echoed relative value such as `"./nope"` contains `/`), de-duplicates, and compares case-insensitively on win32. Guard the guard: the helper must flag a synthetic line that contains the `mkdtemp` directory. |

The Windows run is a manual step recorded in the WP log, not a CI gate: `pnpm vitest run tests/skprofile` on Windows (quickstart §2), with the result recorded in the WP log.

**PD-10: Documentation (charter directive 2).**

- CHANGELOG `## Unreleased` gets a new `### Fixed` bullet: skprofile manifest input diagnostics, the two intentional exit changes (C-005), and no absolute paths (#236).
- Guides: extend the skprofile exit sentence in site `spec-kitty-conformance.md` :83 and its counterpart in docs `spec-kitty-conformance.md` :187, saying that a missing, invalid or unavailable `profilesDir`/`schemaPath`/`doctrineRoot` yields exit 2 with a field-named stderr line. Site :111-114 (schema digest) already says exit 2 and is left as is.
- `--help` exit-code line 2 (index.ts 3360-3361): replace the clause "or a required manifest path is declared but structurally missing" with "or a required path field (profilesDir, schemaPath, doctrineRoot) is missing, invalid or unavailable" (post-tasks erratum: a plain append produced a run-on line that kept the clause IC-03 retires from the JSDoc). cli.test.ts:204-209 only checks `/exit-code contract/i`, so it stays green.

**PD-11: Deliberate test-pin updates (both owned by IC-02, the concern whose landing breaks them).**

1. `tests/skprofile/references.test.ts:157` asserts `/ENOTDIR/` in the thrown message. That pins the raw errno text this mission removes. It is updated to assert `toMatchObject({ field: "doctrineRoot", reason: "unreadable" })` and `cause.code === "ENOTDIR"`, which keeps its intent ("not ENOENT ⇒ error, never empty").
2. `tests/skprofile/cli.test.ts:290-291` assert `toContain("missing-schema")` / `toContain("missing-profiles")`, the file name inside the absolute path of the raw message. Both turn red when IC-02 lands (the typed error's default `.message` is path-free), in both `it.each` modes (human, json). They are updated to assertions that hold both after IC-02 and after IC-03: :290 ⇒ `toContain('field "schemaPath"')` and `toContain("is unavailable")`; :291 ⇒ the same for `profilesDir`; both add `not.toContain(dir)`. This keeps the FR-013 intent (schema before profiles). The `"[absolute path]"` rendering of an absolute value is asserted by IC-03's own matrix, so cli.test.ts needs no second edit.

Already compatible, no change: references.test.ts:135/143 (`/doctrineRoot/`), schema.test.ts:89/108 and cli.test.ts:256/288 (`schema digest mismatch`), cli.test.ts:144 (`doctrineRoot`). A grep of `tests/` for `does not exist on disk`, `is not a directory`, `scandir`, `EISDIR`, `missing-schema` and `missing-profiles` finds no other skprofile pin.

**PD-12: Import-guard location (operator, DM-01MA74NBRTSJAR206K6XRZJA1Z).** The test that no file under `src/adapters/spec-kitty-profile/` imports `src/cli/` lives in the skprofile tests only (IC-03), not as a repo-wide invariant.

**PD-13: UNC with forward slashes (operator, DM-01MA74NMRGR1B3CH98V19TB2GJ).** `//host/x` is not folded by `portableDiagnosticText`, and the PD-14 prefix check deliberately excludes `//` too. Accepted and recorded in research.md; the #210 helper is not changed. Backslash UNC and drive paths are folded. Recorded alongside, all the operator's own literal and never a resolved path, each pinned in the `displayManifestPath` unit test:

- `\rooted\x` (Windows drive-relative, one backslash), drive-relative `C:foo` and bare `C:` are echoed as written (R5-n2).
- `" /srv"` (leading space, one segment) is echoed as `" /srv"`; it is relative for `path.resolve` too. A multi-segment `" /srv/app/x"` is folded by the helper's unquoted arm to `" [absolute path]"` (safe side).
- A relative value that embeds an absolute tail with a quote, such as `./x /srv/o'b/y`, is folded only up to the quote: `"./x [absolute path]'b/y"`.

**PD-14: Quote bypass closed by a prefix check first (operator, DM-01MA76HMFMMX6GTEPDGYS8SCW5).** `portableDiagnosticText`'s `quotedPath` body excludes `'` and `"`, and its `unquotedPath` arm needs a boundary that the leading display quote defeats. So, without a change, `/srv/o'brien/x`, `C:\data\O'Brien\x` and `\\srv\share\a'b` would be echoed in full, and `/tmp/a"b/c` would leak its tail. `displayManifestPath` therefore decides absoluteness on the **raw** value with its own small predicate, `isAbsoluteManifestValue = /^(?:\/(?!\/)|[A-Za-z]:[\\/]|\\\\)/u` (POSIX `/` but not `//`, drive letter, backslash UNC: the helper's own three prefixes), and on a match returns the literal `"[absolute path]"`, the helper's own token. Every other value goes through the control-character replacement and the existing `portableDiagnosticText`, so relative values (quotes included) are echoed as written and the #210 helper is untouched. FR-005's "no new redaction mechanism" is read as "no new folding rule": the predicate only classifies.

## Implementation Concern Map

> Concerns are not work packages. `/spec-kitty.tasks` may merge IC-01+IC-02 (both adapter-only) or keep them separate.

### IC-01: Adapter input contract (shape pre-check and error vocabulary)

- **Purpose**: one pure, filesystem-free gate that turns every bad root or required-path value into a field-named INVALID error before resolution. It also owns all diagnostic classes and templates used by IC-02 and IC-03.
- **Relevant requirements**: FR-001, FR-002, FR-008 (shape), FR-010, FR-012, FR-013 (shape order), NFR-001, NFR-003, BD-1, BD-5; contributes to SC-002 and SC-005.
- **Owned files**: `src/adapters/spec-kitty-profile/input-errors.ts` (new: classes, vocabularies, templates, `SK_PROFILE_PATH_FIELDS`, `classifyFsError`), `src/adapters/spec-kitty-profile/manifest.ts` (add `checkSkProfileManifestInput` and its JSDoc only), `tests/skprofile/manifest-input.test.ts` (new; it also hosts the input-errors unit tests in their own `describe` blocks).
- **Sequencing/depends-on**: none.
- **Red-first evidence**: an import failure of a missing module is not the evidence. Step 1 is a skeleton `input-errors.ts` (classes, vocabularies, templates, a `classifyFsError` stub) and a `checkSkProfileManifestInput` that returns its input unchecked. Then `manifest-input.test.ts` runs and must fail per case (no error thrown, wrong word, wrong reason); record the per-case red output in the WP log. Characterisation of the defect, recorded in the WP log as local evidence and **not** committed (do not pin `resolveSkProfileManifestPaths`' TypeError on an FR-007-frozen export): for missing/null/number/boolean/list/mapping values, the current `resolveSkProfileManifestPaths` throws the raw `"path" argument` TypeError; for blank and whitespace-only values it throws nothing and silently returns the manifest directory (`resolve(dir, "")`), which is the false PASS/FAIL of C-005. Committed evidence is the gate tests here and the IC-03 call order.
- **Plants (guard-catches-what-it-claims)**: one case per vocabulary word for each of the three fields (7 × 3), plus root `null`/number/boolean/string/list. Ordering plants: `profilesDir: null` + `doctrineRoot` missing ⇒ the message names `profilesDir`; a list root + bad fields ⇒ the root message; `SK_PROFILE_PATH_FIELDS` equals the order in which `resolveSkProfileManifestPaths` resolves the fields (manifest.ts:93-95), checked by a test that feeds all three fields bad. Pass plants: `" ./doctrine"` returns untrimmed; an absolute string passes; the shipped example manifest passes unchanged. A no-echo plant: `doctrineRoot: 4242424` and `{secret: "zzz-sentinel"}` must not appear in the message. Template plants: every reason × the contract text of `unavailableMessage`, with and without `shown` (default has no `path` part); `digestMismatchMessage` with the expected string built from the digest variable (not the abbreviated contract example); `invalidFieldMessage`/`invalidRootMessage` per word. Classifier plants: a table test of `classifyFsError` over errno × site (`ENOENT`, `ENOTDIR`, `EISDIR`, `EACCES`, `EPERM`, `ERR_INVALID_ARG_VALUE`, a plain `Error` without `code`, a non-Error value) × (`file`, `dir-list`, `root-stat`) against data-model.md §4.
- **JSDoc**: `checkSkProfileManifestInput` lists what it does not check (`version`, `schemaSha`, `cases`, `activationConfigPath`, `projectionManifestPath`; BD-5/C-001).
- **Risks**: `bigint` and non-plain objects are unreachable from default `yaml` but are mapped anyway (`number` / `mapping`). Keep the input-errors.ts import list empty (guarded in IC-03); `classifyFsError` reads `.code` only (the global `NodeJS.ErrnoException` type needs no import).

### IC-02: Adapter unavailable-path classification

- **Purpose**: replace raw errno and path-bearing throws at the four existing availability sites with typed, path-free UNAVAILABLE/DIGEST errors, at unchanged positions.
- **Relevant requirements**: FR-003 (errno text), FR-004 (MUST absent and wrong kind; SHOULD unreadable; digest), FR-005 (adapter side: no resolved path in any message), FR-007, FR-009, FR-013 (adapter order), C-001, C-002.
- **Owned files**: `src/adapters/spec-kitty-profile/schema.ts`, `profile.ts` (`loadProfileSet` only), `references.ts` (`assertDoctrineRootExists`, `walkRecursive`), `tests/skprofile/unavailable-paths.test.ts` (new), `tests/skprofile/unreadable-adapter.test.ts` (new, PD-8), `tests/skprofile/references.test.ts` (PD-11 item 1, line 157 only), `tests/skprofile/cli.test.ts` (PD-11 item 2, lines 290-291 only).
- **Sequencing/depends-on**: IC-01 (error classes, `classifyFsError`).
- **Red-first evidence**: `unavailable-paths.test.ts` asserts, on real temp directories: absent, file-for-dir and dir-for-file for each field; `instanceof SkProfilePathUnavailableError` with the right `field`/`reason`; and `error.message` not containing the temp root (the tmpdir-leak red belongs here, not in IC-03). Run against the current source (with the IC-01 classes present): it fails per case because a raw `ENOENT`/`EISDIR` error or a message with the absolute path is thrown. Record that, then fix. The injected-`EACCES` test fails first with the raw rethrow. The two PD-11 pins are updated in the same change that turns them red, so the suite is green at the end of IC-02.
- **Plants**: the digest plant (tampered schema copy) gives a `SkProfileSchemaDigestError` whose message lacks the path and still contains `schema digest mismatch`. Precedence plant: `doctrineRoot` absent + `cases: []` ⇒ the `cases` error still wins. Missing-subtree plant: a missing `<root>/tactics` still yields an empty listing, not an error. NUL plant: `doctrineRoot: "a\u0000b"` (and the same for `profilesDir`, `schemaPath`), with a valid `schemaSha` so the earlier sites pass, ⇒ `reason: "unreadable"`. Clean plant: `examples/skprofile` through `adapter.run` gives the same `AdapterResult` as before (deep-equal snapshot taken before the edit; use `examples/skprofile` only and keep the snapshot path-free, because the fixtures embed machine paths).
- **Risks**: `walkRecursive` is shared with context-sources, so verify both paths. `prepareProfileSchema` is spied in cli.test.ts:248, so keep it as a named export with the same signature. The `ENOTDIR`-as-`absent` mapping for file reads (a parent component is a file) is intentional.

### IC-03: CLI boundary rendering and transport

- **Purpose**: wire the pre-check and the typed errors into `doSkProfileRun`, render pre-resolution values with the absolute fold, and keep the #228 stream contract. Prove it at the in-process and subprocess CLI levels.
- **Relevant requirements**: FR-002/003/005/006/012 (call site), BD-4, US1-AC1..3, US2-AC1..3, US3-AC1..3, SC-001, SC-002, SC-003, SC-005, NFR-001, NFR-002 (+ adapter → cli guard), C-005.
- **Owned files**: `src/cli/skprofile-diagnostics.ts` (new), `src/cli/index.ts` (`doSkProfileRun` body, its imports, and its stale "structurally missing" JSDoc at L2830-2841), `tests/skprofile/input-diagnostics-cli.test.ts` (new), `tests/skprofile/unreadable-cli.test.ts` (new, PD-8). IC-03 does not edit cli.test.ts (PD-11 item 2 is IC-02's).
- **Sequencing/depends-on**: IC-01, IC-02.
- **Shared-file note**: `src/cli/index.ts` is also touched by IC-04 (the `--help` description string, L3360-3361 at the base, per PD-10). These are disjoint regions; land IC-03 first.
- **Red-first evidence**: the SC-001 matrix test runs first against the CLI as it stands after IC-02 (unchanged `doSkProfileRun`). It must fail on `unexpected error`/`TypeError` (shape cases), on exit 1/0 (blank `doctrineRoot`/`profilesDir`), on the root cases, and, for the unavailable cases, on the missing `<shown>` echo / `"[absolute path]"` and on the `spec-kitty-profile adapter run failed:` prefix that the unchanged CLI still wraps around the path-free default message. (The leaked-`tmpdir()` red was already shown in IC-02.) Record the counts. Between IC-02 and IC-03 the CLI prints that doubled prefix; acceptable, because both land in one PR.
- **Plants**:
  - every FR-001 value × 3 fields, plus 3 root documents and the JSON manifest (SC-005);
  - `./nope` echoed verbatim; `" ./doctrine"` echoed with its leading space; absolute temp path ⇒ `"[absolute path]"`; `C:\nope` ⇒ `"[absolute path]"` on every platform; `\\srv\share\nope` ⇒ `"[absolute path]"` under `it.skipIf(process.platform === "win32")` (PD-9);
  - PD-14 quote plants in the `displayManifestPath` unit test (pure, every platform), each ⇒ exactly `"[absolute path]"`: POSIX `/srv/o'brien/x` and `/tmp/a"b/c`; drive `C:\data\O'Brien\x` and `C:\data\a"b`; UNC `\\srv\share\a'b` and `\\srv\sh\a"b`. Relative values with a quote are echoed as written: `./it's` ⇒ `"./it's"`, `./a"b` ⇒ `"./a"b"`. Residual pins (PD-13): `//host/x` ⇒ `"//host/x"`, `\rooted\x` ⇒ `"\rooted\x"`, `" /srv"` ⇒ `" /srv"`, `./x /srv/o'b/y` ⇒ `"./x [absolute path]'b/y"`. Non-quote cases: `/nope`, `C:/x`, `C:\x`, `\\srv\share\x` ⇒ `"[absolute path]"`. One CLI-matrix case: `doctrineRoot: "/srv/o'brien/nope"` ⇒ `path "[absolute path]" is unavailable`;
  - a value containing `\n`/`\t` ⇒ a single line with spaces (one `\n` at the end of stderr); `doctrineRoot: "a\u0000b"` ⇒ `path "a b" is unavailable: cannot be read`;
  - `--json` ⇒ `stdout === ""` and stderr byte-equal to the non-JSON run (SC-003);
  - two runs give byte-identical stderr (NFR-001);
  - every case runs the PD-9 leak helper (with its guard-the-guard control);
  - a subprocess run for one INVALID and one UNAVAILABLE case (SC-003), using the tests/repo/quickstart.test.ts:14-15 invocation: `spawnSync(process.execPath, ["--import", import.meta.resolve("tsx"), <absolute src/cli/index.ts>, "skprofile", "run", …], { cwd: <fresh mkdtemp dir outside the repo>, env: { PATH: process.env.PATH }, encoding: "utf8", timeout: 15_000 })`, with an `it` timeout of 30 s;
  - boundary guard: scan module specifiers (`from "…"` including multi-line imports and `export … from`, `import("…")`, side-effect `import "…"`) under `src/adapters/spec-kitty-profile/` for `/cli/`, not raw lines. Guard-the-guard plants: a synthetic `import { x } from "../../cli/report/static.js"` and a dynamic `import("../../cli/x.js")` are hits; a comment line naming `src/cli/index.ts` (as manifest.ts:83 does) is not. Also assert that static.ts's adapter import stays `import type`;
  - unchanged: `cannot read spec-kitty-profile manifest:` for a missing manifest, and `adapter run failed:` for invalid projection JSON (cli.test.ts:98-122);
  - optional, labelled "residual (BD-5/C-001); a deferred follow-up flips this": `activationConfigPath: 42` ⇒ stderr starts with `muster: unexpected error:`, exit 2. Assert only that prefix and the exit code, never the TypeError text.
- **Risks**: `instanceof` across modules is fine (single module graph). Do not render from the `resolveSkProfileManifestPaths` output (a review check: `describeSkProfileRunFailure` takes the validated input only). Byte identity of the leak assertion on Windows needs both `\` and `/` spellings.

### IC-04: Preservation, repo-mode pins, and documentation

- **Purpose**: prove nothing valid moved and repo mode is byte-stable, and keep docs, help and CHANGELOG in sync (charter directive 2).
- **Relevant requirements**: FR-009, FR-011, SC-004, SC-006, C-002, C-003, C-004, C-005 (documented), charter directive 2.
- **Owned files**: `tests/repo/run.test.ts` (append the SC-006 pin and the whitespace pin), `CHANGELOG.md`, `site/src/content/docs/guides/spec-kitty-conformance.md` (:83), `docs/guides/spec-kitty-conformance.md` (:187), `src/cli/index.ts` (`--help` description string ~L3355-3361 only).
- **Sequencing/depends-on**: IC-04 has two parts with different sequencing. The repo-mode pin part has no dependency: `/spec-kitty.tasks` may place it in the first WP (alongside IC-01/IC-02) or in its own WP without dependencies, so that it is green on the base **before** IC-03 and green again **after** IC-03, which is its evidence that nothing changed. The docs/help part depends on IC-03 (final wording).
- **Red-first evidence**: the SC-006 pin is a characterisation test, so it is green on the base. Its plant is the "guard the guard" step: temporarily change the expected text locally, see it fail, then revert. Do not commit that change; record it in the WP log. Preservation: SC-004 tests already exist (cli.test.ts:66-75, :124-144, :196-202 and the byte-stability tests). Run them before and after. Repo-mode before/after set: the new pins, `tests/repo/dispatch.test.ts` (the `skprofile` row at :58) and the `tests/repo/run.test.ts` skprofile cases (e.g. :227); these run valid manifests through `doSkProfileRun` (PD-7) and must stay green.
- **Plants**: repo-mode `doctrineRoot` absent ⇒ stderr `toContain` the full line `muster: skprofile: Repository input "skprofile.doctrineRoot" requires a local relative path.`, exit 2. `"  "` ⇒ `toContain('Repository input "profile/  "')` and `toContain("is missing or inaccessible")`, exit 2.
- **Risks**: the site guide is built separately (`cd site && pnpm build`), so run it if the page changes. Keep the CHANGELOG bullet within the Keep a Changelog `### Fixed` style (precedent: CHANGELOG.md:27-41).

### Dependency graph

```mermaid
flowchart LR
  IC01[IC-01 input contract] --> IC02[IC-02 adapter classification]
  IC01 --> IC03[IC-03 CLI rendering]
  IC02 --> IC03
  IC03 --> IC04d[IC-04 docs/help]
  IC04p[IC-04 repo-mode pin, no deps] -. green before and after .-> IC03
```

Split hints:

- IC-01+IC-02 can be one adapter WP (about 300 lines of code and tests); IC-03 one CLI WP; the IC-04 docs/help part one small WP after IC-03. The IC-04 repo-mode pin may ride in the first WP or stand alone (no dependencies), so it runs before IC-03.
- If IC-01 and IC-02 are separate WPs, IC-02 carries both PD-11 pin updates, because its landing is what turns them red.
- If IC-03 grows, split the subprocess + boundary guard tests from the wiring.
- Ownership is disjoint except `src/cli/index.ts`: IC-03 owns `doSkProfileRun` and its JSDoc (L2830-2866), IC-04 owns the `--help` string (~L3355-3361). The two regions are disjoint. `tests/skprofile/cli.test.ts` is edited only by IC-02 (:290-291). The injected-error tests are two files, one per concern.

## Traceability

| Id | Covered by | Evidence |
|---|---|---|
| FR-001 | IC-01 | manifest-input plants (7 words × 3 fields, untrimmed pass) |
| FR-002 | IC-01, IC-03 | template + vocabulary unit tests (manifest-input.test.ts); CLI line + exit 2 |
| FR-003 | IC-02, IC-03 | no `unexpected error`/`TypeError`/errno tokens in the SC-001 matrix |
| FR-004 | IC-01, IC-02, IC-03 | `classifyFsError` table test; absent/wrong-kind real-fs tests; injected EACCES (adapter + CLI files); NUL plant; digest plant; Windows: `pnpm vitest run tests/skprofile` recorded in the WP log |
| FR-005 | IC-02 (no resolved path), IC-03 (fold, PD-14) | leak assertions with guard-the-guard; `[absolute path]` plants incl. PD-14 quote plants (POSIX, drive, UNC × `'`/`"`); relative-with-quote echo plants; PD-13 residual pins; control-char and NUL plants |
| FR-006 | IC-03 | `--json` stdout empty, stderr byte-equal |
| FR-007 | IC-01 (untrimmed), existing manifest.test.ts:56-118 | unchanged resolve tests + absolute-doctrineRoot CLI test |
| FR-008 | IC-01, IC-02, IC-03 | the matrix repeated for profilesDir and schemaPath |
| FR-009 | IC-02 clean plant, IC-04 | example + fixture runs unchanged |
| FR-010 | IC-01, IC-03 | root plants (empty, scalar, list) |
| FR-011 | IC-04 (PD-7) | repo-mode pins, tests/repo/dispatch.test.ts and the run.test.ts skprofile cases green before and after |
| FR-012 | IC-01 + IC-03 call order (PD-1, PD-5) | red characterisation of resolve (WP log, not committed); review check |
| FR-013 | IC-01 order plants + `SK_PROFILE_PATH_FIELDS` order test, IC-02 precedence plant, PD-11 cli.test.ts:290 | multi-bad and cases-vs-doctrineRoot plants |
| NFR-001 | IC-03 | double-run byte identity; textual fold and prefix check (PD-9, PD-14) |
| NFR-002 | IC-03 guard + existing NI-002 | module-specifier scan with guard-the-guard plants (static, dynamic, comment) |
| NFR-003 | IC-01/02 | no new imports beyond `node:fs`/`node:path`; review check |
| SC-001 | IC-03 | in-process matrix |
| SC-002 | IC-03 | both phrases asserted per field |
| SC-003 | IC-03, quickstart §1 | tsx-on-src subprocess with a foreign cwd + `--json` in CI; "packaged CLI": quickstart §1 runs the built `node dist/cli/index.js` from a directory outside the repo, recorded in the WP log |
| SC-004 | IC-04 | existing tests green; Linux full suite |
| SC-005 | IC-01, IC-03 | JSON manifest plant |
| SC-006 | IC-04 | repo-mode pin |
| C-001 | all (scope fence) | optional-field residual untouched; `checkSkProfileManifestInput` JSDoc lists the unchecked fields; optional labelled residual pin (IC-03); review check |
| C-002 | IC-02 clean plant, IC-04 | byte-stability tests |
| C-003 | IC-04 / PR title | `fix:` title |
| C-004 | carried | no legal fields; no AI Act claims in docs or CHANGELOG |
| C-005 | IC-03 plants, IC-04 CHANGELOG | blank doctrineRoot/profilesDir ⇒ exit 2, stdout empty |
| BD-1..BD-5 | PD-1..PD-7, PD-14 (BD-4 fold) | BD-2/BD-3 are process rules (dev base; `.kittify` restore never committed) |

## Carried-to-plan resolution

- **R5-n1**: resolved by PD-3 (fold at the CLI boundary; no cycle).
- **R5-n2**: resolved by PD-3 + the IC-03 guard.
- **R5-n3**: resolved by PD-7 (probed, pinned).
- **R5-n4**: resolved by PD-1.
- **R5-n5**: resolved by PD-9.
- The spec's Windows caveat for `"  "` is settled: the probe matches Linux (research.md R1 finding 1).

## Carried to tasks (post-plan squad, R5; all sev2 or lower, text only)

- **R5-n1 (sev2):** PD-13's quote residual is general, not one example: a value with leading space or control character plus a quote (`" /srv/o'brien/x"`) or a `"` variant is only partly folded by the helper path. The task that writes the plants states the general rule and pins these cases as accepted residuals of operator-typed relative-looking values.
- **R5-n2:** add drive-relative `C:foo` and bare `C:` (echoed as written) beside `\rooted\x` in PD-13's pin list.
- **R5-n3:** add to the contract residuals that an embedded multi-segment absolute substring is folded (`x /srv/app/y` becomes `"x [absolute path]"`).
- **R5-n4 (M-19):** research R2 lists side-effect `import "..."` among the import-guard specifiers.
- **R5-n5:** IC-03's split hint is `L2830-2866` plus the import lines it needs.
- **R5-n6:** qualify citations: the adapter's `src/adapters/spec-kitty-profile/index.ts` (validateManifest :172, checkReferences :133), `src/cli/report/privacy.ts`, and repo-run.ts:33-34.
- **R5-n7:** the IC-03 subprocess test removes its temporary cwd in `finally` (tests/repo/quickstart.test.ts:80-82 pattern).

## Complexity Tracking

No charter violations.
