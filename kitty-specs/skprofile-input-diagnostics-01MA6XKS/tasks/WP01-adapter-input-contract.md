---
work_package_id: WP01
title: Adapter input contract — pure pre-check, error vocabulary, templates, classifyFsError (IC-01)
dependencies: []
requirement_refs:
- FR-001
- FR-002
- FR-004
- FR-007
- FR-008
- FR-010
- FR-013
- NFR-001
- NFR-003
planning_base_branch: fix/236-skprofile-input-diagnostics
merge_target_branch: fix/236-skprofile-input-diagnostics
branch_strategy: Planning artifacts for this mission were generated on fix/236-skprofile-input-diagnostics. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into fix/236-skprofile-input-diagnostics unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
- T004
- T005
- T006
history: []
agent_profile: implementer-ivan
role: implementer
agent: claude
model: sonnet
authoritative_surface: src/adapters/spec-kitty-profile/
execution_mode: code_change
owned_files:
- src/adapters/spec-kitty-profile/input-errors.ts
- src/adapters/spec-kitty-profile/manifest.ts
- tests/skprofile/manifest-input.test.ts
create_intent:
- src/adapters/spec-kitty-profile/input-errors.ts
- tests/skprofile/manifest-input.test.ts
tags: []
---

## ⚡ Do This First: Load Agent Profile

Before reading anything else, load your assigned profile with `/ad-hoc-profile-load implementer-ivan`, then continue.

# WP01 — Adapter input contract (IC-01)

## Objective

Today `muster skprofile run` casts the parsed manifest to `SkProfileManifest` and resolves it unvalidated, so a missing, null or wrong-type `doctrineRoot`, `profilesDir` or `schemaPath` (or a non-mapping document) raises a raw `TypeError` inside `node:path`, and a blank value silently resolves to the manifest directory. This WP delivers the **pure, filesystem-free gate** and the **error vocabulary** every later WP builds on. It does not touch the CLI.

Deliver, in `src/adapters/spec-kitty-profile/`:

1. `input-errors.ts` (new, imports **nothing**): the three error classes, the vocabularies, `SK_PROFILE_PATH_FIELDS`, all four message-template functions and `classifyFsError`.
2. `manifest.ts`: add `checkSkProfileManifestInput(raw: unknown): SkProfileManifest` with its JSDoc. `resolveSkProfileManifestPaths`, `validateManifest` and every other export stay byte-for-byte unchanged (FR-007).
3. `tests/skprofile/manifest-input.test.ts` (new): the plants below.

## Context (read these first; do not copy them)

- `kitty-specs/skprofile-input-diagnostics-01MA6XKS/data-model.md` §1 (check order, type words), §2 (class signatures), §4 (errno table).
- `…/contracts/diagnostics.md` (the exact message templates; **the contract is normative for every string**).
- `…/plan.md` PD-1, PD-2, PD-4, PD-6 and the IC-01 block (plants).
- Spec: FR-001, FR-002, FR-004 (classifier), FR-007, FR-008, FR-010, FR-013, NFR-001, NFR-003, BD-1, BD-5, C-001.
- Existing code: `src/adapters/spec-kitty-profile/manifest.ts` (`SkProfileManifest`, `resolveSkProfileManifestPaths` ~L87-105 resolves `profilesDir`, `schemaPath`, `doctrineRoot` in that order).

## Hard rules

1. Touch only `owned_files`. No `src/core/` file; no import from `src/cli/` (NFR-002).
2. `input-errors.ts` has an **empty import list**. `classifyFsError` reads `.code` only.
3. `checkSkProfileManifestInput` touches no filesystem and returns its input **untrimmed**. `" ./doctrine"` passes.
4. INVALID-* messages never echo the offending value (only the fixed type word).
5. Do not pin `resolveSkProfileManifestPaths`' TypeError in a committed test (FR-007-frozen export). The characterisation goes in the WP log only.
6. Agents never commit, merge, stash, reset or push. Delete any scratch copy you make when its run ends.

## Subtasks

### T001 — Skeleton for a real red

Create `input-errors.ts` with the classes, vocabularies, `SK_PROFILE_PATH_FIELDS`, template function stubs and a `classifyFsError` stub. In `manifest.ts`, add `checkSkProfileManifestInput` that **returns its input unchecked**. An import failure of a missing module is not red evidence; the skeleton makes the tests fail per case on behaviour.

Before editing anything:
1. **Baseline:** run `pnpm vitest run tests/skprofile` on the unmodified lane on Windows (through `heavy.sh`) and record the failing test names, or `none`, in the WP log. WP02's DoD and WP06's T031 compare against this list.
2. **Resolver characterisation (FR-012, plan IC-01):** with a throwaway script outside the repo (deleted afterwards), call `resolveSkProfileManifestPaths` with each of the seven value words for `doctrineRoot` (missing, `null`, a number, a boolean, a list, a mapping, `"  "`) and paste the observed result (TypeError, or the silently resolved manifest directory written as `<tmp>`) into the WP log. Nothing of this is committed (hard rule 5).

