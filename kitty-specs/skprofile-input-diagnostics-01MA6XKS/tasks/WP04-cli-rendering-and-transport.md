---
work_package_id: WP04
title: CLI rendering and transport — fold, renderer, doSkProfileRun wiring, in-process matrix (IC-03)
dependencies:
- WP01
- WP02
requirement_refs:
- FR-001
- FR-002
- FR-003
- FR-004
- FR-005
- FR-006
- FR-008
- FR-010
- FR-012
- NFR-001
planning_base_branch: fix/236-skprofile-input-diagnostics
merge_target_branch: fix/236-skprofile-input-diagnostics
branch_strategy: Planning artifacts for this mission were generated on fix/236-skprofile-input-diagnostics. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into fix/236-skprofile-input-diagnostics unless the human explicitly redirects the landing branch.
subtasks:
- T018
- T019
- T020
- T021
- T022
- T023
history: []
agent_profile: implementer-ivan
role: implementer
agent: claude
model: opus
authoritative_surface: src/cli/
execution_mode: code_change
owned_files:
- src/cli/skprofile-diagnostics.ts
- src/cli/index.ts
- tests/skprofile/input-diagnostics-cli.test.ts
- tests/skprofile/unreadable-cli.test.ts
- tests/skprofile/leak-helper.ts
create_intent:
- src/cli/skprofile-diagnostics.ts
- tests/skprofile/input-diagnostics-cli.test.ts
- tests/skprofile/unreadable-cli.test.ts
- tests/skprofile/leak-helper.ts
tags: []
---

## ⚡ Do This First: Load Agent Profile

Before reading anything else, load your assigned profile with `/ad-hoc-profile-load implementer-ivan`, then continue.

# WP04 — CLI rendering and transport (IC-03, wiring)

## Objective

Wire the WP01 pre-check and the WP02 typed errors into `doSkProfileRun`, render them from the **validated pre-resolution manifest value** with the absolute-path fold, and keep the #228 stream contract: **stdout empty, one `muster: <message>` stderr line, exit 2**, identical with and without `--json`. Prove it in-process.

## Context

- `plan.md` PD-3 (fold at the CLI boundary), **PD-5 (the exact `doSkProfileRun` shape)**, PD-9 (Linux-checkable equivalents, leak helper), **PD-13 and PD-14 (the prefix check and residuals)**, and the IC-03 block (plants).
- `contracts/diagnostics.md` (templates, `<shown>` rules, residuals incl. `C:foo`, bare `C:`, embedded multi-segment tail, leading-space-plus-quote) and `data-model.md` §3.
- `src/cli/index.ts`: `doSkProfileRun` ~L2842-2866 and its stale JSDoc L2830-2841; top-level handler ~L3516-3521 (`ExecutionError` → `muster: <msg>`, exit 2). `src/cli/report/static.ts:700` `portableDiagnosticText` — **read-only**, reused unchanged.
- Spec: FR-001, FR-002, FR-003, FR-004, FR-005, FR-006, FR-008, FR-010, FR-012, NFR-001, BD-4, C-005.

## Hard rules

1. `static.ts`, `repo-inputs.ts`, `repo-run.ts` stay untouched (FR-011). No new redaction rule: the prefix predicate only classifies; the token is the helper's own `[absolute path]`.
2. Render **only from the validated pre-resolution input**, never from `resolveSkProfileManifestPaths` output. `describeSkProfileRunFailure(error, input)` takes the input only.
3. Do not apply `reportTextRedactor` (env-dependent; research R3).
4. In `src/cli/index.ts` edit only `doSkProfileRun`, its imports and its JSDoc (`L2830-2866` plus the import lines it needs). The `--help` line belongs to WP06.
5. No JSON error object, no new exit code. Agents never commit; delete scratch copies.

## Subtasks

### T018 — `src/cli/skprofile-diagnostics.ts`

