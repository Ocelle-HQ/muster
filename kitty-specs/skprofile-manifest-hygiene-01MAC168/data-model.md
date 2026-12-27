# Data model: skprofile manifest hygiene

Types and errors this mission adds or widens. Exact message text is in [contracts/diagnostics.md](./contracts/diagnostics.md). Unless noted, everything here lives in `src/adapters/spec-kitty-profile/input-errors.ts`, which still imports nothing.

## 1. Validated manifest (FR-001..FR-004, FR-009)

`SkProfileManifest` keeps its declared shape (manifest.ts). `checkSkProfileManifestInput(raw: unknown)` now proves all of it before any path is resolved, and returns `raw` itself:

| Key | Rule | Type words on failure |
|---|---|---|
| (root) | mapping | `SkProfileRootType` (unchanged) |
| `profilesDir`, `schemaPath`, `doctrineRoot` | non-blank string | `SkProfileFoundType` (unchanged) |
| `schemaSha` | non-blank string | `SkProfileFoundType` |
| `cases` | non-empty list | `SkProfileCasesFoundType` |
| `cases[i]` | mapping | `SkProfileEntryFoundType` |
| `cases[i].id` | non-blank string | `SkProfileFoundType` |
| `cases[i].profileId` | absent, or non-blank string | `SkProfileFoundType` (never `missing`) |
| `activationConfigPath`, `projectionManifestPath` | absent, or non-blank string (`null` rejected, BD-5) | `SkProfileFoundType` (never `missing`) |
| `version`, unknown keys | not checked (C-001; extra keys accepted) | — |

"Absent" means the value is `undefined`. Not `Object.hasOwn`: `resolveSkProfileManifestPaths` always writes both optional keys (value `undefined` when omitted, manifest.ts:147-154), and `run()` re-checks the resolved manifest. Parsed YAML never yields `undefined`, so `key: null` / `key:` is checked and rejected (BD-5), while an omitted key is not checked.

```ts
export type SkProfilePathField = "profilesDir" | "schemaPath" | "doctrineRoot";            // unchanged
export type SkProfileOptionalPathField = "activationConfigPath" | "projectionManifestPath";
export type SkProfileManifestPathField = SkProfilePathField | SkProfileOptionalPathField;
export type SkProfileCaseField = `cases[${number}]` | `cases[${number}].id` | `cases[${number}].profileId`;
export type SkProfileInputField = SkProfileManifestPathField | "schemaSha" | "cases" | SkProfileCaseField;

export type SkProfileCasesFoundType = "missing" | "null" | "number" | "boolean" | "string" | "mapping" | "empty list";
export type SkProfileEntryFoundType = "null" | "number" | "boolean" | "string" | "list";

export interface SkProfileTextPosition { readonly line: number; readonly column: number }
export type SkProfileParseFormat = "YAML" | "JSON";
```

## 2. Error classes

| Class | Fields | Default `.message` (library) | Status |
|---|---|---|---|
| `SkProfileManifestInputError` | `field: SkProfileInputField \| "(root)"` | complete L1-L6 text, never echoes the value | widened |
| `SkProfilePathUnavailableError` | `field: SkProfileManifestPathField`, `reason`, `cause` | `P field "<f>" path is unavailable: <reason>` | widened |
| `SkProfileSchemaDigestError` | `digest`, `schemaSha` | unchanged | unchanged |
| `SkProfileFileParseError` | `field: SkProfileOptionalPathField`, `format`, `position?`, `cause` | `P field "<f>" path could not be parsed as <format><at>` | new |
| `SkProfileManifestFileError` | `problem: { kind: "unavailable"; reason } \| { kind: "parse"; position? }`, `cause` | `P the manifest path is unavailable: <reason>` / `P the manifest could not be parsed as YAML<at>` | new |
| `SkProfileManifestValueError` | `kind: "unknown-schema-sha" \| "duplicate-case-id" \| "unknown-profile-id"`, `values: readonly string[]` | today's exact text, raw values | new |
| `SkProfileNoProfilesError` | `field: "profilesDir"` | `P field "profilesDir" path directly contains no *.agent.yaml profile` | new |

`cause` is kept for debugging and never rendered. No class message carries a path.

## 3. Pure helpers (input-errors.ts)

| Function | Signature | Notes |
|---|---|---|
| `isAbsoluteManifestValue` | `(v: string) => boolean` | moved from src/cli/skprofile-diagnostics.ts, same regex |
| `cleanControlRuns` | `(v: string) => string` | moved, same regex |
| `defaultDisplayPath` | `(v: string) => string` | quoted *shown* |
| `echoManifestValue` | `(v: string) => string` | unquoted *echo* (FR-016) |
| `profileFileLabel` | `(dir: string, name: string, display: (v: string) => string) => string` | FR-012 label |
| `yamlErrorPosition` | `(error: unknown) => SkProfileTextPosition \| undefined` | reads `linePos[0]` only, duck-typed (no import of `yaml`) |
| `positionText` | `(pos?: SkProfileTextPosition) => string` | ` (line L, column C)` or empty |
| `invalidValueMessage`, `fileParseMessage`, `manifestFileMessage`, `noProfilesMessage`, `manifestValueMessage`, `profileReadProblem`, `parseProblem`, `runFailedMessage`, `failureToken` | see contracts §3-§4 | the template owners |

