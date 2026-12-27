# Quickstart: skprofile input diagnostics (#236)

All heavy commands (build, full suite) go through the heavy lock and are never nested:
`bash ~/.claude/skills/ocelle-implement/scripts/heavy.sh <command…>`.

## 1. Reproduce before and after at the CLI

Build first (`heavy.sh pnpm build`). Then work from a directory **outside** the repo, using a copy of the example. On this machine that is the session scratchpad with an `m236-` prefix; on Linux, `mktemp -d`.

```sh
REPO=/path/to/muster-skprofile-diag
W=$(mktemp -d)                      # Windows: a m236-<wp>- folder in the session scratchpad
cp -r "$REPO/examples/skprofile" "$W/ex"
cd "$W"

# missing field (US1-AC1)
sed -i '/^doctrineRoot:/d' ex/manifest.yaml
node "$REPO/dist/cli/index.js" skprofile run ex/manifest.yaml;        echo "exit=$?"
node "$REPO/dist/cli/index.js" skprofile run ex/manifest.yaml --json; echo "exit=$?"
#   before: muster: unexpected error: The "path" argument must be of type string. Received undefined   exit=2
#   after:  muster: spec-kitty-profile manifest: field "doctrineRoot" must be a non-empty path string (found: missing)   exit=2
#           (--json: stdout empty, same stderr line)

# unavailable, relative (US2-AC1)
echo 'doctrineRoot: ./nope' >> ex/manifest.yaml
node "$REPO/dist/cli/index.js" skprofile run ex/manifest.yaml; echo "exit=$?"
#   before: … adapter run failed: spec-kitty-profile references: doctrineRoot "<private absolute path>/nope" does not exist on disk
#   after:  muster: spec-kitty-profile manifest: field "doctrineRoot" path "./nope" is unavailable: does not exist

# blank profilesDir (C-005: was a false PASS, exit 0)
cp "$REPO/examples/skprofile/manifest.yaml" ex/manifest.yaml
sed -i 's/^profilesDir:.*/profilesDir: ""/' ex/manifest.yaml
node "$REPO/dist/cli/index.js" skprofile run ex/manifest.yaml; echo "exit=$?"
#   after:  … field "profilesDir" must be a non-empty path string (found: blank string)   exit=2

# absolute value with an apostrophe (PD-14)
cp "$REPO/examples/skprofile/manifest.yaml" ex/manifest.yaml
sed -i '/^doctrineRoot:/d' ex/manifest.yaml
echo "doctrineRoot: \"/srv/o'brien/nope\"" >> ex/manifest.yaml
node "$REPO/dist/cli/index.js" skprofile run ex/manifest.yaml; echo "exit=$?"
#   after:  … field "doctrineRoot" path "[absolute path]" is unavailable: does not exist   exit=2

# wrong kind (optional): profilesDir pointing at a file, schemaPath pointing at a directory
cp "$REPO/examples/skprofile/manifest.yaml" ex/manifest.yaml
sed -i 's/^profilesDir:.*/profilesDir: .\/manifest.yaml/' ex/manifest.yaml
node "$REPO/dist/cli/index.js" skprofile run ex/manifest.yaml; echo "exit=$?"
#   after:  … field "profilesDir" path "./manifest.yaml" is unavailable: is not a directory   exit=2

# clean example is unchanged (SC-004)
node "$REPO/dist/cli/index.js" skprofile run "$REPO/examples/skprofile/manifest.yaml"; echo "exit=$?"   # PASS, exit=0

cd / && rm -rf "$W"                # delete the copy as soon as the run is done
```

This section is also the SC-003 "packaged CLI" evidence: it runs the built `dist/cli/index.js` from a working directory outside the repo. Record the commands and their output in the WP log. Do not use UNC values (`\\server\share\…`) in the Windows pass: on Windows they trigger a real network lookup (PD-9).

`contracts/diagnostics.md` has every class and its example. `research.md` R1 has the full baseline matrix.

## 2. Targeted tests (fast, any platform)

```sh
pnpm vitest run tests/skprofile
pnpm vitest run tests/repo/run.test.ts tests/repo/dispatch.test.ts   # SC-006 repo-mode pins + repo dispatch (before and after IC-03)
pnpm typecheck && pnpm typecheck:tests
```

FR-004 Windows evidence: run `pnpm vitest run tests/skprofile` on Windows and record the result in the WP log (the UNC CLI case is skipped there by design).

Red-first: every new test file is first run against the source as it stands before its concern's fix, with any new module present as a skeleton (an import error of a missing module is not evidence). It must fail per case for the stated reason (a raw `TypeError`, a silent pass for a blank value, a leaked path, the wrong exit code or prefix) before the fix lands. Record that failing output in the WP log.

## 3. Full suite (Linux or WSL only)

The Windows baseline has about 67 path-related failures, so the full suite is verified on Linux (CI: ubuntu-latest, Node 22). In WSL, run one `set -euo pipefail` script that installs Node 22 and pnpm, clones or copies the branch, and runs `pnpm install --frozen-lockfile && pnpm build && pnpm test && pnpm typecheck:tests`. Wrap it in `heavy.sh`, and delete the WSL copy afterwards. A known flaky case is `check-rubric-citations` determinism, which fails in the full run and passes alone. Rerun it alone before treating it as a regression.
