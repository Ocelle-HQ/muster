# Verify the worked example

From the repository root, use Node 22 and pnpm 10.27.0. Install with pnpm install --frozen-lockfile and run pnpm build. After WP03, invoke the built binary:

```sh
node dist/cli/index.js resolve examples/resolve-field-provenance/Soul.md --profile chat --explain voice.verbosity
node dist/cli/index.js resolve examples/resolve-field-provenance/Soul.md --profile chat --output-format json
node dist/cli/index.js resolve examples/resolve-field-provenance/with-state/Soul.md --state quiet --explain voice.verbosity
```

Expect 55 → 35 → 20 in the first trace, with the root’s profile_overrides.chat.voice.verbosity marked winner. Compare voice.verbosity in the second command. The third identifies the referenced author file and state.states.quiet.voice.verbosity. WP03 checks the exact fixture and commands. Run the repository’s frozen-install, pnpm typecheck, pnpm typecheck:tests, pnpm build, pnpm test and built CLI check/CTS smoke gates from .github/workflows/ci.yml; serialize heavy commands under the mission wrapper.

WP03 verifies both example trees using only files in the npm package allowlist. Check every nested reference exists within the shipped inputs, open the winning file named by each command and verify that its authored path contains the printed value. The inherited-state check opens the referenced author file.