- `isAbsoluteManifestValue = /^(?:\/(?!\/)|[A-Za-z]:[\\/]|\\\\)/u` on the raw value.
- `displayManifestPath(value)`: absolute → exactly `"[absolute path]"` (with the quotes), whatever else the value holds, quotes included. Otherwise replace each run of `[\u0000-\u001f\u007f-\u009f]+` with one space, wrap in `"…"`, pass through `portableDiagnosticText(text, () => undefined)`.
- `describeSkProfileRunFailure(error, input)`: for `SkProfilePathUnavailableError` re-render `unavailableMessage(error.field, error.reason, displayManifestPath(input[error.field]))`; for `SkProfileSchemaDigestError` re-render `digestMismatchMessage(error.digest, error.schemaSha, displayManifestPath(input.schemaPath))`; anything else → `undefined` (falls through to the generic line).

### T019 — Unit test for `displayManifestPath`

Characterisation of the pure function written in T018, not red-first, but its plants must be shown to bite. Put the cases in a `describe("displayManifestPath")` block at the top of `tests/skprofile/input-diagnostics-cli.test.ts` (no new test file: WP04 owns no other). Before keeping T018's fold, run the PD-14 quote plants once against a throwaway naive version (`portableDiagnosticText('"' + value + '"', () => undefined)` with no prefix check) and record in the WP log which plants fail there; each must pass with the prefix check. Pure, every platform. Each of these gives exactly `"[absolute path]"`: `/nope`, `C:/x`, `C:\x`, `\\srv\share\x`, POSIX `/srv/o'brien/x` and `/tmp/a"b/c`, drive `C:\data\O'Brien\x` and `C:\data\a"b`, UNC `\\srv\share\a'b` and `\\srv\sh\a"b`. Relative values are echoed: `./nope`, `./it's` ⇒ `"./it's"`, `./a"b` ⇒ `"./a"b"`, `" ./doctrine"` keeps its leading space. Control characters: `a\nb\tc` ⇒ one space per run, single line. **Residual pins (accepted, PD-13 and R5-n1/n2/n3)**: `//host/x` ⇒ `"//host/x"`, `\rooted\x` ⇒ `"\rooted\x"`, `C:foo` and bare `C:` echoed as written, `" /srv"` ⇒ `" /srv"`, `./x /srv/o'b/y` ⇒ `"./x [absolute path]'b/y"`, `x /srv/app/y` ⇒ `"x [absolute path]"`, and the leading-space-plus-quote value `" /srv/o'brien/x"` ⇒ `" [absolute path]'brien/x"` (derived from `portableDiagnosticText` at the base; if the observed output differs, stop and report rather than pin another literal), each residual with a comment saying it is accepted. These pins state the *general* rule: operator-typed relative-looking values are echoed except where the helper folds an absolute tail.

### T020 — `doSkProfileRun` wiring

**Start T020 only after T021's leak helper and matrix (and T022's file) exist and their red counts are in the WP log.** Work order: T018, then T019 (green, characterisation), then T021 and T022 (red against the unchanged `doSkProfileRun`), then T020, then everything green. The matrix file must not import `describeSkProfileRunFailure`, so it runs against the unchanged `doSkProfileRun`. Implement PD-5 exactly: load (unchanged `cannot read spec-kitty-profile manifest:` wrapper) → `checkSkProfileManifestInput` (catch `SkProfileManifestInputError` → `ExecutionError(error.message)`, rethrow anything else) → `resolveSkProfileManifestPaths(input, dirname(absManifestPath))` → `adapter.run` with the catch rendering `describeSkProfileRunFailure(error, input) ?? \`spec-kitty-profile adapter run failed: ${errorMessage(error)}\``. Fix the stale "structurally missing" JSDoc to describe the new behaviour; its exit-2 clause uses the same words as the `--help` line (WP06 T029): "or a required path field (profilesDir, schemaPath, doctrineRoot) is missing, invalid or unavailable". Output for every valid input stays byte-identical (C-002).

### T021 — Leak helper and the in-process matrix

