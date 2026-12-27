# Packaged release smoke

The four Cucumber scenarios run the installed candidate’s valid persona, required-voice failure, packaged CTS suite, and single graded verbosity trial. A genuine model noncompliance grade may pass the smoke assertion when the observed word count, threshold, grade and native exit agree.

Run locally in a clean checkout with a populated pnpm store, supplying fresh private directories. For example:

```sh
export RELEASE_SOURCE="$(git rev-parse HEAD)" RELEASE_VERSION=2.0.0
export GITHUB_RUN_ID=1 GITHUB_RUN_ATTEMPT=1 SMOKE_MODE=rehearsal
export SMOKE_INPUT="$(mktemp -d)/input" SMOKE_EVIDENCE="$(mktemp -d)/evidence"
export GITHUB_OUTPUT="$(mktemp)"
node scripts/release-smoke.mjs --mode rehearsal --source-sha "$RELEASE_SOURCE" --version "$RELEASE_VERSION" \
  --store-dir "$(dirname "$(pnpm store path)")" --evidence "$SMOKE_INPUT"
export CANDIDATE_INTEGRITY="$(sed -n 's/^integrity=//p' "$GITHUB_OUTPUT")"
node scripts/release-smoke-evidence.mjs
```

With new directories, use `--mutation invalid-persona-native-exit` and set `SMOKE_MUTATION=invalid-persona-native-exit` to rehearse the regression. Both commands exit 1 when the faulty candidate accepts the broken persona. All four scenarios still execute.

The evidence bundle contains sanitized smoke.json, cases.xml, coverage.json, receipt.json and test-report.md. Coverage reports how many scenarios exercised their assertions and how many passed. Each JUnit test carries observation-sha256 over its native result. The verifier checks the original bounded XML before issuing the receipt. The receipt binds candidate SHA, forecast version, package integrity, workflow run/attempt, mode, mutation, and measured outcomes. Admission also requires the independent measurement digest, successful smoke, and an identified successful artifact upload.

PRs targeting dev run two synthetic rehearsals from the head SHA with read-only permissions. Their final check verifies both uploads, distinct tarballs and expected outcomes before reporting spy calls. Official publication uses controlled mode and retains the release workflow's candidate, credential, and provenance checks. Controlled execution requires the approved HTTPS origin, model, key and enabled setting on the smoke step. The PR workflow uses no release credentials or provider.

For package custody, `--candidate-dir <new-directory>` retains the tested bytes as `candidate.tgz` after checking their SHA-512 again. The controlled candidate build runs the package’s prepublishOnly lifecycle against the forecast version before packing and installing it. A healthy retained rehearsal exercises the same lifecycle. The release job downloads only the artifact ID emitted by its own controlled smoke job; the evidence receipt separately binds run, attempt, source, version and package SHA-512. The registry integrity check compares a newly published version with the admitted archive.

The PR rehearsal uploads its two packages separately from the evidence bundles and downloads them by immutable ID. The harmless publisher stub receives only a validated archive. Substituting the regressed archive for the healthy archive, while keeping the same commit, version and healthy receipt, must leave both publisher spies untouched.
