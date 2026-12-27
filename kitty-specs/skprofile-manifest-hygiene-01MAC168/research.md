# Research: skprofile manifest hygiene

All probes ran on 2026-12-21 against the built CLI and sources at `origin/dev` 415bda9 (`dist/` built after the last `src` change), on Windows 10 with Node 23.11.0 and yaml 2.9.1. They used temporary copies of `examples/skprofile/` under the session scratchpad, run from that copy as working directory, so no command was run from the repo. The copies were deleted afterwards (no reparse points found). `<S>` below stands for the scratch directory that was printed.

Ordered by risk: R1 and R2 are the assumptions the design stands on.

## R1 — The pathless fallback plus typed errors keep every existing pin (riskiest)

**Question.** FR-013 replaces the generic `adapter run failed: <message>` line with a pathless one. Do the messages that reach the CLI only through that fallback today, and the tests that pin them, survive?

**Evidence: what goes through the fallback today** (built CLI, direct mode):

| Input | Line today | Exit |
|---|---|---|
| `schemaSha: nope` | `muster: spec-kitty-profile adapter run failed: unknown schemaSha: nope; use a supported upstream commit` | 2 |
| `schemaSha: "<S>/x\ny"` | same line, `<S>/x` and a raw newline echoed | 2 |
| duplicate ids `a`, `a` | `muster: spec-kitty-profile adapter run failed: spec-kitty-profile manifest: duplicate case.id "a"` | 2 |
| `profileId: ghost` | `… case "a" references unknown profileId "ghost"` | 2 |
| `cases: []` | `… spec-kitty-profile manifest: cases must be a non-empty array` | 2 |
| bad activation YAML | `… adapter run failed: Flow sequence in block collection … at line 2, column 1:` plus a code frame with file content | 2 |
| bad projection JSON | `… projection manifest: could not parse "<S>\p-…\p.json" as JSON: Expected property name or '}' in JSON at position 2 (line 1 column 3)` | 2 |
| `activationConfigPath: 42` | `muster: unexpected error: The "path" argument must be of type string. Received type number (42)` | 2 |

**Evidence: pins** (grep of `tests/` for every affected phrase): cli.test.ts:96, :122, :292; schema.test.ts:95, :111; manifest.test.ts:123, :128, :133; unavailable-paths.test.ts:214; projection.test.ts:286, :292; input-diagnostics-cli.test.ts:329; manifest-input.test.ts:183-186. Outside tests/skprofile (found by the post-plan squad): the legacy byte corpus pins the F1 schema-violation text with a `{{MUSTER_ORIGINAL_CHECKOUT}}` path in the `skprofile-fail` rows (tests/report/fixtures/legacy-expected.json:235-243, legacy-matrix.json:28); tests/report/binding-static-sources.test.ts:210-260 runs `adapter.run` on the resolved example and asserts recorded projection sources. Otherwise no test pins the changed phrases (`could not read`, `could not parse`, `adapter run failed`, `non-empty array`, `does not exist on disk`, `exposes neither`, `unknown schemaSha`, `duplicate case.id`, `unknown profileId`, `unexpected error`).

**Finding.** A pathless fallback alone would break cli.test.ts:292 and lose the three kept wordings. With `SkProfileManifestValueError` (plan PD-3) the default message stays today's exact text, and the CLI renders the same text with echoed values. So :292, schema.test.ts and manifest.test.ts stay green, and only the pins in plan PD-12 flip, each in the work package that turns it red. cli.test.ts:122 stays green through WP02 (the old fallback still prefixes `adapter run failed`) and flips in WP03, together with the legacy re-pin.

**Decision.** Typed errors for every message the spec keeps; L16 only for the rest. See plan PD-3, PD-4, PD-12.

## R2 — As-written values can reach adapter findings without an adapter → `src/cli` import

**Question.** Findings are built in the adapter from resolved paths. The display rule (`displayManifestPath`) lives in `src/cli` and uses `portableDiagnosticText` from `src/cli/report/static.ts`. How do the values and the rule get in?

**Evidence.**

