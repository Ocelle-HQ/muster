---
work_package_id: WP02
title: Adapter unavailable-path classification — typed path-free errors at the four availability sites (IC-02)
dependencies:
- WP01
requirement_refs:
- FR-003
- FR-004
- FR-005
- FR-009
- FR-013
- NFR-003
planning_base_branch: fix/236-skprofile-input-diagnostics
merge_target_branch: fix/236-skprofile-input-diagnostics
branch_strategy: Planning artifacts for this mission were generated on fix/236-skprofile-input-diagnostics. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into fix/236-skprofile-input-diagnostics unless the human explicitly redirects the landing branch.
subtasks:
- T007
- T008
- T009
- T010
- T011
- T012
- T013
history: []
agent_profile: implementer-ivan
role: implementer
agent: claude
model: opus
authoritative_surface: src/adapters/spec-kitty-profile/
execution_mode: code_change
owned_files:
- src/adapters/spec-kitty-profile/schema.ts
- src/adapters/spec-kitty-profile/profile.ts
- src/adapters/spec-kitty-profile/references.ts
- tests/skprofile/unavailable-paths.test.ts
- tests/skprofile/unreadable-adapter.test.ts
- tests/skprofile/references.test.ts
- tests/skprofile/cli.test.ts
create_intent:
- tests/skprofile/unavailable-paths.test.ts
- tests/skprofile/unreadable-adapter.test.ts
tags: []
---

## ⚡ Do This First: Load Agent Profile

Before reading anything else, load your assigned profile with `/ad-hoc-profile-load implementer-ivan`, then continue.

# WP02 — Adapter unavailable-path classification (IC-02)

## Objective

Replace the raw errno and path-bearing throws at the existing availability sites with typed, **path-free** `SkProfilePathUnavailableError` / `SkProfileSchemaDigestError` from WP01, **at unchanged positions** so the FR-013 adapter precedence holds (`schemaSha` → schema read/digest → profiles → cases → doctrineRoot). The CLI does not render these yet (WP04); between WP02 and WP04 the CLI prints a doubled prefix, which is acceptable because both land in one PR.

## Context

- `plan.md` PD-4 (classification), PD-8 (injection), PD-11 (the two pin updates) and the IC-02 block; `data-model.md` §4 (raise-site table, the single errno mapping); `contracts/diagnostics.md`.
- WP01 owns `input-errors.ts`. You only **call** `classifyFsError`, the error classes and the template functions. If one needs a change, stop and hand back; do not edit that file.
- Adapter entry: `src/adapters/spec-kitty-profile/index.ts` (`validateManifest` :172, `checkReferences` :133).
- Spec: FR-003 (no errno text), FR-004, FR-005 (adapter side), FR-009, FR-013, NFR-003, C-001, C-002.

## Hard rules

1. Touch only `owned_files`; in the two existing test files only the lines named in T012.
2. No message may contain a resolved path. Keep the native error as `cause`, never render it.
3. `prepareProfileSchema` stays a named export with the same signature (`cli.test.ts:248` spies on it). `loadAgentProfile`, optional-path reads, `unknown schemaSha` and the `cases` checks are untouched (BD-1/BD-5).
4. Each injected-error test file has its own file-scoped `vi.mock("node:fs")` (PD-8). Agents never commit; delete scratch copies when done.

## Subtasks

### T007 — Red tests on real temp directories

