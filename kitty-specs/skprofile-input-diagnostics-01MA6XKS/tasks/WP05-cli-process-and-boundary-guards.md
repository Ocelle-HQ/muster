---
work_package_id: WP05
title: CLI process and boundary guards — subprocess proof and the adapter-to-cli import guard (IC-03 split)
dependencies:
- WP04
requirement_refs:
- NFR-002
planning_base_branch: fix/236-skprofile-input-diagnostics
merge_target_branch: fix/236-skprofile-input-diagnostics
branch_strategy: Planning artifacts for this mission were generated on fix/236-skprofile-input-diagnostics. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into fix/236-skprofile-input-diagnostics unless the human explicitly redirects the landing branch.
subtasks:
- T024
- T025
- T026
history: []
agent_profile: implementer-ivan
role: implementer
agent: claude
model: opus
authoritative_surface: tests/skprofile/
execution_mode: code_change
owned_files:
- tests/skprofile/input-diagnostics-process.test.ts
- tests/skprofile/boundary-guard.test.ts
create_intent:
- tests/skprofile/input-diagnostics-process.test.ts
- tests/skprofile/boundary-guard.test.ts
tags: []
---

## ⚡ Do This First: Load Agent Profile

Before reading anything else, load your assigned profile with `/ad-hoc-profile-load implementer-ivan`, then continue.

# WP05 — Subprocess proof and boundary guards

## Objective

Test-only WP. Prove SC-003 on a real child process (the in-process matrix of WP04 cannot show stream and exit behaviour at the process boundary), and guard NFR-002 extended: **no adapter file imports `src/cli/`**, which is what keeps the fold a CLI-boundary concern with no import cycle.

## Context

- `plan.md` IC-03 block (subprocess invocation, boundary guard, guard-the-guard plants), PD-3 (import edges), PD-12 (the guard lives in skprofile tests only), Carried-to-tasks R5-n4 and R5-n7.
- Pattern to copy: `tests/repo/quickstart.test.ts:14-15` (invocation) and `:80-83` (cwd cleanup, 30 s `it` timeout).
- Reuse `tests/skprofile/leak-helper.ts` from WP04 (import it; do not edit it).
- Spec: SC-003, NFR-002, NFR-003.

## Hard rules

1. New test files only; no `src/` change. WP04's files are read-only here.
2. The subprocess runs with `cwd` set to a fresh `mkdtemp` directory **outside the repo** and `env: { PATH: process.env.PATH }`, and that directory is removed in `finally` (R5-n7).
3. Scan **module specifiers**, not raw lines. Agents never commit; delete scratch copies.

## Subtasks

### T024 — Subprocess tests

`input-diagnostics-process.test.ts`: `spawnSync(process.execPath, ["--import", import.meta.resolve("tsx"), <absolute src/cli/index.ts>, "skprofile", "run", <manifest>, …], { cwd, env: { PATH }, encoding: "utf8", timeout: 15_000 })` One `it` per case, INVALID (`doctrineRoot` omitted) and UNAVAILABLE (`doctrineRoot: ./nope`); each `it` spawns both modes (without and with `--json`) itself and has a 60 000 ms timeout. A local `run(args)` helper throws `result.error` when it is set (a spawn timeout gives `status: null`), and every assertion carries stderr as its message (`expect(result.status, result.stderr).toBe(2)`). Assert exit 2, `stdout === ""`, stderr exactly one `muster: …\n` line byte-equal across the two runs, no `unexpected error`/`TypeError`, and the leak helper finds no path. `--json` must not change the output.

### T025 — Adapter → cli import guard

`boundary-guard.test.ts`: read every `*.ts` file under `src/adapters/spec-kitty-profile/`, extract module specifiers with the TypeScript compiler API (`typescript` is already a devDependency; `import ts from "typescript"`): `ts.preProcessFile(source, true, true).importedFiles.map(f => f.fileName)` returns static imports including multi-line ones, `export … from`, side-effect `import "…"` (R5-n4) and literal `import("…")`, and it ignores comments and string contents, so no comment stripping is needed (a comment naming `src/cli/index.ts`, as `manifest.ts:83` has, is not a hit). Assert that no specifier matches `/(^|\/)cli(\/|\.|$)/`. **Guard the guard** with synthetic plants run through the same extractor: `import { x } from "../../cli/report/static.js"`, a multi-line import ending `} from "../../cli/x.js"`, `import("../../cli/x.js")` and `import "../../cli/side.js"` are hits; the comment line and a string literal `"https://example.test/cli/x"` are not.

### T026 — No-import and type-only edges

Assert `src/adapters/spec-kitty-profile/input-errors.ts` has an empty import list (`ts.preProcessFile` reports no imported file, and `ts.createSourceFile` shows no `ImportDeclaration` and no `ExportDeclaration` with a `moduleSpecifier`). Assert that every `ImportDeclaration` in `src/cli/report/static.ts` whose specifier ends in `adapters/spec-kitty-profile/index.js` has `importClause.isTypeOnly === true` (erased, so no cycle, PD-3); `import { type A, b }` counts as a value import. Plants run through the same check: a multi-line `import {\n  x,\n} from "../../adapters/spec-kitty-profile/index.js"` and `import { type A, b } from "…"` are flagged; the multi-line `import type { … }` form of static.ts:16-19 passes.

## Definition of Done