`tests/skprofile/leak-helper.ts`: build needles from `tmpdir()`, `process.cwd()`, `os.homedir()` and the test's own `mkdtemp` manifest directory, each raw and `/`-normalised; drop needles shorter than 3 characters or equal to `/`; de-duplicate; compare case-insensitively on win32. Add `realpathSync.native(dir)` of each directory when it differs (optional hardening: throw if the needle list is empty or lacks the caller's manifest directory). **Guard the guard**: a test that the helper flags a synthetic line containing the `mkdtemp` directory, and a second line containing its realpath form.
`tests/skprofile/input-diagnostics-cli.test.ts` (in-process `runCli`, copies of `examples/skprofile` in `mkdtemp` dirs, removed in `finally`/`afterEach`). Write every YAML-case manifest with `stringify` from `yaml` (block style; it escapes backslashes, quotes, NUL and control characters correctly) and only the SC-005 JSON case with `JSON.stringify` of the same parsed object, so the pair stays two formats. Never hand-write YAML text for values with backslashes, quotes, NUL or control characters. Once per special value, assert the parsed value first (`expect(parseYaml(text).doctrineRoot).toBe(value)`), so a mis-escape fails loudly:

- Every FR-001 value × `doctrineRoot`/`profilesDir`/`schemaPath` (SC-001, SC-002 both phrases), plus root documents (empty, scalar, list) and a **JSON manifest** with omitted `doctrineRoot` (SC-005, same line as YAML).
- Unavailable: `./nope` echoed; `" ./doctrine"` echoed with its space; absolute temp path ⇒ `"[absolute path]"`; `C:\nope` ⇒ `"[absolute path]"` on every platform; `\\srv\share\nope` ⇒ `"[absolute path]"` under `it.skipIf(process.platform === "win32")` (a real UNC on Windows would attempt an SMB lookup); `doctrineRoot: "/srv/o'brien/nope"` ⇒ `path "[absolute path]" is unavailable`; a wrong-kind case per field; the digest-mismatch case.
- `\n`/`\t` in a value ⇒ a single stderr line (one `\n` at the end); `"a\u0000b"` ⇒ `path "a b" is unavailable: cannot be read`.
- every case, with and without `--json`: `stdout === ""` and exit 2; the `--json` stderr is byte-equal to the non-JSON run (SC-003); two runs give byte-identical stderr (NFR-001); every case runs the leak helper and asserts no `unexpected error`, `TypeError`, `ENOENT`, `EISDIR`, `ENOTDIR`, `EACCES` token.
- Red-first: run the matrix against the CLI **as it stands after WP02** (before T020) and record the red counts in the WP log (`unexpected error`/`TypeError` for shapes, exit 1/0 for blank values, wrong `<shown>`, and the doubled `adapter run failed:` prefix).

### T022 — Injected EACCES at the CLI level [P]

`tests/skprofile/unreadable-cli.test.ts`: own file-scoped `vi.mock("node:fs")` exactly per PD-8; in-process `runCli` over `examples/skprofile` read in place; assert `inject.hits > 0`, the CLI line `…field "doctrineRoot" path "<shown>" is unavailable: cannot be read`, exit 2, and a disarmed control run exits 0.

### T023 — Unchanged behaviour and the labelled residual

Missing manifest still `cannot read spec-kitty-profile manifest:`; invalid projection JSON still `adapter run failed:` (cli.test.ts:98-122 stay green, untouched). Optional, labelled "residual (BD-5/C-001); a deferred follow-up flips this": `activationConfigPath: 42` ⇒ stderr starts with `muster: unexpected error:`, exit 2 — assert only the prefix and the exit code, never the TypeError text.

## Definition of Done