### T002 — Write the plants first (red per case)

In `tests/skprofile/manifest-input.test.ts`, with `describe` blocks for the check, the templates and `classifyFsError`:

- One case per type word for each of the three fields: `missing`, `null`, `number`, `boolean`, `list`, `mapping`, `blank string` (7 × 3), asserting the exact contract line and `error.field`.
- Root cases: `null` and `undefined` (`empty or null document`), a number, a boolean, a string, a list, each as an `invalidRootMessage` line.
- Ordering plants: `profilesDir: null` plus `doctrineRoot` missing names `profilesDir`; a list root plus bad fields gives the root message; all three fields bad names `profilesDir` first.
- Pass plants: `" ./doctrine"` returns untrimmed; an absolute string passes; a parsed `examples/skprofile/manifest.yaml` passes unchanged and is returned as the same object.
- No-echo plants: `doctrineRoot: 4242424` and `{ secret: "zzz-sentinel" }` must not appear in the message.
- The template cases (every reason × the contract text, with and without `shown`, plus both digest forms) and the `classifyFsError` errno × site table are written here too, before T004/T005, and fail against the stubs.
- Run it against the skeleton and **record the per-case red counts in the WP log** for every `describe` block (no error thrown / wrong word / wrong reason / wrong text).

### T003 — Implement `checkSkProfileManifestInput`

Order per data-model §1: root is a mapping (not null, not an array) → `profilesDir` → `schemaPath` → `doctrineRoot`, iterating `SK_PROFILE_PATH_FIELDS`. A value passes when `typeof === "string"` and `trim().length > 0`. The first failure throws `SkProfileManifestInputError` and no later check runs. Type words (`foundType`): `undefined`→`missing`, `null`→`null`, `number`/`bigint`→`number`, `boolean`, `Array.isArray`→`list`, blank string→`blank string`, any other object→`mapping`. Root words: `null`/`undefined`→`empty or null document`, else `number`/`boolean`/`string`/`list`. JSDoc **lists what it does not check**: `version`, `schemaSha`, `cases`, `activationConfigPath`, `projectionManifestPath` (BD-5, C-001).

### T004 — Classes, vocabularies, templates

`SkProfileManifestInputError` (`field: SkProfilePathField | "(root)"`), `SkProfilePathUnavailableError` (`field`, `reason`; keeps the native error as `cause`), `SkProfileSchemaDigestError` (`field: "schemaPath"`, `digest`, `schemaSha`). Template functions `invalidFieldMessage`, `invalidRootMessage`, `unavailableMessage(field, reason, shown?)`, `digestMismatchMessage(digest, schemaSha, shown?)`. **All template text lives here** (one owner). The default `.message` of the UNAVAILABLE and DIGEST errors is the template with `shown` undefined and contains no path. Constructors, fixed here so WP02 never needs an errata: `new SkProfileManifestInputError(field, message)`; `new SkProfilePathUnavailableError(field, reason, options?: { cause?: unknown })` with message `unavailableMessage(field, reason)`; `new SkProfileSchemaDigestError(digest, schemaSha, options?: { cause?: unknown })` with `field` fixed to `"schemaPath"` and message `digestMismatchMessage(digest, schemaSha)`. Pass `options` to `super(message, options)` (ES2022 `Error` cause). Prefix rule from the contract: with `shown`, `digestMismatchMessage` returns `spec-kitty-profile adapter run failed: schema digest mismatch at <shown>: SHA-256 <hex> is not trusted for <schemaSha>`; without `shown` it returns `schema digest mismatch: SHA-256 <hex> is not trusted for <schemaSha>` (no prefix). T002 asserts both forms. Implement until T002's template cases pass (every reason × the contract text, with and without `shown`; the digest expectation is built from the digest variable, not the abbreviated contract example).

### T005 — `classifyFsError`

`classifyFsError(error, site)` per data-model §4 and plan PD-4. Sites: `"file"` (schema read), `"dir-list"` (`profilesDir` `readdir`), `"root-stat"` (`doctrineRoot` `statSync`). `ENOENT`/`ENOTDIR` → `absent` for `file` and `root-stat`; for `dir-list` `ENOENT` → `absent` and `ENOTDIR` → `not-a-directory`; `EISDIR` → `is-a-directory` for `file`; anything else, including a plain `Error` with no `code`, a non-Error value and Node's `ERR_INVALID_ARG_VALUE`, → `unreadable`. Implement until T002's errno table passes (`ENOENT`, `ENOTDIR`, `EISDIR`, `EACCES`, `EPERM`, `ERR_INVALID_ARG_VALUE`, no-code, non-Error × the three sites).

