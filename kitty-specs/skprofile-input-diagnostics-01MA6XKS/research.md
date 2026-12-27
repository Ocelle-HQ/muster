# Research: skprofile input diagnostics (#236)

Base: origin/dev 2208901 (HEAD adds only planning docs; `src/` is identical). Probe date 2026-12-19.

## R1 — Baseline probe matrix (re-run)

**Method.** A script kept in the session scratchpad (outside the repo) copied `examples/skprofile/` into a fresh `m236-plan-cN` folder per case, changed only the named field (or the whole document), and ran the built CLI `node dist/cli/index.js skprofile run <copy>/manifest.yaml` with the scratchpad as working directory (so cwd differs from the manifest directory). Windows 10, Node 23.11 (CI uses Node 22 on ubuntu-latest). Each copy was deleted right after its run; the final check listed no leftovers. In the table, `<SCRATCH>` stands for the private scratchpad path that appeared in the output. "Leak" means stdout or stderr contained the scratchpad or home path.

| Case | Exit | stdout | stderr | Leak |
|---|---|---|---|---|
| untouched example | 0 | `spec-kitty-profile: PASS — … 0 error finding(s) across 2 profile(s)` | — | no |
| doctrineRoot omitted | 2 | empty | `muster: unexpected error: The "path" argument must be of type string. Received undefined` | no |
| doctrineRoot: null | 2 | empty | same, `Received null` | no |
| doctrineRoot: 42 | 2 | empty | same, `Received type number (42)` | no |
| doctrineRoot: true | 2 | empty | same, `Received type boolean (true)` | no |
| doctrineRoot: [a] | 2 | empty | same, `Received an instance of Array` | no |
| doctrineRoot: {a: 1} | 2 | empty | same, `Received an instance of Object` | no |
| doctrineRoot: "" | **1** | `FAIL — 12 error finding(s) across 2 profile(s)` | — | no |
| doctrineRoot: "  " | 2 | empty | `… adapter run failed: spec-kitty-profile references: doctrineRoot "<SCRATCH>\m236-plan-c8\  " does not exist on disk` | yes |
| doctrineRoot: ./nope | 2 | empty | `… doctrineRoot "<SCRATCH>\…\nope" does not exist on disk` | yes |
| doctrineRoot: absolute, absent | 2 | empty | `… doctrineRoot "<SCRATCH>\…\abs-nope" does not exist on disk` | yes |
| doctrineRoot: `C:\nope` | 2 | empty | `… doctrineRoot "C:\nope" does not exist on disk` | no (not private, but absolute) |
| doctrineRoot: a regular file | 2 | empty | `… doctrineRoot "<SCRATCH>\…\manifest.yaml" is not a directory` | yes |
| doctrineRoot: `" ./doctrine"` | 2 | empty | `… doctrineRoot "<SCRATCH>\…\ .\doctrine" does not exist on disk` | yes |
| profilesDir omitted / null / 42 / true / [a] / {a: 1} | 2 | empty | raw `"path" argument` TypeError, as for doctrineRoot | no |
| profilesDir: "" | **0** | `PASS — 0 error finding(s) across 0 profile(s)` (false PASS) | — | no |
| profilesDir: "  " | 2 | empty | `… adapter run failed: ENOENT: no such file or directory, scandir '<SCRATCH>\…\  '` | yes |
| profilesDir: ./nope | 2 | empty | `… ENOENT: … scandir '<SCRATCH>\…\nope'` | yes |
| profilesDir: absolute, absent | 2 | empty | `… ENOENT: … scandir '<SCRATCH>\…\abs-nope'` | yes |
| profilesDir: `C:\nope` | 2 | empty | `… ENOENT: … scandir 'C:\nope'` | no |
| profilesDir: a regular file | 2 | empty | `… ENOTDIR: not a directory, scandir '<SCRATCH>\…\manifest.yaml'` | yes |
| schemaPath omitted / null / 42 / true / [a] / {a: 1} | 2 | empty | raw `"path" argument` TypeError | no |
| schemaPath: "" | 2 | empty | `… adapter run failed: EISDIR: illegal operation on a directory, read` | no |
| schemaPath: "  " | 2 | empty | `… ENOENT: … open '<SCRATCH>\…\  '` | yes |
| schemaPath: ./nope | 2 | empty | `… ENOENT: … open '<SCRATCH>\…\nope'` | yes |
| schemaPath: absolute, absent | 2 | empty | `… ENOENT: … open '<SCRATCH>\…\abs-nope'` | yes |
| schemaPath: `C:\nope` | 2 | empty | `… ENOENT: … open 'C:\nope'` | no |
| schemaPath: a directory | 2 | empty | `… EISDIR: illegal operation on a directory, read` | no |
| schemaPath: wrong digest | 2 | empty | `… adapter run failed: schema digest mismatch at <SCRATCH>\…\agent-profile.schema.yaml: SHA-256 36ae…3359 is not trusted for ebfb…5424` | yes |
| root: empty file | 2 | empty | `muster: unexpected error: Cannot read properties of null (reading 'profilesDir')` | no |
| root: scalar (`hello`) | 2 | empty | `muster: unexpected error: The "path" argument must be of type string. Received undefined` | no |
| root: list | 2 | empty | same | no |
| JSON manifest, doctrineRoot omitted | 2 | empty | same raw TypeError (`Received undefined`) | no |
| doctrineRoot omitted, `--json` | 2 | **empty** | same raw TypeError | no |
| doctrineRoot ./nope, `--json` | 2 | **empty** | same leak as without `--json` | yes |
| profilesDir null + doctrineRoot omitted | 2 | empty | `Received null` (profilesDir is resolved first) | no |
| doctrineRoot ./nope + `cases: []` | 2 | empty | `… adapter run failed: spec-kitty-profile manifest: cases must be a non-empty array` (cases check precedes references) | no |