`tests/skprofile/unavailable-paths.test.ts`: build manifests in `mkdtemp` directories. For each field (`schemaPath`, `profilesDir`, `doctrineRoot`) cover absent, a file where a directory is expected, and a directory where `schemaPath` expects a file; assert `instanceof SkProfilePathUnavailableError`, the exact `field`/`reason`, and that `error.message` contains none of these needles: the `mkdtemp` root, the same with `\` replaced by `/`, `process.cwd()` and `os.homedir()` (drop any needle shorter than 3 characters; compare case-insensitively on win32). Inline this as a local `assertNoPathLeak(message, root)` in the test file: `tests/skprofile/leak-helper.ts` belongs to WP04 and does not exist in this lane. Apply it to every plant of T007, T011 and T013. Run against the current source (WP01 classes present): it must fail per case with a raw `ENOENT`/`EISDIR` error or a path-bearing message. Record the red counts in the WP log. The digest plant (tampered schema copy) expects `SkProfileSchemaDigestError` whose message lacks the path and still contains `schema digest mismatch`.

### T008 — `schema.ts`

In `prepareProfileSchema`, after the unchanged `unknown schemaSha` check, wrap the **whole `readReportInputSync` call** in the try; map the failure with `classifyFsError(error, "file")` and throw `SkProfilePathUnavailableError("schemaPath", reason, { cause })`. A digest that is not trusted throws `SkProfileSchemaDigestError` (digest, schemaSha).

### T009 — `profile.ts` [P]

In `loadProfileSet`, wrap the `readdir(profilesDir)` call only; map with `classifyFsError(error, "dir-list")` → `SkProfilePathUnavailableError("profilesDir", …)`.

### T010 — `references.ts` [P]

`assertDoctrineRootExists`: `statSync` failure → `classifyFsError(error, "root-stat")`; a stat that is not a directory → `not-a-directory`. `walkRecursive`: keep "`ENOENT` ⇒ empty listing"; every other error → `SkProfilePathUnavailableError("doctrineRoot", "unreadable", { cause })` **without** the classifier (a subtree that is a file, `ENOTDIR`, is `unreadable` there, PD-11). `walkRecursive` is shared with context-sources: verify both paths.

### T011 — Injected EACCES (adapter level)

`tests/skprofile/unreadable-adapter.test.ts`, mock hygiene exactly as PD-8 (`vi.hoisted` state, `importOriginal`, cast `as typeof fs.readdirSync`, `afterEach` reset). Arm the mock for the `directives` directory, run `examples/skprofile` read in place (nothing is written), assert `inject.hits > 0` and `{ field: "doctrineRoot", reason: "unreadable" }`. One disarmed control run exits clean (proves the passthrough). Write and run this test **before T010 edits `references.ts`** (agents cannot stash or reset, so the red is only observable then): run it once against the unmodified `references.ts` and record the red (the raw `EACCES` rethrow) in the WP log. T007 is red-first the same way, before T008-T010. Optional: a `node:fs/promises` `readdir` mock for `profilesDir`.

### T012 — Deliberate pin updates (PD-11), same change that turns them red

1. `tests/skprofile/references.test.ts:157` asserted `/ENOTDIR/` in the message. Replace that single statement (it may grow into a short block of two or three statements) with `toMatchObject({ field: "doctrineRoot", reason: "unreadable" })` plus `cause.code === "ENOTDIR"`.
2. `tests/skprofile/cli.test.ts:290-291` asserted `toContain("missing-schema")` / `toContain("missing-profiles")`. Replace with `toContain('field "schemaPath"')` + `toContain("is unavailable")` (:290) and the same for `profilesDir` (:291), each adding `not.toContain(dir)`; both `it.each` modes (human, json). Edit **only those lines**; the suite must be green at the end of this WP.

### T013 — Remaining plants

These plants go in `tests/skprofile/unavailable-paths.test.ts`, the file that has no `vi.mock` (the NUL, precedence, subtree and clean-snapshot cases must see the real filesystem).

Precedence: `doctrineRoot` absent plus `cases: []` ⇒ the `cases` error still wins. Missing subtree: a missing `<root>/tactics` still yields an empty listing. NUL: `"a\u0000b"` for each field, with a valid `schemaSha` so earlier sites pass ⇒ `reason: "unreadable"` (write the manifest with `stringify` from `yaml`, never as hand-written YAML). Clean: before T008, run `adapter.run` on `examples/skprofile` in the unmodified lane and paste the result into the test as a literal (no snapshot file): `ok`, `summary`, the per-severity finding counts, the sorted finding `code` values and the `caseId` list; omit any field that carries a path. The test asserts the post-edit result against that literal. Never compare two runs with each other. Record in the WP log the commit the literal was taken from.

## Definition of Done

- [ ] Red counts recorded; all T007/T011/T013 plants green.
- [ ] Both PD-11 pins updated; `npx vitest run tests/skprofile` green on the whole directory, apart from failures listed as pre-existing in WP01's T001 baseline.
- [ ] No adapter message in any plant contains the temp root, the cwd or the home directory.
- [ ] `examples/skprofile` result equals the pre-edit literal committed in the test (taken before T008).
- [ ] `pnpm typecheck` and `pnpm typecheck:tests` clean; only owned files changed; `input-errors.ts` untouched.

## Risks

`ENOTDIR`-as-`absent` for file reads (a parent component is a file) is intentional. The `vi.mock` must not leak into other test files (file-scoped, reset in `afterEach`).

## Reviewer guidance

Check positions are unchanged (read the diff against FR-013), that the `try` blocks wrap the whole native call, that no `message` can carry a path, and that the two pin edits touch only the named lines. NFR-003: no new import beyond `node:fs`, `node:fs/promises`, `node:path` and `./input-errors.js`. Re-run the full `tests/skprofile` directory.

## Activity Log

### WP02 implementation (implementer, claude)

Files changed (all owned, lane-b worktree, uncommitted): `src/adapters/spec-kitty-profile/schema.ts`, `src/adapters/spec-kitty-profile/profile.ts` (`loadProfileSet` only), `src/adapters/spec-kitty-profile/references.ts` (`assertDoctrineRootExists`, `walkRecursive`), `tests/skprofile/unavailable-paths.test.ts` (new), `tests/skprofile/unreadable-adapter.test.ts` (new), `tests/skprofile/references.test.ts` (the :157 statement only, now 3 statements), `tests/skprofile/cli.test.ts` (:290-291 only, now 8 statements). `input-errors.ts`, package.json and the lockfile untouched. The only new import in the three source files is `./input-errors.js`.

Clean literal (T013): taken from `adapter.run` on `examples/skprofile` in the unmodified lane at commit 54b9ba2 (lane-b HEAD), before T008: `ok: true`, summary `spec-kitty-profile adapter: 0 error finding(s) across 2 profile(s)`, 0 error / 0 warning findings, no finding kinds, caseIds `["all-profiles"]` with 0 findings each. Post-edit run equals it.

Red-first (T007, T011 and T013 written and run before T008-T010, unmodified source, Windows): `vitest run tests/skprofile/unavailable-paths.test.ts tests/skprofile/unreadable-adapter.test.ts` = 2 files failed, 16 failed / 5 passed of 21. Per case:
- schemaPath absent: raw `ENOENT` Error. schemaPath is a directory: raw `EISDIR`. schemaPath under a file: raw `ENOENT`.
- profilesDir absent: raw `ENOENT`. profilesDir is a file: raw `ENOTDIR ... scandir`.
- doctrineRoot absent / is a file / under a file / absolute value: path-bearing `spec-kitty-profile references: doctrineRoot "<abs>" ...` (4 cases).
- doctrine subtree is a file (adapter): raw `ENOTDIR ... scandir`. context-sources walker plant: raw `ENOTDIR ... scandir`.
- digest plant: `schema digest mismatch at [absolute path] ...`, not `SkProfileSchemaDigestError`.
- NUL byte: profilesDir and schemaPath raw `TypeError` (`ERR_INVALID_ARG_VALUE`); doctrineRoot path-bearing references error (3 cases).
- unreadable-adapter armed: raw `EACCES: permission denied` rethrow.
- Green under the unmodified source by design (5): leak-helper guard-the-guard, precedence (cases wins), missing tactics subtree (empty listing), clean literal, disarmed control.

PD-11 pins: after T008-T010 and before T012, `vitest run tests/skprofile` = 3 failed / 236 passed / 1 skipped: references.test.ts "rethrows when a doctrine subtree cannot be listed ..." (`/ENOTDIR/` vs `spec-kitty-profile manifest: field "doctrineRoot" ...`) and cli.test.ts "fails before profile discovery or output" (human, json) (`expected ... to contain 'missing-schema'`). Exactly the three predicted assertions; updated per PD-11.

Gates (Windows, lane-b): `vitest run tests/skprofile` = 12 files passed, 239 passed, 1 skipped, 0 failed (WP01 baseline 10 files / 218 passed / 1 skipped, plus the 21 new tests; no pre-existing failure). `pnpm typecheck` clean. `pnpm typecheck:tests` clean.

Interpretations:
- Leak helper (local, inline in both new files): needles are the plant root, `tmpdir()`, `process.cwd()` and `os.homedir()`, raw and `/`-folded, length >= 3, case-insensitive on win32; it also rejects errno tokens (`ENOENT`, `ENOTDIR`, `EISDIR`, `EACCES`, `EPERM`, `ERR_*`) per FR-003. Guard-the-guard plant included. In unreadable-adapter the root needle is the `examples/skprofile` directory.
- Plants run through load, `checkSkProfileManifestInput`, `resolveSkProfileManifestPaths` and `adapter.run`, with manifests written by `stringify`; the non-tested fields point at `examples/skprofile` read in place.
- Extra plants beyond the WP list: `ENOTDIR` under a file for schemaPath and doctrineRoot (both `absent`, intentional per Risks), an absolute doctrineRoot value, an adapter-level subtree-is-a-file plant (asserts `cause.code === "ENOTDIR"`), and a direct `checkContextSources` plant proving the shared walker raises the typed error on the context-sources path.
- `assertDoctrineRootExists` non-directory raises `not-a-directory` with no `cause` (there is no native error).
- The digest error keeps the pathless default `schema digest mismatch: SHA-256 <hex> is not trusted for <sha>`; cli.test.ts :256/:288 (`schema digest mismatch`) stay green.
- Between WP02 and WP04 the CLI prints `muster: spec-kitty-profile adapter run failed: spec-kitty-profile manifest: field ... path is unavailable: ...` (the expected doubled prefix).
- Not run: the full suite and tests/repo (Windows baseline; WP06 runs the Linux gate).

Scratch: one throwaway script (`m54-wp02-clean.mts`) for the literal, deleted. No repo copies made. `node_modules` was installed in the lane worktree with the frozen lockfile (gitignored).
