---

work_package_id: WP02

title: Optional files

dependencies:

- WP01

requirement_refs:

- FR-005

- FR-006

- FR-008

- FR-014

- FR-017

planning_base_branch: fix/241-skprofile-manifest-hygiene

merge_target_branch: fix/241-skprofile-manifest-hygiene

branch_strategy: Planning artifacts for this mission were generated on fix/241-skprofile-manifest-hygiene. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into fix/241-skprofile-manifest-hygiene unless the human explicitly redirects the landing branch.

subtasks:

- T007

- T008

- T009

- T010

- T011

history: []

agent_profile: implementer-ivan

authoritative_surface: src/adapters/spec-kitty-profile/references.ts

create_intent:

- tests/skprofile/optional-files.test.ts

execution_mode: code_change

model: sonnet

owned_files:

- src/adapters/spec-kitty-profile/references.ts

- src/adapters/spec-kitty-profile/projection.ts

- tests/skprofile/references.test.ts

- tests/skprofile/projection.test.ts

- tests/skprofile/optional-files.test.ts

role: implementer

tags: []

tracker_refs: []

---

## Do This First: Load Agent Profile

Load your profile before anything else: `/spk-doctrine-profile-load implementer-ivan` (legacy alias `/ad-hoc-profile-load implementer-ivan`). Then continue.

# WP02 — Optional files

## Objective

The activation config (`activationConfigPath`) and projection manifest (`projectionManifestPath`) fail with typed, field-named, path-free errors when unavailable or unparseable (FR-005, FR-006), their findings show paths as written (FR-008: F4, F5), and a projection entry whose `output_path` is empty, absent, a directory or unreadable becomes a `projection-output-missing` finding instead of an `EISDIR` crash (FR-014: F6-F8).

## Read first (do not copy)

- `kitty-specs/skprofile-manifest-hygiene-01MAC168/contracts/diagnostics.md` §3 L7, L8 and §4 F4-F8. **Normative for every string.**

- `…/data-model.md` §4 (`checkReferences`, `checkProjectionDrift`, `ProjectionEntry`) and §5 (references/projection rows).

- `…/plan.md` PD-5, PD-7 (the two adapter bullets for references/projection), PD-9, PD-11, PD-12 (projection rows), "WP02".

- `…/spec.md` FR-005, FR-006, FR-008, FR-014, FR-017, BD-4, BD-10.

- Code: `references.ts` (`loadActivationConfig`, parse :196, finding :340), `projection.ts` (`loadProjectionManifest` :113/:121, output check :179), `src/core/report/binding.ts:47-53` (`readReportInputSync`), WP01's `input-errors.ts`, and #236's `tests/skprofile/unreadable-adapter.test.ts` for the `vi.mock` pattern (that file mocks `readdirSync`; async reads need `node:fs/promises`).

## Hard rules

1. Touch only `owned_files`. Call WP01's helpers and classes; never edit `input-errors.ts` (stop and report if a template is missing or wrong).

2. `checkReferences` keeps accepting a plain `string` third argument; `written_output_path` stays optional; `checkProjectionDrift`'s `displayPath` defaults to `defaultDisplayPath`. Existing callers and test factories must compile unchanged.

3. YAML keeps only `linePos[0]` line/column; JSON keeps no parser detail (PD-5). `logLevel: "error"`, never `"silent"`.

4. Output read: one `readReportInputSync(entry.output_path, "checked-file")` in a `try`, hash those bytes; no `existsSync`, no second read (PD-9). Blank `written` → F6 with no read.

5. Never commit, merge, checkout, stash, reset or push; no GitHub writes. A red test in another WP's file: stop and report (`cli.test.ts:122` should stay green via the old fallback). Delete scratch copies after use (check junctions first). No personal path in the WP log.

6. Builds and tests only via `H` = `bash ~/.claude/skills/ocelle-implement/scripts/heavy.sh npx -y pnpm@10.27.0`, one heavy job at a time.

7. Absolute-path plants in tests use `/srv/x`, `C:\x` or `\\srv\share\x`, never `/home/<name>/` or a `Users` path (`keycheck.sh` refuses them). A test that relies on `assertNoPathLeak` plants a path under its own temp directory; a literal plant is asserted by exact text.

## Subtasks

### T007 — Red tests first

