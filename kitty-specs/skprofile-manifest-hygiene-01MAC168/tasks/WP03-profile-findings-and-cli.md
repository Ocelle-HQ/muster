---

work_package_id: WP03

title: Profile findings, run orchestration, CLI rendering

dependencies:

- WP02

requirement_refs:

- FR-005

- FR-006

- FR-007

- FR-008

- FR-010

- FR-011

- FR-012

- FR-013

- FR-015

- FR-016

- FR-017

- FR-018

- NFR-001

- NFR-002

planning_base_branch: fix/241-skprofile-manifest-hygiene

merge_target_branch: fix/241-skprofile-manifest-hygiene

branch_strategy: Planning artifacts for this mission were generated on fix/241-skprofile-manifest-hygiene. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into fix/241-skprofile-manifest-hygiene unless the human explicitly redirects the landing branch.

subtasks:

- T012

- T013

- T014

- T015

- T016

- T017

- T018

history: []

agent_profile: implementer-ivan

authoritative_surface: src/cli/skprofile-diagnostics.ts

create_intent:

- tests/skprofile/profile-findings.test.ts

- tests/skprofile/hygiene-cli.test.ts

execution_mode: code_change

model: opus

owned_files:

- src/adapters/spec-kitty-profile/profile.ts

- src/adapters/spec-kitty-profile/index.ts

- src/cli/skprofile-diagnostics.ts

- src/cli/index.ts

- docs/rubric/a2a-card-input.md

- tests/report/fixtures/legacy-expected.json

- tests/report/legacy-matrix.json

- tests/skprofile/profile-findings.test.ts

- tests/skprofile/cli.test.ts

- tests/skprofile/hygiene-cli.test.ts

- tests/repo/run.test.ts

role: implementer

tags: []

tracker_refs: []

---

## Do This First: Load Agent Profile

Load your profile before anything else: `/spk-doctrine-profile-load implementer-ivan` (legacy alias `/ad-hoc-profile-load implementer-ivan`). Then continue.

# WP03 — Profile findings, run orchestration, CLI rendering

## Objective

Close the remaining leaks and false passes end to end: profile findings F1-F3 show the profile file as written (FR-012), `adapter.run` re-checks its input and stops a zero-profile PASS (PD-15, FR-015), as-written values reach findings through `RunOptions` (PD-7), and the CLI renders every typed error from WP01/WP02 per contract, with one pathless fallback line for anything else (FR-013). Re-pin the legacy corpus once, pin the C-003 repo-mode changes, and prove SC-001..SC-003.

## Read first (do not copy)

- `kitty-specs/skprofile-manifest-hygiene-01MAC168/contracts/diagnostics.md` (all of it; §1 stream contract, §2 *shown* sources, §3 order after the shape check, §4 F1-F3, §5). **Normative for every string.**

- `…/data-model.md` §4, §5 (profile/index rows), §6 (flow).

- `…/plan.md` PD-4, PD-6, PD-7, PD-8, PD-10, PD-12, PD-13, PD-14, PD-15, PD-16 (`--help` part), "WP03".

- `…/spec.md` FR-005..FR-018, NFR-001, NFR-002, SC-001..SC-003, C-001, C-003, BD-6, BD-9, BD-11, BD-12, and the baseline table.

- `…/quickstart.md` §1 (repro rows), §3 (Linux-only), §4 (leak proof).

- Code: `src/adapters/spec-kitty-profile/index.ts` (`RunOptions` :48, YAML re-read :77, `run`, `collectFindings`), `profile.ts` (`loadAgentProfile` :157-159), `src/cli/skprofile-diagnostics.ts`, `src/cli/index.ts` (L432, `doSkProfileRun` JSDoc ~L2846 and body L2863-2895, `--help` ~L3388, `exitCode = 2;` L3549), `src/cli/report/writer.ts:83-91`, `src/cli/repo-dispatch.ts:57-67`, `tests/skprofile/leak-helper.ts`, `tests/skprofile/input-diagnostics-process.test.ts` (subprocess pattern).

