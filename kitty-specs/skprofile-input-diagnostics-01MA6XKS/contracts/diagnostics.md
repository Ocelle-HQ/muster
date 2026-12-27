# Contract: `muster skprofile run` input diagnostics (#236)

## Stream and exit behaviour (FR-006, #228 convention)

For every diagnostic below, with or without `--json`:

- **stdout** is exactly empty: no partial report and no JSON error object.
- **stderr** is exactly one line, `muster: <message>\n`, and it is byte-identical with and without `--json`.
- **exit code** is `2`.
- No `unexpected error:`, `TypeError`, stack frame or errno token (`ENOENT`, `EISDIR`, `ENOTDIR`, `EACCES`, …) appears. No report is captured (`--report` writes nothing for this layer, because capture runs only after a successful adapter run).

The path is `ExecutionError` → top-level handler (index.ts:3516-3517). No new exit code, stream or envelope is added.

## Message templates

`<field>` ∈ `profilesDir`, `schemaPath`, `doctrineRoot`. `<shown>` is the display value of the **pre-resolution** manifest value (PD-14):

1. If the raw value starts with an absolute prefix (POSIX `/` but not `//`, a drive letter `X:\` or `X:/`, or a backslash UNC `\\`), `<shown>` is exactly `"[absolute path]"`, whatever else the value contains, quotes included.
2. Otherwise control-character runs become one space, the result is wrapped in `"…"`, and it is passed through `portableDiagnosticText`. A relative value is therefore echoed as written, quotes included (`./it's` ⇒ `"./it's"`).

Residuals (PD-13, the operator's own literal): `//host/x`, `\rooted\x`, drive-relative `C:foo`, bare `C:` and a leading-space single segment such as `" /srv"` are echoed as written. A relative value with an embedded absolute tail is folded up to the first quote (`./x /srv/o'b/y` ⇒ `"./x [absolute path]'b/y"`). An embedded multi-segment absolute substring without a quote is folded by the helper (`x /srv/app/y` ⇒ `"x [absolute path]"`). A value with a leading space or control character plus a quote (`" /srv/o'brien/x"`) is only partly folded by the helper path; these are accepted residuals of operator-typed, relative-looking values (R5-n1).

For a `doctrineRoot` subtree that cannot be listed (nested unreadable), the line names `doctrineRoot` and shows the `doctrineRoot` value as written, not the subtree.

| Class | Fixed phrase | Template (text after `muster: `) | Example |
|---|---|---|---|
| INVALID-ROOT (FR-010) | `must be a mapping` | `spec-kitty-profile manifest: the manifest root must be a mapping (found: <root-type>)` | `spec-kitty-profile manifest: the manifest root must be a mapping (found: empty or null document)` |
| INVALID-FIELD (FR-001/002/008) | `must be a non-empty path string` | `spec-kitty-profile manifest: field "<field>" must be a non-empty path string (found: <type>)` | `spec-kitty-profile manifest: field "doctrineRoot" must be a non-empty path string (found: missing)` |
| UNAVAILABLE, absent (FR-004) | `is unavailable` | `spec-kitty-profile manifest: field "<field>" path <shown> is unavailable: does not exist` | `spec-kitty-profile manifest: field "doctrineRoot" path "./nope" is unavailable: does not exist` |
| UNAVAILABLE, absolute value (BD-4, PD-14; also with `'` or `"` in the value) | `is unavailable` | same | `spec-kitty-profile manifest: field "doctrineRoot" path "[absolute path]" is unavailable: does not exist` |
| UNAVAILABLE, wrong kind (dir field) | `is unavailable` | `… path <shown> is unavailable: is not a directory` | `spec-kitty-profile manifest: field "profilesDir" path "./manifest.yaml" is unavailable: is not a directory` |
| UNAVAILABLE, wrong kind (schemaPath) | `is unavailable` | `… path <shown> is unavailable: is a directory, not a file` | `spec-kitty-profile manifest: field "schemaPath" path "./profiles" is unavailable: is a directory, not a file` |
| UNAVAILABLE, unreadable (SHOULD) | `is unavailable` | `… path <shown> is unavailable: cannot be read` | `spec-kitty-profile manifest: field "doctrineRoot" path "./doctrine" is unavailable: cannot be read` |
| DIGEST (FR-004 last bullet) | `schema digest mismatch` | `spec-kitty-profile adapter run failed: schema digest mismatch at <shown>: SHA-256 <hex> is not trusted for <schemaSha>` | `spec-kitty-profile adapter run failed: schema digest mismatch at "./agent-profile.schema.yaml": SHA-256 36ae…3359 is not trusted for ebfbaddd653789417f89b040320ccfe452f15424` |

The DIGEST example abbreviates the digest (`36ae…3359`). The real line prints all 64 hex characters.

Vocabularies:

- `<type>`: `missing` · `null` · `number` · `boolean` · `list` · `mapping` · `blank string`.
- `<root-type>`: `empty or null document` · `number` · `boolean` · `string` · `list`.

The value is never echoed for INVALID-* classes.

Default `.message` of the adapter error objects (library callers, no CLI): the same templates **without** the `path <shown>` / `at <shown>` part, for example `spec-kitty-profile manifest: field "doctrineRoot" path is unavailable: does not exist` and `schema digest mismatch: SHA-256 <hex> is not trusted for <schemaSha>`. They never contain a resolved path.

## Ordering (FR-013)

1. Manifest read/parse (unchanged).
2. INVALID-ROOT.
3. INVALID-FIELD for `profilesDir`, `schemaPath`, `doctrineRoot`, in that order.
4. Adapter, unchanged order: `unknown schemaSha` (unchanged text) → schemaPath UNAVAILABLE/DIGEST → profilesDir UNAVAILABLE → `cases` checks (unchanged text) → doctrineRoot UNAVAILABLE.

The first failure is the only line.

## Unchanged (byte-stable)

- Every valid input: the report, findings and exit code (C-002, FR-009).
- `cannot read spec-kitty-profile manifest: …` (deferred, BD-5).
- `unknown schemaSha: …` and all `cases` messages (deferred).
- Any other adapter error: `spec-kitty-profile adapter run failed: <message>`.
- Repo mode (`muster run`): `Repository input "<label>" …` lines from repo-inputs.ts (FR-011). Repo mode dispatches a valid captured manifest through `doSkProfileRun`, so the UNAVAILABLE and DIGEST lines above also appear there; INVALID-* cannot, because repo-inputs.ts rejects those values first.
