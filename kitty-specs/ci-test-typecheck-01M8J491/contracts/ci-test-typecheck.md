# CI test type-check contract

After a frozen dependency install on Node 22, `pnpm typecheck:tests` runs the repository’s strict TypeScript compiler against production source and every TypeScript file under tests, including unimported nested helpers. The command works offline and emits no files. A clean program exits zero. A type error produces a nonzero exit code and identifies the file, location and diagnostic. The existing production build and production-only typecheck retain their existing commands and outputs.

The CI workflow runs the command unconditionally after installation in the required build-test job on pull requests (including forks) and pushes to main. The step propagates compiler failure to `build + test (Node 22)`. Existing runtime suites, both built CLI smoke commands and the downstream `sonarcloud scan` retain their existing triggers and dependency order. The scan runs on pushes and same-repository PRs. Release continues to subscribe to successful CI on main.

Verify compiler coverage locally using the unimported helper assignment and the production CaseVerdict rename specified by SC-002 and SC-003. The existing discrimination-control Pick must diagnose the renamed field. Verify hosted enforcement on an ordinary clean PR by recording its head SHA, run URL, test-check step result and event-appropriate Sonar conclusion.
