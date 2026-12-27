# Quickstart: skprofile manifest hygiene

## 0. Conventions

- pnpm is not on PATH on the Windows box: use `npx -y pnpm@10.27.0 …`.
- Run builds and tests only through the heavy lock: `bash ~/.claude/skills/ocelle-implement/scripts/heavy.sh <command>` (never nested).
- Probe copies go under the session scratchpad and are deleted once the run is done. Check for junctions and symlinks before deleting recursively.

## 1. Before / after by hand (built CLI)

```sh
heavy.sh npx -y pnpm@10.27.0 build
# copy examples/skprofile/ to a fresh temp dir, cd into it, edit manifest.yaml, then:
node <repo>/dist/cli/index.js skprofile run manifest.yaml; echo "exit $?"
```

| Edit to the copy | Before (415bda9) | After (contracts/diagnostics.md) |
|---|---|---|
| `cases: [{}]` | PASS, exit 0 | L5b `field "cases[0].id" … (found: missing)`, exit 2 |
| `cases: []` | `… cases must be a non-empty array`, exit 2 | L4 `(found: empty list)`, exit 2 |
| `schemaSha: 5` | `unknown schemaSha: 5`, exit 2 | L3 `(found: number)`, exit 2 |
| `activationConfigPath:` (null) | `unexpected error: The "path" argument …`, exit 2 | L6 `(found: null)`, exit 2 |
| `activationConfigPath: ./act.yaml` with `x: [a` | multi-line parser error, exit 2 | L8 `… "./act.yaml" could not be parsed as YAML (line 2, column 1)`, exit 2 |
| `activationConfigPath: ./act.yaml` with `foo: 1` | warning with `"<abs>"`, exit 0 | F4 with `"./act.yaml"`, exit 0 |
| `profilesDir: ./empty` (empty dir) | PASS across 0 profiles, exit 0 | L12, exit 2 |
| append `bogus: 1` to a profile | `[error] … (root): <abs>: must NOT …`, exit 1 | F1 `"./profiles/architect.agent.yaml": must NOT …`, exit 1 |
| run `skprofile run nope.yaml` | `cannot read … "<abs>": ENOENT …`, exit 2 | L10 `path "nope.yaml" is unavailable: does not exist`, exit 2 |
| directory as manifest, outside cwd, with `--report rep` | `cannot read … "<abs>": EISDIR …` plus `could not write report: EISDIR …`, exit 2 | one L10 line, stopped report written, exit 2 |
| untouched | PASS, exit 0 | PASS, exit 0 (SC-003) |

Repo mode (`muster run --config config.yaml` with `layers: { skprofile: profile/manifest.yaml }`): blank id and an empty `profilesDir` go from exit 0 to exit 2; `[{}]` stays exit 2, and its stderr no longer says `report publication failed`.

## 2. Targeted tests (Windows is fine)

```sh
heavy.sh npx -y pnpm@10.27.0 vitest run tests/skprofile
heavy.sh npx -y pnpm@10.27.0 typecheck
heavy.sh npx -y pnpm@10.27.0 typecheck:tests
heavy.sh npx -y pnpm@10.27.0 vitest run tests/report tests/repo   # compare with the Windows baseline at 415bda9
node scripts/check-rubric-citations.mjs        # WP03, WP04: must exit 0 (plan PD-13)
```

At baseline all 16 `tests/skprofile` files pass on Windows (research.md R7). Exact per-package gates: plan "Work packages".

## 3. Claims that need Linux (WSL or CI)

- **SC-003**: the full offline suite, `heavy.sh npx -y pnpm@10.27.0 test`. Windows has about 67 baseline failures.
- **Legacy byte corpus**: `tests/report/legacy-compatibility.test.ts` (the re-pinned `skprofile-fail` rows, plan PD-12). It fails on Windows at baseline (path token joins).
- **C-003 repo pins**: `tests/repo/run.test.ts`. It has baseline path failures (compare by test title with the T001 list) on Windows, unrelated to this mission; judge the new pins on Linux.
- **Unreadable by permission**: the POSIX `chmod` variants (`it.skipIf(win32)`). The cross-platform proof is the `vi.mock("node:fs")` / `vi.mock("node:fs/promises")` `EACCES` injection, which runs everywhere.
- **UNC values** in CLI tests are skipped on win32 (no SMB lookup, #236 PD-9).
- **NFR-001 on both platforms**: the textual fold makes output byte-identical. The Windows-side evidence is `tests/skprofile` on Windows plus the `C:\x` / `\\srv\share\x` unit inputs, which also run on Linux.

## 4. Leak proof (SC-001)

Run the CLI matrix from a temporary working directory whose name holds a space and an apostrophe (for example `mkdtemp(join(tmpdir(), "it's a dir-"))`). Assert with `assertNoPathLeak(text, [dir])` separately on stdout, stderr and the `--report` file, for plain, `--json` and `--report` runs. Use `assertNoRawErrorText` for input-error lines only (plan PD-4).