**Repo mode** (`muster run` in a scratch repository whose `muster.yaml` has `layers: {skprofile: profile/manifest.yaml}`):

| Case | Exit | stderr (diagnostic line) |
|---|---|---|
| doctrineRoot omitted | 2 | `muster: skprofile: Repository input "skprofile.doctrineRoot" requires a local relative path.` |
| doctrineRoot `"  "` | 2 | `muster: skprofile: Repository input "profile/  " is missing or inaccessible.` |

Both runs also print the cohort summary on stdout (`skprofile: effective exit 2, native exit 2, 0 skipped (operational failure)`).

**Findings.**

1. The spec's baseline table is confirmed row by row on Windows, including the *code* rows. One correction: on Windows, `"  "` behaves as on Linux (absent, exit 2), not like `""`. Node does not apply trailing-space normalisation to `statSync`/`readdir`/`open` here.
2. `--json` already keeps stdout empty on every exit-2 path, because `io.outLine` and `capture` run only after a successful `adapter.run` (index.ts:2862-2863). FR-006 needs no stream change, only correct messages.
3. Adapter precedence holds: the `cases` check runs before `doctrineRoot` availability (index.ts:172 before :133). FR-013 keeps that.
4. `readFileSync` on a directory gives `EISDIR` on Windows as well as on Linux, and `readdir` on a file gives `ENOTDIR` on both. Errno-keyed classification is therefore portable.
5. Repo mode: the whitespace value never reaches the standalone guard. `Capture.relative` accepts `"  "` (repo-inputs.ts:78), but `this.dir("profile/  ")` → `checkRepoPath` → `lstat` fails first (repo-inputs.ts:26). The repo-mode outcome is `Repository input "profile/  " is missing or inaccessible.` on Windows (probed). On Linux the code path is the same: `lstat` gives ENOENT, which takes the same `failure()` branch. This answers R5-n3; nothing changes.

## R2 — Import direction and where the fold may live (R5-n1, R5-n2)

**Evidence.**