- [ ] Matrix, unit and injected tests green; red counts recorded before T020.
- [ ] Every INVALID/UNAVAILABLE/DIGEST line matches `contracts/diagnostics.md` exactly; stdout empty, exit 2, `--json` byte-equal.
- [ ] Whole `tests/skprofile` directory green, apart from failures listed as pre-existing in WP01's T001 baseline; the existing `tests/repo/run.test.ts` and `tests/repo/dispatch.test.ts` cases green, apart from failures that also fail on the untouched base (run both files once before editing and list them in the WP log). WP03's pins are not in lane-d; they are re-run at the WP06 gate (T030), after `claim.sh WP06` has merged lane-c.
- [ ] `pnpm typecheck` and `pnpm typecheck:tests` clean; only owned files changed; `static.ts` untouched.

## Reviewer guidance

Check the call order against PD-5, that nothing is rendered from resolver output, that quote-bearing absolute values fold, and that the residual pins are labelled as accepted. Re-run the matrix.

## Activity Log

### WP04 implementation (implementer, claude)

Files changed (lane-d worktree, uncommitted, all owned): `src/cli/skprofile-diagnostics.ts` (new), `src/cli/index.ts` (three import lines; the `doSkProfileRun` JSDoc exit-2 clause; the `doSkProfileRun` body: pre-check try/catch and the run-failure render; 5 hunks, all in L164-171 and L2838-2875; the `--help` string is untouched), `tests/skprofile/leak-helper.ts` (new), `tests/skprofile/input-diagnostics-cli.test.ts` (new), `tests/skprofile/unreadable-cli.test.ts` (new). No out-of-map edit. `static.ts`, `repo-inputs.ts`, `repo-run.ts`, package.json and the lockfile untouched. All files LF.