## 4. Adapter-facing shapes

```ts
// index.ts (adapter)
export interface RunOptions {
  readonly written?: Pick<SkProfileManifest, "profilesDir" | "activationConfigPath">;
  readonly displayPath?: (value: string) => string;
}

// profile.ts: AgentProfile.parseError keeps its type (string | undefined) and sentinel role;
// its content becomes a pathless reason: "is unavailable: <reason>" | "could not be parsed as YAML<at>".

// projection.ts
export interface ProjectionEntry {
  /* existing fields unchanged; output_path stays the resolved path */
  readonly written_output_path?: string;   // raw value; the loader always sets it ("" for an absent or non-string key);
                                           // optional only for hand-built test entries. Check uses written_output_path ?? output_path.
}
export function checkProjectionDrift(
  profiles: readonly AgentProfile[],
  entries: readonly ProjectionEntry[] | undefined,
  displayPath?: (value: string) => string,  // default defaultDisplayPath
): SkProfileFinding[];

// references.ts
export async function checkReferences(
  profiles: readonly AgentProfile[],
  doctrineRoot: string,
  activation?: string | { readonly path: string; readonly shown: string },
  cache?: DoctrineFileCache,
): Promise<SkProfileFinding[]>;

// schema.ts: ProfileSchemaCheck = (rawProfileYaml, label, profileId) => SkProfileFinding[]
// (second parameter renamed from filePath; callers pass the FR-012 label).
```

## 5. Raise sites

| Site | Today | After |
|---|---|---|
| manifest.ts `loadSkProfileManifest` read | `Error` with `"<abs>"` + errno | `SkProfileManifestFileError` unavailable, `classifyFsError(e, "file")` |
| manifest.ts `loadSkProfileManifest` parse | `Error` with `"<abs>"` + parser text | `SkProfileManifestFileError` parse, `yamlErrorPosition(e)` |
| manifest.ts `checkSkProfileManifestInput` | root + 3 paths | full §1 table |
| manifest.ts `validateManifest` | three plain `Error`s | `cases` via §1 sub-check; duplicate and unknown `profileId` → `SkProfileManifestValueError` |
| schema.ts unknown sha | plain `Error` | `SkProfileManifestValueError("unknown-schema-sha")` |
| references.ts `loadActivationConfig` | raw read/parse errors | `SkProfilePathUnavailableError` / `SkProfileFileParseError("activationConfigPath", "YAML")` |
| projection.ts `loadProjectionManifest` | `Error` with `"<abs>"` | `SkProfilePathUnavailableError` / `SkProfileFileParseError("projectionManifestPath", "JSON")` |
| projection.ts output check | `existsSync` + unguarded read (EISDIR escapes) | blank `written` → F6; one `readReportInputSync(output_path, "checked-file")`, failure classified → F5/F7/F8 |
| profile.ts `loadAgentProfile` | `parseError` = raw message | pathless reason (§4) |
| adapter index.ts `run()` | — | shape check first; `SkProfileNoProfilesError` last |

## 6. Flow (direct mode)

```
argv manifest ──► loadSkProfileManifest(abs) ──fail──► SkProfileManifestFileError ──► L10/L11 (shown = as typed)
        │ raw
        ▼
checkSkProfileManifestInput(raw) ──fail──► SkProfileManifestInputError ──► L1..L6
        │ input (as written)
        ├──────────────► RunOptions { written: input, displayPath: displayManifestPath }
        ▼                                     │
resolveSkProfileManifestPaths(input, dir)     │
        │ manifest (resolved)                 ▼
adapter.run(manifest, options):
  checkSkProfileManifestInput(manifest)            (library parity)
  prepareProfileSchema ──► ValueError L13 | Unavailable L7 | Digest L9
  loadProfileSet       ──► Unavailable L7 (profilesDir); per-file problems → F2/F3
  validateManifest     ──► ValueError L14/L15
  collectFindings:
     schema F1 · parse-errors F2/F3 · handoff · references (doctrine L7, activation L7/L8, F4)
     · context-sources · identity · projection (L7/L8, F5..F8)
  profiles = 0 && ok   ──► NoProfilesError L12
        │ result
        ▼
stdout report (findings already as-written) ──► --report / repo report (fold is a no-op on them)

any other throw inside adapter.run ──► L16 (token only)
```