- `src/cli/report/static.ts:16-19` imports from the adapter with `import type { AdapterResult as ProfileResult, SkProfileFinding }`. TypeScript erases type-only imports, so they create no runtime edge. static.ts also imports *runtime* values from other adapters (cursor-rules, a2a, heartbeat, at lines 4, 9, 13), so it is a heavy module.
- No file under `src/adapters/` imports `src/cli/`. The only `/cli/` match is a comment at manifest.ts:83.
- `portableDiagnosticText` (static.ts:700) is a pure regex function. It folds quoted or unquoted POSIX (`/x`), drive-rooted (`C:\x`, `C:/x`) and UNC (`\\x`) spellings to `[absolute path]` when `locate` returns undefined, and does so the same way on every platform. Its quoted-path body excludes `'` and `"`, so it does not fold an absolute value that contains a quote; R3 and PD-14 close that with a prefix check in front of it.
- The adapter raises unavailable-path errors only from *resolved* paths (schema.ts:71/74, profile.ts:172, references.ts:73-103). It never sees the pre-resolution value.

**Options considered.**

| Option | Cycle? | adapter→cli? | Pre-resolution value available? | Verdict |
|---|---|---|---|---|
| A. Adapter imports `portableDiagnosticText` from `src/cli/report/static.ts` | Runtime cycle avoided only because static.ts's adapter import is type-only; it would still drag static.ts's runtime adapter imports into the adapter | **yes** (violates R5-n2) | no, the adapter holds resolved paths only | rejected |
| B. Move the regex into a neutral module (for example `src/core/report/portable-text.ts`); static.ts re-exports it and the adapter imports it | none | no | no: the adapter would still need the raw value threaded into the resolved manifest (new field or side map) | rejected: it moves a shared helper (#210 surface) and widens `SkProfileManifest` for a display concern |
| **C. Fold at the CLI boundary.** The adapter throws *typed* errors that carry `field` and `reason` but no path; the CLI, which still holds the validated pre-resolution manifest, renders the line from `raw[field]` through `portableDiagnosticText` | none | no | **yes**, the CLI keeps the validated raw manifest | **chosen** |

**Decision (PD-3).** Option C. Runtime import edges after the change are:

- `src/cli/skprofile-diagnostics.ts` → `src/cli/report/static.ts` (runtime, already used by index.ts)
- `src/cli/skprofile-diagnostics.ts` → `src/adapters/spec-kitty-profile/input-errors.ts`
- adapter files → `./input-errors.js`

`input-errors.ts` imports nothing. static.ts → adapter stays type-only. This yields no cycle and no adapter→cli edge, and US2-AC1 holds: `./nope` is echoed from the raw value. NFR-002 is extended by a guard test: no module specifier (static, `export … from`, side-effect `import "…"`, dynamic `import()`) in `src/adapters/spec-kitty-profile/**` references `/cli/`. Comments are not scanned, because manifest.ts:83 names `src/cli/index.ts` in a JSDoc.

## R3 — Fold and sanitisation details

- **Quote bypass (found by the post-plan squad, reproduced in memory against the static.ts:701-702 regexes).** Wrapped in display quotes, `/srv/o'brien/x`, `C:\data\O'Brien\x` and `\\srv\share\a'b` pass through `portableDiagnosticText` unchanged, because the `quotedPath` body excludes `'` and `"`, and the `unquotedPath` arm needs a `^`/space/`(`/`=` boundary that the leading display quote defeats. `/tmp/a"b/c` becomes `"[absolute path]"b/c"`, which leaks the tail. Apostrophes are routine in Windows profile directory names, so this breaks FR-005/SC-001 unless closed.
- **Display rule (BD-4/FR-005; PD-14, operator DM-01MA76HMFMMX6GTEPDGYS8SCW5).** Step 1, a prefix check first on the **raw** value: `/^(?:\/(?!\/)|[A-Za-z]:[\\/]|\\\\)/u` (POSIX `/` but not `//`, drive letter, backslash UNC: the helper's own three prefixes). On a match, return the literal `"[absolute path]"`, the helper's own token. Step 2, otherwise: replace each run of control characters `[\u0000-\u001f\u007f-\u009f]+` in the value with one space (repo-run.ts:34-35 convention), wrap the result in double quotes and pass it through the unchanged `portableDiagnosticText(text, () => undefined)`. Relative values, including ones with quotes (`./it's` ⇒ `"./it's"`), are echoed as written. The `unquotedPath` arm still folds a multi-segment absolute substring inside a relative value (for example `x /srv/app/y`), which errs on the safe side. FR-005's "no new redaction mechanism" is read as "no new folding rule": the predicate only classifies, and the #210 helper is untouched.
- **Options rejected for the quote bypass.** Neutralising quotes before the helper (quotes become spaces) keeps strictly to the helper but changes relative values that contain a quote (`./it's` ⇒ `"./it s"`), which breaks "echoed as written" (US2-AC1). Accepting the residual leaves FR-005 false for apostrophe paths. Folding before the quote wrap does not work either: the unquoted arm stops at `'` and leaks the tail.
- **Not applied: `reportTextRedactor([])`.** It scrubs endpoint and credential values read from the environment (privacy.ts:52-59), so output would depend on env vars (NFR-001), and FR-005 does not ask for it ("no new redaction mechanism"). Manifest path values are not credentials.
- **Known residuals (PD-13).** All are the operator's own literal, never a resolved private path, and each is pinned in the `displayManifestPath` unit test:
  - `quotedPath` excludes a leading `//` (`\/(?!\/)`), and the PD-14 prefix check excludes it too, so a POSIX `//host/x` value is echoed as written (operator decision DM-01MA74NMRGR1B3CH98V19TB2GJ).
  - `\rooted\x` (Windows drive-relative, one backslash) is echoed.
  - A leading-space single-segment value `" /srv"` is echoed. It is relative for `path.resolve` too.
  - A relative value that embeds an absolute tail with a quote, such as `./x /srv/o'b/y`, renders as `"./x [absolute path]'b/y"`: folded up to the quote.
- **Cross-platform byte identity (NFR-001).** The prefix check and the fold are textual, so `C:\nope` renders as `"[absolute path]"` on Linux too, where `isAbsolute` is false and the value resolves under the manifest directory. Both platforms print the same line for a given value and reason. The reason word is what the OS reports, and the planned fixtures use values that classify the same on both (absent, wrong kind, injected `EACCES`, and a NUL byte, for which Node throws the non-errno `ERR_INVALID_ARG_VALUE` before any OS call ⇒ `unreadable`).

## R4 — Validation placement (FR-012; R5-n4)

"Adapter pre-check" means a **pure, filesystem-free function exported by the adapter's `manifest.ts`** (`checkSkProfileManifestInput(raw: unknown): SkProfileManifest`), *called by the CLI* between `loadSkProfileManifest` and `resolveSkProfileManifestPaths`. It is not a step inside `adapter.run`.

Rationale:

- The adapter owns the `SkProfileManifest` contract.
- The check is unit-testable without the CLI.
- `resolveSkProfileManifestPaths` keeps its signature and behaviour (FR-007; it is called directly by tests/report/binding-static-sources.test.ts and tests/skprofile/fixtures.test.ts).
- Repo-mode input checks are untouched (FR-011). Repo mode dispatches valid captured manifests through `doSkProfileRun` (repo-dispatch.ts:58-67), so it gets the same native-stage messages; its own `Repository input …` lines do not change.

Alternatives rejected:

- Inline in `doSkProfileRun`: index.ts is 3,500 lines, and this would put manifest knowledge in the CLI.
- Inside `resolveSkProfileManifestPaths`: this changes an exported function that FR-007 pins.
- Inside `adapter.run`: too late, because resolution has already thrown, and FR-012 requires validation before resolve.

## R5 — Unreadable injection (FR-004 SHOULD)

`references.ts` imports `readdirSync`/`statSync` from `node:fs` (references.ts:23). vitest's `vi.mock("node:fs", async (importOriginal) => ({ ...(await importOriginal()), readdirSync: … }))` in a **dedicated test file** (vi.mock is hoisted and file-scoped; one file for the adapter level, one for the CLI level) can make `readdirSync` throw an `EACCES` errno error for a path whose `basename` is `directives`. State the factory needs (armed flag, hit counter) lives in `vi.hoisted`, as in tests/unit/invariants.test.ts:81-87, because the factory runs before module-scope variables exist. This works the same on Windows and Linux and needs no chmod or root. The existing chmod test (references.test.ts:160-179) stays as the optional POSIX cover.

## R6 — Supply chain

No new dependency. `package.json` and `pnpm-lock.yaml` are unchanged. Every API used (`node:fs`, `node:path`, `yaml`, vitest `vi.mock`, `tsx` for subprocess tests) is already in the tree.