Pre-edit baseline (Windows, lane-d, before any index.ts edit): `vitest run tests/skprofile tests/repo/run.test.ts tests/repo/dispatch.test.ts` (new files excluded) = 14 files, 279 passed, 1 skipped, 3 failed. The 3 failures are in `tests/repo/run.test.ts` on the untouched base (Windows path baseline): "refuses report output aliases and paths inside a checked directory before dispatch", "rejects output under an enumerated manifest directory, including an invalid input directory", "names the given absolute config path verbatim on the run-action stderr line". `tests/skprofile` alone was 12 files, 239 passed, 1 skipped (WP02's count). `tests/repo/dispatch.test.ts` green.

T019 (characterisation, green): every literal in the WP's list was first observed by a throwaway probe of `displayManifestPath` (deleted); all matched the WP, including the leading-space-plus-quote residual `" /srv/o'brien/x"` => `" [absolute path]'brien/x"`, so no stop was needed. Plant check against a throwaway naive fold (`portableDiagnosticText('"' + value + '"', () => undefined)`, no prefix check, no control-char replacement; swapped in, run, restored from a scratch copy): 7 failed / 16 passed of the unit block. Failing on the naive fold: all 6 PD-14 quote plants (`/srv/o'brien/x` echoed in full, `/tmp/a"b/c` => `"[absolute path]"b/c"`, `C:\data\O'Brien\x` echoed in full, `C:\data\a"b` => `"[absolute path]"b"`, `\\srv\share\a'b` echoed in full, `\\srv\sh\a"b` => `"[absolute path]"b"`) and the control-character case. All pass with the prefix check.

Red-first (T021 + T022 run against the unchanged `doSkProfileRun`, WP01+WP02 code present, Windows): `vitest run tests/skprofile/input-diagnostics-cli.test.ts tests/skprofile/unreadable-cli.test.ts` = 2 files failed, 48 failed / 27 passed / 1 skipped (76). Per case (first failing assertion):
- INVALID shapes (omitted, null, number, boolean, list, mapping) x 3 fields = 18: `unexpected error` in stderr (raw TypeError path, exit 2 via the generic handler).
- Blank values: profilesDir `""` exit 0 (false PASS); doctrineRoot `""` exit 1 (FAIL report); schemaPath `""` and whitespace-only for all 3 fields: exit 2 with `spec-kitty-profile adapter run failed: ...` instead of the field line (4 cases). 6 cases.
- Root documents (empty file, null, number, boolean, string, list) = 6: `unexpected error`.
- JSON manifest (SC-005) = 1: `unexpected error`.
- Unavailable (./nope x 3 fields, `" ./doctrine"`, `C:\nope`, `/srv/o'brien/nope`, 3 wrong-kind, NUL, absolute temp path x 3 fields, newline/tab) = 14: the doubled `spec-kitty-profile adapter run failed: spec-kitty-profile manifest: field ... path is unavailable: ...` (no `<shown>`).
- Digest = 1: `spec-kitty-profile adapter run failed: schema digest mismatch: SHA-256 ...` (no `at <shown>`).
- unreadable-cli armed (human, --json) = 2: the doubled `adapter run failed:` prefix.
- Passing on the unchanged CLI by design (27): the 23 `displayManifestPath` unit cases, 2 leak-helper guard-the-guard tests, the disarmed control run (exit 0), the optional-field residual. Skipped (1): the UNC CLI case (`it.skipIf(win32)`).

Green (after T020, Windows): `vitest run tests/skprofile tests/repo/run.test.ts tests/repo/dispatch.test.ts` = 16 files, 354 passed, 2 skipped, 3 failed; the 3 failures are exactly the 3 pre-existing run.test.ts baseline failures above. `tests/skprofile` = 14 files, 314 passed, 2 skipped, 0 failed (239 + 75 new; skipped: the pre-existing one and the UNC CLI case). `pnpm typecheck` clean, `pnpm typecheck:tests` clean. cli.test.ts (incl. :98-122 missing manifest and invalid projection JSON, :124-144 absolute doctrineRoot) green and untouched.

Interpretations:
- `doSkProfileRun` follows PD-5 literally; `describeSkProfileRunFailure(error, input)` receives the validated pre-resolution `input`, never `manifest`. Non-`SkProfileManifestInputError` throws from the pre-check are rethrown unchanged.
- JSDoc exit-2 clause uses the WP06 words: "or a required path field (profilesDir, schemaPath, doctrineRoot) is missing, invalid or unavailable", plus one sentence on the pre-resolution rendering.
- Leak helper exports `leakNeedles`, `findPathLeak`, `assertNoPathLeak(text, dir | dirs)`, `RAW_ERROR_TOKENS` and `assertNoRawErrorText` for WP05. Needles: manifest dirs + `tmpdir()` + `cwd()` + `homedir()`, raw, `/`-normalised and `realpathSync.native` forms; < 3 chars and `/` dropped; de-duplicated; case-insensitive on win32; throws if the caller's manifest dir is missing from the needles. Its thrown messages never echo the checked text (it would contain the private path).
- Matrix: every case runs twice without and once with `--json` (exit 2, stdout empty, one `muster: ` line, no leak, no raw token; stderr byte-equal across the three). Extra plants beyond the WP list: absent and absolute-temp-path cases for profilesDir and schemaPath too (FR-008), whitespace value `" \t "`, root `null` document and boolean scalar. The newline/tab case asserts the line up to `is unavailable: ` only, because the reason for a control-character file name is OS-reported (it is `does not exist` on Windows here); the NUL case pins `cannot be read` exactly.
- `" ./doctrine"` is `does not exist` on Windows as on Linux (observed).
- T023: missing-manifest and invalid-projection pins are the existing cli.test.ts cases (untouched, green); the optional residual `activationConfigPath: 42` => `muster: unexpected error:` prefix + exit 2 is pinned and labelled "Residual (BD-5/C-001); a deferred follow-up flips this".
- Not run: the full suite (Windows baseline; WP06 runs the Linux gate) and the Linux-only UNC CLI case.

Scratch: probe script, red-run output (text and JSON) and the naive-fold backup, all `m54-wp04-` prefixed, deleted. No repo copies. The matrix's own `mkdtemp` copies are removed in `afterEach` (none left over). `node_modules` installed in the lane worktree with the frozen lockfile (gitignored).