- `RunOptions` in the adapter's index.ts is an empty, reserved interface (index.ts:48). The only caller is `doSkProfileRun` at src/cli/index.ts:2884 (`adapter.run(manifest)`). Repo mode reaches the same call in-process (repo-dispatch.ts:57-67 → `runCli`).
- tests/skprofile/boundary-guard.test.ts checks module specifiers with the TypeScript pre-processor. A function value passed at run time adds no specifier.
- Report fold probe (`portableDiagnosticText` from `dist/cli/report/static.js`, with a locator that would rewrite any absolute path): all five candidate finding texts came back **unchanged**: `"profiles/architect.agent.yaml": must NOT have …`, `"[absolute path]/architect.agent.yaml": …`, `activation config "./act.yaml" exposes neither …`, `… output_path "./x/y.md" does not exist on disk`, `"profiles/a b'c.agent.yaml": cannot be read`. So stdout and `--report` show the same text.
- `displayManifestPath` probe: `./profiles` → `"./profiles"`, `C:\x` → `"[absolute path]"`, `/srv/x` → `"[absolute path]"`, `a\nb` → `"a b"`, `../up` → `"../up"`, `profiles/` → `"profiles/"`, `./x /srv/o/y` → `"./x [absolute path]"`.
- The adapter-side leak sites (grep for interpolated path variables): schema.ts:101 (`${filePath}:`), references.ts:340 (activation), projection.ts:179 (`output_path`), profile.ts:159 (`parseError` = raw parser or errno message), plus the throw sites in manifest.ts:73/79 and projection.ts:113/121. identity.ts uses file-name stems only.

**Decision.** `RunOptions { written, displayPath }` (plan PD-7). The adapter's default display (`defaultDisplayPath`: prefix check + control runs) lives in input-errors.ts, and the CLI's `displayManifestPath` is rebuilt on it with the same output.

**Rejected.** Copying the fold into the adapter (a second redaction owner); rewriting finding text in the CLI afterwards; adding fields to `SkProfileManifest`.

## R3 — yaml `logLevel` (FR-017)

**Evidence** (yaml 2.9.1, `parse("a: 1\nextra: !foo bar\n", opts)`):

| `opts` | Result | stderr |
|---|---|---|
| none | `{"a":1,"extra":"bar"}` | `(node:PID) [TAG_RESOLVE_FAILED] YAMLWarning: Unresolved tag: !foo at line 2, column 8:` plus a code frame |
| `{ logLevel: "error" }` | same value | nothing |
| `{ logLevel: "silent" }` | same value | nothing |

But `parse("a: [b\nc: d\n", { logLevel: "silent" })` **returns `{"a":["b"],"c":"d"}` instead of throwing**: `silent` also swallows parse errors.

**Decision.** `{ logLevel: "error" }` at all five adapter parse sites; `"silent"` is forbidden (plan PD-11). Tests spy on `process.emitWarning` or listen to `process.on("warning")`.

## R4 — Parser detail (FR-006, FR-007, FR-012)

**Evidence.**

- `YAMLParseError` (syntax, `BAD_INDENT`; duplicate key, `DUPLICATE_KEY`) carries `linePos: [{line, col}, …]`, and its `message` holds a code frame quoting file content. A probe with `y: /home/secret/path` on line 2 showed the path inside the message.
- A nested-alias bomb throws `ReferenceError: Excessive alias count indicates a resource exhaustion attack` with **no `linePos`**.
- `JSON.parse` (V8 in Node 23): `Expected property name or '}' in JSON at position 2 (line 1 column 3)`, `Unexpected end of JSON input` (no position), `Unexpected token 'o', "nope /home/u/x" is not valid JSON` (**quotes content**). The wording and the presence of a position differ between messages, and between V8 versions.

**Decision.** YAML keeps line and column from `linePos[0]` only, when present; JSON keeps nothing. No parser message text anywhere.

## R5 — Repo mode today (C-003, carried item 3)

**Evidence** (`muster run --config config.yaml`, `layers: { skprofile: profile/manifest.yaml }`, example copy):

| Manifest change | Exit | stderr |
|---|---|---|
| none | 0 | — |
| `cases: [{}]` | **2** | `muster: skprofile: report publication failed: report failed v1 validation` + `repository report cohort is incomplete` |
| `cases: [abc]` | 2 | same |
| `cases: [{id: 1}]` | 2 | same |
| `cases: [{id: "  "}]` | 0 | — |
| `profilesDir: ./empty` (empty folder) | 0 | — |
| unrecognized activation config | 0 | — |

