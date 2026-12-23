# Data model: skprofile input diagnostics (#236)

## 1. Validated manifest

`checkSkProfileManifestInput(raw: unknown): SkProfileManifest` (new, `src/adapters/spec-kitty-profile/manifest.ts`) is pure and touches no filesystem. It returns its input, typed, once these hold in this order (FR-013):

| # | Check | Rejects | Diagnostic |
|---|---|---|---|
| 1 | document root is a mapping (`typeof === "object"`, not null, not an array) | empty/null document, number, boolean, string, list | INVALID-ROOT |
| 2 | `profilesDir` is a string with `value.trim().length > 0` | missing, null, number, boolean, list, mapping, blank string | INVALID-FIELD |
| 3 | `schemaPath`, same rule | same | INVALID-FIELD |
| 4 | `doctrineRoot`, same rule | same | INVALID-FIELD |

The first failing check throws `SkProfileManifestInputError`. No later check runs, so there is only one line.

- A non-blank value is returned **untrimmed** (FR-001/FR-007): `" ./doctrine"` passes and resolves as written.
- Not checked here (BD-5/C-001 residuals, unchanged): `version`, `schemaSha`, `cases`, and the optional `activationConfigPath`/`projectionManifestPath`. The function's JSDoc lists these fields. The return type `SkProfileManifest` therefore asserts only the three required paths and the root shape.

**Type word** (`foundType(value)`), the fixed FR-002 vocabulary:

| Value | Word |
|---|---|
| `undefined` (key absent) | `missing` |
| `null` | `null` |
| `number` or `bigint` | `number` |
| `boolean` | `boolean` |
| `Array.isArray` | `list` |
| string, blank after trim | `blank string` |
| any other object | `mapping` |

The value itself is never echoed.

**Root word** (`foundRootType(value)`): `null`/`undefined` → `empty or null document`; `number`, `boolean`, `string`, `list` as above.

## 2. Diagnostic classes (`src/adapters/spec-kitty-profile/input-errors.ts`, new, imports nothing)

```ts
export type SkProfilePathField = "profilesDir" | "schemaPath" | "doctrineRoot";
/** FR-013 shape-check order (matches resolve order, manifest.ts:93-95). */
export const SK_PROFILE_PATH_FIELDS: readonly SkProfilePathField[] = ["profilesDir", "schemaPath", "doctrineRoot"];
export type SkProfileFoundType = "missing" | "null" | "number" | "boolean" | "list" | "mapping" | "blank string";
export type SkProfileRootType = "empty or null document" | "number" | "boolean" | "string" | "list";
export type SkProfileUnavailableReason = "absent" | "not-a-directory" | "is-a-directory" | "unreadable";

/** INVALID-FIELD / INVALID-ROOT: complete message, no value echo. */
export class SkProfileManifestInputError extends Error {
  readonly field: SkProfilePathField | "(root)";
}
/** UNAVAILABLE: default message names the field, never a path; `cause` keeps the native errno error. */
export class SkProfilePathUnavailableError extends Error {
  readonly field: SkProfilePathField;
  readonly reason: SkProfileUnavailableReason;
}
/** DIGEST: default message has no path. */
export class SkProfileSchemaDigestError extends Error {
  readonly field: "schemaPath";
  readonly digest: string;
  readonly schemaSha: string;
}
export function invalidFieldMessage(field: SkProfilePathField, found: SkProfileFoundType): string;
export function invalidRootMessage(found: SkProfileRootType): string;
export function unavailableMessage(field: SkProfilePathField, reason: SkProfileUnavailableReason, shown?: string): string;
export function digestMismatchMessage(digest: string, schemaSha: string, shown?: string): string;

/** The one errno → reason mapping (§4). Pure; reads `.code` only; no imports. Owner IC-01, table-tested. */
export type SkProfileFsSite = "file" | "dir-list" | "root-stat";
export function classifyFsError(error: unknown, site: SkProfileFsSite): SkProfileUnavailableReason;
```

All message text lives in `input-errors.ts` (one template owner). An error's own `.message` is the template rendered with `shown` undefined, which contains no path. The CLI re-renders the template with `shown` (§3). Exact templates are in `contracts/diagnostics.md`.

## 3. Display value (CLI boundary, `src/cli/skprofile-diagnostics.ts`, new)