### T006 — Green run and the order plant

`SK_PROFILE_PATH_FIELDS` must equal the order in which `resolveSkProfileManifestPaths` resolves the fields (manifest.ts:93-95). Observe that order without any error (hard rule 5 forbids pinning the TypeError): build `raw = { doctrineRoot: "./d", schemaPath: "./s", profilesDir: "./p", version: 1 }` (keys inserted in **reverse** order, so the object's own key order differs from the expected one), wrap it in `new Proxy(raw, { get(t, k, r) { seen.push(String(k)); return Reflect.get(t, k, r); } })`, call `resolveSkProfileManifestPaths(proxy as unknown as SkProfileManifest, dir)`, keep only the entries of `seen` that are one of the three field names, and assert that the **last three** of those equal `SK_PROFILE_PATH_FIELDS`. (The `...raw` spread reads every key first, in insertion order, and the explicit reads at :93-95 come after it. The unfiltered log ends with `activationConfigPath` and `projectionManifestPath`, so neither "first occurrence" nor "last three of the raw log" is the resolver order.) Do not replace this with a check of the pre-check's own order. Run `npx vitest run tests/skprofile/manifest-input.test.ts tests/skprofile/manifest.test.ts`, then `pnpm typecheck` and `pnpm typecheck:tests` (through `heavy.sh`). The existing `manifest.test.ts` must stay green untouched.

## Definition of Done

- [ ] Every contract template line in `contracts/diagnostics.md` is asserted verbatim in a test.
- [ ] The 21 field cases, the root cases, ordering, pass and no-echo plants are green; the red counts are in the WP log.
- [ ] `input-errors.ts` has no imports; `manifest.ts` change is additive; `resolveSkProfileManifestPaths` unchanged.
- [ ] `pnpm typecheck` and `pnpm typecheck:tests` clean; `tests/skprofile/manifest.test.ts` green.
- [ ] Only the three owned files changed.
- [ ] The `tests/skprofile` baseline failures (or `none`) and the resolver characterisation are recorded in the WP log, not committed.

## Risks

`bigint` and non-plain objects are unreachable from the default `yaml` parser but are mapped anyway (`number`, `mapping`). Do not add a trim to the returned value.

## Reviewer guidance

Re-run the tests. Confirm the per-case red evidence, that no message echoes a value, that the field order equals the resolver order, and that nothing outside `owned_files` changed. NFR-003: the only import `manifest.ts` gains is the local `./input-errors.js`; `input-errors.ts` has no import; no network or process module appears.

## Activity Log

### WP01 implementation (implementer, claude)

Files changed (all owned): `src/adapters/spec-kitty-profile/input-errors.ts` (new, no imports), `src/adapters/spec-kitty-profile/manifest.ts` (additive: one import block, `checkSkProfileManifestInput`, two private helpers `foundType`/`foundRootType`), `tests/skprofile/manifest-input.test.ts` (new). `resolveSkProfileManifestPaths` and `validateManifest` untouched. No package.json or lockfile change.

T001 baseline (unmodified lane, Windows, `vitest run tests/skprofile`): 9 files, 127 passed, 1 skipped, failing tests: none.

T001 resolver characterisation (throwaway script outside the repo, deleted; `doctrineRoot` varied, other fields valid):
- missing: TypeError (`The "path" argument must be of type string. Received undefined`)
- null: TypeError (Received null)
- number: TypeError (Received type number)
- boolean: TypeError (Received type boolean)
- list: TypeError (Received an instance of Array)
- mapping: TypeError (Received an instance of Object)
- "  " (blank): no error, silently resolved to the manifest directory (`<tmp>/m/`)

Red-first (skeleton: check returns input, templates return "", classifier returns "unreadable"): 62 failed, 29 passed of 91. Per describe: field cases 23 (21 grid + bigint + non-plain object; "no error thrown", then TypeError reading `.message` of undefined), root cases 6, ordering 4, no-echo 2 (no error thrown), message templates 16 (empty string vs contract text), error classes 3 (empty message), classifyFsError 8 (every case whose expected reason is not `unreadable`). Passing under the skeleton by design: pass cases, the resolver-order plant, the 16 errno cases already `unreadable`, constructor field/cause assertions.

Green: `vitest run tests/skprofile` 10 files, 218 passed, 1 skipped, 0 failed (baseline list `none` unchanged). `pnpm typecheck` and `pnpm typecheck:tests` clean. `manifest.test.ts` untouched and green.

Interpretations: a root of bigint maps to the root word `number`; `classifyFsError` `EISDIR` is `is-a-directory` only at site `file` and `unreadable` elsewhere (plan PD-4 lists it only for `file`); `ENOTDIR` at `file` and `root-stat` is `absent` as the WP says. The resolver-order plant also asserts the constant literally. Line endings LF. Scratch files removed.