**Finding.** `[{}]` already exits 2 in repo mode, which spec C-003 does not list (erratum, plan PD-14). Repo mode prints `Repository reports: "<absolute path>"` on stdout. That is the repo-run surface, out of scope under C-001/NFR-001 ("`muster skprofile run`").

## R6 — Line citations into src/cli/index.ts (carried item 10)

**Evidence.** `scripts/check-rubric-citations.mjs` requires each cited symbol to be inside the cited line range. tests/scripts/check-rubric-citations.test.ts:238-240 runs it on the real corpus. Citations into `src/cli/index.ts`: a2a-card-input.md (`:549-555`, `:556`, `:1950-1992`, `:1980-1982`, `:1999-2030`, **`:3549`** = `exitCode = 2;`) and recorded-gaps.md (`:1019-1027`, `:1927-1931`, `:2122`, `:2495`, `:2636`). The checker exits 0 at baseline. No citation points into adapter files or skprofile-diagnostics.ts.

**Decision.** Plan PD-13: no new lines above `doSkProfileRun` (L2863); re-point `:3549` if the net count changes; run the checker.

## R7 — Windows baseline of the touched suites

**Evidence.** Under `heavy.sh`, `vitest run tests/skprofile tests/scripts/check-rubric-citations.test.ts tests/repo/run.test.ts` gave **all 16 `tests/skprofile` files passing on Windows**. Three tests in tests/repo/run.test.ts fail at baseline (report output aliases, enumerated manifest directory, absolute config path verbatim; all path-shaped Windows failures). The rubric real-corpus test timed out once at 5 s under load and passed on rerun.

**Consequence.** `tests/skprofile` is a valid Windows gate per work package. tests/repo/run.test.ts and the full suite need Linux (quickstart.md §3).

## R8 — FR-013 tokens versus the leak helper

**Evidence.** tests/skprofile/leak-helper.ts:73 `RAW_ERROR_TOKENS = ["unexpected error", "TypeError", "ENOENT", "EISDIR", "ENOTDIR", "EACCES"]`. FR-013 allows `(EISDIR)` or `(TypeError)` after the fallback line.

**Decision.** The helper is unchanged. L16 tests assert the exact line plus `assertNoPathLeak`, and every input-error test keeps `assertNoRawErrorText` (plan PD-4).

## R9 — Baseline rows re-confirmed

The probe reproduced these spec rows exactly: untouched example PASS/0; `cases: []` exit 2; `[{}]` and blank id **PASS, exit 0**; `activationConfigPath: 42` → `unexpected error`; unrecognized activation config exit 0; schema violation exit 1; unparseable profile and a profile that is a directory exit 1; zero profiles **PASS across 0 profile(s), exit 0**; zero profiles with an unknown `profileId` → the unknown-`profileId` line, exit 2; manifest absent / directory / unparseable → `cannot read spec-kitty-profile manifest: … "<S>\…"` with errno text or a code frame quoting `/home/secret`.

## Carried-to-plan answers (spec.md)

| Item | Answer |
|---|---|
| FR-016 messages through the fallback | Typed `SkProfileManifestValueError`, rendered before FR-013 (R1, plan PD-3) |
| FR-012 line/column may be missing; control chars in file names | `positionText` only when `linePos[0]` exists (R4); `profileFileLabel` cleans the name (plan PD-8) |
| C-003 repo list and `[{}]` | Exits 2 today (R5); erratum reported (plan PD-14) |
| As-written values into findings without an adapter → cli import | `RunOptions { written, displayPath }` (R2, plan PD-7) |
| Parser detail in FR-006/FR-007 | YAML line/column only; JSON none (R4, plan PD-5) |
| FR-014 reason wording | contracts/diagnostics.md F6-F8 (plan PD-9) |
| FR-015 placement | End of `run()`, `profiles.length === 0 && ok` (plan PD-10) |
| Library entry point stays loud | `run()` calls the shape check first; typed errors (plan PD-15) |
| Pins that flip | plan PD-12 table, one owner each |
| index.ts line citations | R6, plan PD-13 |