## Hard rules

1. Touch only `owned_files`. Never edit `input-errors.ts`, `references.ts`, `projection.ts`, `manifest.ts`, `schema.ts`, `leak-helper.ts`, `boundary-guard.test.ts` (stop and report on a needed change).

2. No adapter import from `src/cli` (the display function arrives as a value in `RunOptions`); no `src/core` change (NFR-002).

3. `src/cli/index.ts`: no line added above the `doSkProfileRun` JSDoc; new imports go into the existing `./skprofile-diagnostics.js` import statement; L432 edited in place (PD-6, PD-13).

4. FR-013 fallback never prints the error message and does not use `portableDiagnosticText`; token per contract L16.

5. `tests/repo/run.test.ts` append only; legacy files: only the `skprofile-fail` rows and revision fields (PD-12); no other of the 76 rows may move.

6. Never commit, merge, checkout, stash, reset or push; no GitHub writes. Delete every scratch copy, probe directory and WSL clone when its run ends (check for junctions/symlinks first). No personal path in the WP log.

7. `H` = `bash ~/.claude/skills/ocelle-implement/scripts/heavy.sh npx -y pnpm@10.27.0`. One heavy job at a time.

8. Absolute-path plants in tests use `/srv/x`, `C:\x` or `\\srv\share\x`, never `/home/<name>/` or a `Users` path (`keycheck.sh` refuses them). A test that relies on `assertNoPathLeak` plants a path under its own temp directory; a literal plant is asserted by exact text.

## Subtasks

### T012 — Red tests first

Before touching `src`, write and run, recording per-describe red counts and why each fails:

- `profile-findings.test.ts` (adapter level): F1-F3 text for relative and absolute `profilesDir` and a control character in a file name; F3 with and without a position (alias-count `ReferenceError`); F2 via `vi.mock("node:fs/promises")` (`readFile`) EACCES, asserting the mock was hit, and a directory profile; FR-015 (empty dir, subfolders only, only `*.agent.yml`; warning-only run stopped; unknown `profileId` wins; no test for an exit-1 run with zero profiles: no check can produce an error finding without a profile, so PD-10's `&& ok` is defensive); `run()` throws the typed shape error for a bad raw manifest (PD-15); `run()` on the resolved example is PASS; library default display folds absolute paths (BD-12); no YAML warning for a `!foo` tag in a profile.

- `hygiene-cli.test.ts` (in-process `runCli`, plus one subprocess case): every spec baseline row with a defect, asserting the exact contract line, exit code, empty stdout, same with `--json`, `--report` writes the stopped report and no PASS report; L10/L11 by relative and absolute argument (BD-6); L13-L15 with echoed values; L14 (`case.id`) and L15 (`case.id` and `profileId`) each with an absolute value and a value containing a newline, asserting the exact single line; L16 for an injected unexpected error (exact line, `assertNoPathLeak`, no message text); the PD-6 directory manifest outside cwd with `--report` gives exactly one stderr line; one projection case with an absolute `output_path` under the test's temp directory run with `--report`, asserting exactly `"[absolute path]"` and `assertNoPathLeak` on stdout and the report; for one F1 and one F5 case, the report finding message equals the stdout message; the SC-001 sweep from a temp cwd whose name holds a space and an apostrophe, `assertNoPathLeak` separately on stdout, stderr and the report file; for `--json` stdout and the report file, call `assertNoPathLeak` on `text.replace(/\\\\/g, "\\")` as well (JSON doubles Windows backslashes).

- `tests/repo/run.test.ts` (append): blank id → exit 2; zero profiles → exit 2; `[{}]` → exit 2 with no `report publication failed` (PD-14).

### T013 — `profile.ts`

`parseError` becomes a pathless reason: `profileReadProblem(classifyFsError(e, "file"))` on read failure, `parseProblem(yamlErrorPosition(e))` on parse failure (PD-8). It stays the `!== undefined` sentinel. `logLevel: "error"`.

### T014 — Adapter `index.ts`

`RunOptions { written?, displayPath? }` (PD-7). `run()`: `checkSkProfileManifestInput(manifest)` first; build labels with `profileFileLabel(written.profilesDir, basename(file), displayPath)`; F1 passes the label to the schema closure, F2/F3 join `<label> <parseError>`; pass `{ path, shown }` to `checkReferences` and `displayPath` to `checkProjectionDrift`; FR-015 last: `profiles.length === 0 && ok` → `SkProfileNoProfilesError` (PD-10). `logLevel: "error"` on the re-read. Defaults: `written` = the run manifest's own values, `displayPath` = `defaultDisplayPath`.

### T015 — CLI rendering and wiring

`skprofile-diagnostics.ts`: delete the helper copies WP01 moved and rebuild `displayManifestPath` on `defaultDisplayPath` with identical output (its unit block stays green); `describeSkProfileRunFailure` returns a string for every error: L7 (both optional fields), L8, L9, L10/L11 (from the argument as typed), L12, L13-L15 (`echoManifestValue`), else L16. `src/cli/index.ts`: `doSkProfileRun` passes `{ written: input, displayPath: displayManifestPath }`, renders a `SkProfileManifestFileError` per L10/L11 without the doubled prefix, has no `?? …` fallback at the call site; update its JSDoc; L432 per PD-6; `--help` exit text names `schemaSha`, `cases`, both optional path fields and the exit codes per PD-16 (no history).

### T016 — Pin flips and legacy re-pin

`cli.test.ts:122` → exact L8 line with the path as written; `cli.test.ts:209` extended for the PD-16 help text. Show each red first. Legacy corpus per PD-12: re-pin only the `skprofile-fail` `human`/`json` to `"./broken/<name>.agent.yaml": …` (hand-written, no path token) and set `revision`/`productRevision` to `skprofile-manifest-hygiene-01MAC168`, as in commit 7295b08.

### T017 — Citations and built-CLI repro

`node scripts/check-rubric-citations.mjs` must exit 0; if the net line count of your `src/cli/index.ts` edits is not zero, re-point `src/cli/index.ts:3549` in `docs/rubric/a2a-card-input.md:93` to the new line of `exitCode = 2;`. If `docs/rubric/recorded-gaps.md` would need a change, stop and report. Then `H build` and run every quickstart §1 row against `dist/cli/index.js` from a scratch copy of `examples/skprofile/` (outside the repo, deleted afterwards); paste the lines into the WP log with paths written as `<tmp>`.

### T018 — Gate (Windows and Linux)

Windows: `H vitest run tests/skprofile tests/report tests/repo tests/scripts`; `H typecheck`; `H typecheck:tests`; no failure beyond the WP01 T001 baseline. Linux (WSL one-script recipe, given in your dispatch brief: clone the mission clone (the repository that holds `.worktrees/`, not the lane worktree, whose `.git` points at a Windows path) through `/mnt/c`, check out the lane branch, apply the lane's `git diff HEAD`, copy each file from the lane's `git ls-files -o --exclude-standard`; never the remote; the vitest output must list `profile-findings.test.ts` and `hygiene-cli.test.ts`; delete the clone afterwards): `vitest run tests/report/legacy-compatibility.test.ts tests/repo tests/skprofile`, green, and no legacy row other than `skprofile-fail` changed. FR-011 proof: `fixtures.test.ts`, the example `run()` PASS, `tests/repo/dispatch.test.ts:58`, and the built-CLI example PASS / 0 findings / exit 0.

## Definition of Done

- [ ] Every contract line L1-L16 and finding F1-F8 reachable from the CLI is asserted verbatim at CLI level; SC-001 sweep passes with the space-and-apostrophe cwd.

- [ ] Red-first evidence in the WP log for T012 and both pin flips; quickstart §1 output and the Linux run recorded.

- [ ] No adapter → `src/cli` import; boundary guard green unchanged; citation checker exits 0.

- [ ] Only owned files changed; only the `skprofile-fail` legacy rows moved.

## Reviewer guidance

Re-run both gates (Linux included). Inject an unknown error and confirm one line with at most a token. Confirm absolute `profilesDir` shows `[absolute path]/<name>`, the manifest line uses the argument as typed, FR-015 fires only on a PASS, repo-mode pins match C-003, and `git diff` on `src/cli/index.ts` adds no line above the `doSkProfileRun` JSDoc.

## Activity Log

- WP03 implemented in the lane (implementer-ivan, profile loaded). Not committed. `pnpm install --frozen-lockfile` created `node_modules` in the lane; `pnpm build` created `dist/` (untracked).
  - Files (all owned, no out-of-map edit): `src/adapters/spec-kitty-profile/profile.ts`, `src/adapters/spec-kitty-profile/index.ts`, `src/cli/skprofile-diagnostics.ts`, `src/cli/index.ts`, `tests/report/fixtures/legacy-expected.json`, `tests/report/legacy-matrix.json`, `tests/skprofile/cli.test.ts`, `tests/repo/run.test.ts` (append only); new `tests/skprofile/profile-findings.test.ts`, `tests/skprofile/hygiene-cli.test.ts`. `docs/rubric/a2a-card-input.md` not changed: the `src/cli/index.ts` edits are line-neutral (18 added, 18 removed), `exitCode = 2;` is still L3549; no line added above the `doSkProfileRun` JSDoc (hunks at L171 in place, L432 in place, JSDoc/body from L2853, `--help` at L3385).
  - Red first (T012), new tests run with the four src files at lane HEAD: 43 failed / 39 passed / 1 skipped (83).
    - `profile-findings.test.ts` (17 red): F1 labels 4 (absolute path instead of the written label); F2/F3 5 (raw `EACCES`/`EISDIR` text, absolute path or parser text in the message, alias error without label); FR-015 4 (no throw, PASS); library 3 (`run()` accepts a missing `schemaSha` and fails later with the value error; default display and an explicit `displayPath` not used for labels); FR-017 1 (`emitWarning` called twice for `!foo`). Green on entry: unknown `profileId` wins, example PASS, and the `cases` rows of the PD-15 loop (WP01's `validateManifest` already rejects them).
    - `hygiene-cli.test.ts` (26 red): L8 2 (generic run-failed prefix); L13-L15 echo 6 (raw absolute value and newline echoed); L12 3 (exit 0, PASS); L10/L11 4 (doubled prefix, pathless library text; PD-6: `could not write report: EISDIR` second line and no report); L16 5 (message and path printed); F1-F4 5 (absolute path on stdout, raw `EISDIR`, F4 shown as `"[absolute path]"` for a relative value); FR-017 1. Green on entry (WP01/WP02 delivered): every L1-L7 row, L9, unknown schemaSha with a plain value, F5-F7 (projection), SC-003 example, subprocess `[{}]`.
    - `tests/repo/run.test.ts` appended pins: zero profiles red (exit 0, expected 2); blank id and `[{}]` already exit 2 at lane HEAD through WP01's shape check (they were exit 0 / `report publication failed` at 415bda9, research R5).
    - Pin flips: `cli.test.ts:122` red (`spec-kitty-profile adapter run failed: …` instead of the exact L8 line `… path "./bad-projection-manifest.json" could not be parsed as JSON`; the test now writes the projection path relative); `cli.test.ts:209` red (help text lacks `schemaSha`). Legacy: on Linux with the lane's src and the old pins, `legacy-compatibility.test.ts` fails at `skprofile-fail.human stdout bytes`.
  - Gate (Windows): `vitest run tests/skprofile tests/report tests/repo tests/scripts`: 53 failed / 1244 passed / 3 skipped (1300); the 53 are exactly the WP01 T001 baseline by file and title (none new, none in `tests/skprofile`). `tests/skprofile` alone: 20 files, 668 passed / 3 skipped. `typecheck` 0, `typecheck:tests` 0, `node scripts/check-rubric-citations.mjs` exit 0 ("all citations resolve").
  - Gate (Linux, WSL, Node v22.24.0 tarball SHA256-verified, pnpm 10.27.0, fresh clone of the mission repo at lane HEAD c5536d5 plus the lane's 8 modified and 2 untracked files; clone deleted): `vitest run tests/report/legacy-compatibility.test.ts tests/repo tests/skprofile`: 62 files, 1216 passed / 1 skipped / 0 failed; `profile-findings.test.ts` 21/21, `hygiene-cli.test.ts` 62/62, `legacy-compatibility.test.ts` 1/1, `fixtures.test.ts` 9/9, `tests/repo/run.test.ts` 22/22 (3 new #241 pins), `dispatch.test.ts` 26/26 (skprofile row passed). Built `dist/cli/index.js skprofile run examples/skprofile/manifest.yaml --json`: ok true, 0 findings, exit 0 (FR-011, SC-003). Legacy: only the `skprofile-fail` human/json rows (2 + 4 label replacements, hand-written, no path token) plus `productRevision`/`revision` = `skprofile-manifest-hygiene-01MAC168` changed; a JSON parse diff confirms no other row moved.
  - Quickstart §1 (built CLI, scratch copy of `examples/skprofile` under `<tmp>`, run from inside it, deleted afterwards):
    - `cases: [{}]` → `muster: spec-kitty-profile manifest: field "cases[0].id" must be a non-blank string (found: missing)`, exit 2
    - `cases: []` → `… field "cases" must be a non-empty list (found: empty list)`, exit 2
    - `schemaSha: 5` → `… field "schemaSha" must be a non-blank string (found: number)`, exit 2
    - `activationConfigPath:` → `… field "activationConfigPath" must be a non-empty path string (found: null)`, exit 2
    - `activationConfigPath: ./act.yaml` with `x: [a` → `… field "activationConfigPath" path "./act.yaml" could not be parsed as YAML (line 2, column 1)`, exit 2
    - same with `foo: 1` → PASS, `[warning] (manifest) activationConfigPath: activation config "./act.yaml" exposes neither activated_directives nor activated_tactics`, exit 0
    - `profilesDir: ./empty` → `… field "profilesDir" path "./empty" directly contains no *.agent.yaml profile`, exit 2
    - `bogus: 1` in architect → `[error] architect (root): "./profiles/architect.agent.yaml": must NOT have additional properties`, exit 1
    - `skprofile run nope.yaml` → `muster: cannot read spec-kitty-profile manifest: path "nope.yaml" is unavailable: does not exist`, exit 2
    - directory manifest outside cwd, `--report rep` → one line `muster: cannot read spec-kitty-profile manifest: path "[absolute path]" is unavailable: is a directory, not a file`, exit 2, stopped report `rep/skprofile-skprofile-run-<digest>.json` written
    - untouched → `spec-kitty-profile: PASS — spec-kitty-profile adapter: 0 error finding(s) across 2 profile(s)`, exit 0
  - Interpretations: `describeSkProfileManifestFailure(error, manifestPath)` is a new export in `skprofile-diagnostics.ts` for L10/L11 (imported on the existing import line); a non-`SkProfileManifestFileError` there (unreachable today) gets the L16 line. `describeSkProfileRunFailure` renders `SkProfileManifestInputError` as its message (L1-L6 raised inside `run()`). When `RunOptions.written` omits `activationConfigPath`, F4 shows the run manifest's value through `displayPath`. The FR-017 CLI test spies on `process.emitWarning` (yaml's warning channel). SC-001 sweep: every hygiene-cli run uses a cwd named `it's a dir-…` and checks stdout, stderr and the report file separately, each also with JSON's doubled backslashes undone.