```ts
/** BD-4/FR-005/PD-14: absolute raw value → literal; otherwise quoted, sanitised, helper-folded text. */
export function displayManifestPath(value: string): string;
// = isAbsoluteManifestValue(value)                      // /^(?:\/(?!\/)|[A-Za-z]:[\\/]|\\\\)/u on the RAW value
//     ? '"[absolute path]"'                              // prefix check first (PD-14); `//host/x` is not matched (PD-13)
//     : portableDiagnosticText(`"${value.replace(/[\u0000-\u001f\u007f-\u009f]+/gu, " ")}"`, () => undefined)

/** Render an adapter-run failure, or undefined to fall through to the generic "adapter run failed" line. */
export function describeSkProfileRunFailure(error: unknown, input: SkProfileManifest): string | undefined;
```

`input` is the **validated, pre-resolution** manifest returned by `checkSkProfileManifestInput`, never the `resolveSkProfileManifestPaths` output. `input[error.field]` is therefore the value as written in the manifest.

## 4. Where each class is raised (adapter positions unchanged, FR-013)

This table is the single errno mapping. `classifyFsError(error, site)` implements the rows marked with a site; "anything else" includes non-errno errors (no `code`, a non-Error value, or Node's `ERR_INVALID_ARG_VALUE`, which `statSync`/`readdir`/`readFileSync` throw for a NUL byte before any OS call).

| Order in `adapter.run` | Site (`classifyFsError` site) | Native condition | Raised as |
|---|---|---|---|
| 1 | schema.ts `prepareProfileSchema`, after the `unknown schemaSha` check (unchanged, deferred); the `try` wraps the whole `readReportInputSync` call (`file`) | `ENOENT` or `ENOTDIR` | UNAVAILABLE `schemaPath` `absent` |
| 1 | same (`file`) | `EISDIR` | UNAVAILABLE `schemaPath` `is-a-directory` |
| 1 | same (`file`) | anything else | UNAVAILABLE `schemaPath` `unreadable` |
| 1 | same | digest not trusted | DIGEST |
| 2 | profile.ts `loadProfileSet`, the `readdir(profilesDir)` call only (`dir-list`) | `ENOENT` | UNAVAILABLE `profilesDir` `absent` |
| 2 | same (`dir-list`) | `ENOTDIR` | UNAVAILABLE `profilesDir` `not-a-directory` |
| 2 | same (`dir-list`) | anything else | UNAVAILABLE `profilesDir` `unreadable` |
| 3 | manifest.ts `validateManifest` (cases) | unchanged | unchanged |
| 4 | references.ts `assertDoctrineRootExists` (`root-stat`) | `statSync` throws `ENOENT`/`ENOTDIR` | UNAVAILABLE `doctrineRoot` `absent` |
| 4 | same (`root-stat`) | `statSync` throws anything else | UNAVAILABLE `doctrineRoot` `unreadable` |
| 4 | same (no errno) | stats is not a directory | UNAVAILABLE `doctrineRoot` `not-a-directory` |
| 4/5 | references.ts `walkRecursive` (also reached from context-sources); no classifier: the caller keeps `ENOENT` ⇒ empty listing | any non-`ENOENT` `readdirSync` error, including `ENOTDIR` for a subtree that is a file | UNAVAILABLE `doctrineRoot` `unreadable` (was a raw rethrow); a nested subtree still reports the `doctrineRoot` field, so the CLI shows the `doctrineRoot` value as written |

The `cause` of every UNAVAILABLE error keeps the native error (references.test.ts:157 asserts `cause.code === "ENOTDIR"`, PD-11).

Per-profile reads inside `loadAgentProfile` are not changed: they already become `profile-parse-error` findings. Optional-path reads (`activationConfigPath`, `projectionManifestPath`) are not changed (BD-1).

## 5. State/flow

```mermaid
flowchart TD
  A[loadSkProfileManifest] -->|read/parse error| E0["muster: cannot read spec-kitty-profile manifest: … (unchanged, deferred)"]
  A --> B{checkSkProfileManifestInput\nroot → profilesDir → schemaPath → doctrineRoot}
  B -->|SkProfileManifestInputError| E1[ExecutionError: INVALID-ROOT / INVALID-FIELD]
  B -->|validated input| C[resolveSkProfileManifestPaths — unchanged]
  C --> D[adapter.run: schema → profiles → cases → references → …]
  D -->|PathUnavailable / Digest| F[describeSkProfileRunFailure with validated input] --> E2[ExecutionError: UNAVAILABLE / DIGEST]
  D -->|other error| E3["ExecutionError: spec-kitty-profile adapter run failed: … (unchanged)"]
  D -->|result| G[report on stdout, exit 0/1]
  E1 & E2 & E3 --> H["top-level: stderr 'muster: msg', stdout empty, exit 2"]
```