Before touching `src`: in `references.test.ts`, `projection.test.ts` and the new `optional-files.test.ts`, write cases for activation and projection-manifest missing/directory/NUL (L7 class and reason), bad activation YAML (`SkProfileFileParseError`, `format: "YAML"`, position, no path/code frame in the message), F4 with a relative and an absolute `{ path, shown }`, bad projection JSON (`format: "JSON"`, no position), F5 as written, F6 (`""`, absent key, non-string), F7 (`"."`, a directory), F8 via `vi.mock("node:fs")` (`readFileSync`), activation and projection-manifest EACCES via `vi.mock("node:fs/promises")` (`readFile`; both go through `readReportInput`, `src/core/report/binding.ts:74-81`), each injection asserting its mock was hit at least once; F5, F7 and F8 with an absolute written `output_path` under the test's own temp directory (computed at run time) show exactly `"[absolute path]"` and pass `assertNoPathLeak`; one `output_path` with a control character is cleaned; a custom `displayPath` passed in is the one applied; checking continues past a bad entry; `!foo` tag in the activation config emits no warning. Run and record per-describe red counts with the reason each fails.

### T008 — `references.ts`

Wrap the whole activation read: failure → `SkProfilePathUnavailableError("activationConfigPath", classifyFsError(e, "file"), { cause })`; parse failure → `SkProfileFileParseError("activationConfigPath", "YAML", yamlErrorPosition(e))`. `checkReferences` third parameter accepts `string | { path; shown }`; F4 uses `shown` (default `defaultDisplayPath(path)` for the string form). `logLevel: "error"` on the parse.

### T009 — Projection manifest read/parse

`loadProjectionManifest`: read failure → `SkProfilePathUnavailableError("projectionManifestPath", …)`; JSON failure → `SkProfileFileParseError("projectionManifestPath", "JSON")`. Flip `projection.test.ts:286` and `:292` per PD-12 (show each red first).

### T010 — Output check F5-F8

Loader always sets `written_output_path` (raw; `""` when absent or not a string). Check uses `written_output_path ?? output_path`, then rule 4. Classify a read failure with `classifyFsError(e, "file")`: `absent` → F5, `is-a-directory` → F7, else F8; shown via `displayPath(written)`. All error severity, path `projectionManifestPath`, per entry, checking continues. The no-entry `projection-output-missing` text is unchanged.

### T011 — Gate

`H vitest run tests/skprofile tests/report/binding-static-sources.test.ts tests/report/static-projections.test.ts tests/repo`; `H typecheck`; `H typecheck:tests`. No failure beyond the WP01 T001 baseline; `binding-static-sources.test.ts:241-260` green (sources recorded on success only).

## Definition of Done

- [ ] Every L7/L8 case for both fields and every F4-F8 text asserted verbatim; red-first evidence in the WP log.

- [ ] No message or finding holds an absolute path, errno text or parser text (`assertNoPathLeak`, `assertNoRawErrorText` from `leak-helper.ts`).

- [ ] Existing callers compile unchanged; gate green; only owned files changed.

## Reviewer guidance

Re-run the gate and the EACCES injection. Confirm one read per output, F6 does no read, JSON keeps no detail, checking continues after F6-F8, and `fixtures/skprofile` results are unchanged apart from F5 text.

## Activity Log

- WP02 implemented in the lane (implementer-ivan). Not committed.
  - Files (all owned): `src/adapters/spec-kitty-profile/references.ts`, `projection.ts`; `tests/skprofile/references.test.ts`, `projection.test.ts`, `optional-files.test.ts` (new). No out-of-map edits. `pnpm install --frozen-lockfile` created `node_modules` in the lane.
  - Red first (src untouched), 29 failed / 32 passed / 1 skipped over the three files:
    - `references.test.ts`: L7 3 (raw ENOENT, EISDIR, TypeError instead of the typed class); L8 and tag 2 (raw `YAMLParseError`; `emitWarning` called once); F4 3 (absolute path in the message; `{ path, shown }` not accepted).
    - `projection.test.ts`: F5-F8 9 (absolute path shown, EISDIR thrown, old F6 wording); loader 5 (plain `Error` for L7 x3 and L8; `written_output_path` undefined).
    - `optional-files.test.ts`: injected EACCES 3 (raw or plain errors); absolute written path 3 (path shown or raw EISDIR/EACCES); continue past bad entry 1 (EISDIR).
  - Gate (Windows): `vitest run tests/skprofile tests/report/binding-static-sources.test.ts tests/report/static-projections.test.ts tests/repo`: 45 failed / 1084 passed / 2 skipped (1131); all 45 are in the WP01 T001 baseline by file and title, none in `tests/skprofile`, `binding-static-sources` green. `typecheck` and `typecheck:tests` exit 0.
  - Interpretations: a whitespace-only `output_path` counts as blank (F6); the profile source is now read after the projected output, so an unavailable output never reads the source; alias-limit and other non-positioned YAML errors are L8 without a position.
  - Until WP03 passes `{ path, shown }` and `displayPath`, an adapter run shows the resolved activation path in F4 as `"[absolute path]"`; `output_path` findings already show the written value.