- [ ] Subprocess tests green on this machine with a foreign cwd; temp cwd removed in `finally`.
- [ ] Guard plants: every synthetic hit is flagged and the comment is not.
- [ ] `npx vitest run tests/skprofile` green, apart from failures listed as pre-existing in WP01's T001 baseline; typecheck and typecheck:tests clean.
- [ ] Non-vacuity: the guards assert the scanned file list is non-empty, that the specifiers extracted from `manifest.ts` include `./input-errors.js`, and that `static.ts` has at least one adapter import declaration (so an empty glob or filter cannot pass).
- [ ] Only the two new files changed.

## Reviewer guidance

Mutate locally to see each guard bite (add an `import "../../cli/x.js"` to an adapter file, flip `import type` to `import` in `static.ts`), confirm red, revert; the reviewer re-runs this.

## Activity Log

### WP05 implementation (implementer, claude)

Files changed (lane-e worktree, uncommitted, all owned and new, LF): `tests/skprofile/input-diagnostics-process.test.ts`, `tests/skprofile/boundary-guard.test.ts`. No `src/` edit, no out-of-map edit; `leak-helper.ts` and the WP04 files untouched; package.json and the lockfile untouched. `node_modules` installed in the lane with the frozen lockfile; `dist/` built (untracked, ignored build output).

Gates (Windows, lane-e): `vitest run tests/skprofile` = 16 files, 338 passed, 2 skipped, 0 failed (WP04's 314 + 24 new: 2 process, 22 guard; the 2 skips are WP04's). `vitest run` of the two new files alone = 2 files, 24 passed. `pnpm typecheck` clean, `pnpm typecheck:tests` clean, `pnpm build` clean (all through heavy.sh).

Red-first, T024 (process test against the pre-WP04 `src/cli/index.ts`, i.e. `00c4a96~1`, swapped in from a scratch backup, run, restored; `git status` clean afterwards): 2 failed / 2.
- INVALID (omitted doctrineRoot): `output carries raw error text "unexpected error" at offset 8` (the raw TypeError path).
- UNAVAILABLE (`./nope`): exact-line mismatch, received `muster: spec-kitty-profile adapter run failed: …` (the doubled prefix, no `"./nope"`), expected the field-named line.

Non-vacuity, T025/T026 (each mutation applied to the lane from a scratch backup, run, restored; `git status` clean afterwards):
- Real-tree plants: `import "../../cli/x.js";` prepended to `rubric.ts`, `export { x } from "./manifest.js";` appended to `input-errors.ts`, `import type {` flipped to `import {` on the adapter-index import of `static.ts`: 3 failed / 19 passed, exactly the three real-tree checks ("finds no module specifier that references cli" reports `src/adapters/spec-kitty-profile/rubric.ts: ../../cli/x.js`; "input-errors.ts has an empty import list" reports `./manifest.js`; "static.ts imports … type-only" reports the flipped declaration).
- Extractor swap (the test's `moduleSpecifiers` replaced by a naive `from "…"` regex over raw text, and the type-only check by an "any element is `type`" check): 4 failed / 18 passed: the dynamic-import plant, the side-effect-import plant (R5-n4), the block-comment non-hit and the `import { type A, b }` plant. So the plants bite a line-based scanner and a per-element type check.
- The guards also assert: the scanned adapter file list is non-empty and contains `manifest.ts` and `input-errors.ts`; `manifest.ts`'s extracted specifiers include `./input-errors.js` (and its source does name `src/cli/` in a comment, at :134, which is not a hit); `static.ts` has at least one adapter-index import declaration.

SC-003 packaged CLI (quickstart §1, built `dist/cli/index.js`, cwd a scratch folder outside the repo, example copied there, folder deleted afterwards):
- doctrineRoot line removed: `exit=2`, stdout 0 bytes, stderr `muster: spec-kitty-profile manifest: field "doctrineRoot" must be a non-empty path string (found: missing)`; same with `--json`; the two stderr files are byte-equal (`cmp`).
- `doctrineRoot: ./nope` appended: `exit=2`, stdout 0 bytes, stderr `muster: spec-kitty-profile manifest: field "doctrineRoot" path "./nope" is unavailable: does not exist`; same with `--json`; byte-equal.
- Clean `<repo>/examples/skprofile/manifest.yaml`: exit 0.

Interpretations:
- The process test spawns `node --import tsx <repo>/src/cli/index.ts` as the WP specifies (CI has no build before the tests); the built `dist` run is the quickstart §1 record above, not a test.
- The child gets `cwd` = a fresh `mkdtemp` folder and the manifest lives in a second fresh `mkdtemp` copy of `examples/skprofile`; the test asserts both are outside the repo, passes both to the leak helper, and removes both in `finally` (R5-n7). No `muster-skprofile-*` folder was left in the temp dir after the green and red runs.
- Each `it` asserts the full stderr line exactly, in addition to the WP's stream assertions; FR-003 tokens via `assertNoRawErrorText` (covers `unexpected error`, `TypeError` and the errno codes).
- TypeScript is 6.0.3 here, where `ImportClause.isTypeOnly` is marked deprecated in favour of `phaseModifier`; the guard reads `importClause.phaseModifier === SyntaxKind.TypeKeyword`, which is the same predicate. A side-effect `import "…/index.js"` has no clause and counts as a value import (planted). Extra plants beyond the WP list: a re-export, a bare `../cli.js`, a block comment holding an import, a `../client/` specifier (not a hit), default and namespace adapter imports.
- `input-errors.ts` check also rejects `import x = require(…)` (ImportEqualsDeclaration).

Scratch: index/adapter/static/guard backups and the quickstart folder, all `m54-wp05-` prefixed, deleted. No repo copies.
