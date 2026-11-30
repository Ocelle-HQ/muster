---
work_package_id: WP01
title: Enforce the strict test compiler gate
dependencies: []
requirement_refs:
- FR-001
- FR-002
- FR-003
- NFR-001
- C-001
- C-002
- C-003
tracker_refs: []
planning_base_branch: feat/ci-test-typecheck
merge_target_branch: feat/ci-test-typecheck
branch_strategy: Planning artifacts for this mission were generated on feat/ci-test-typecheck. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/ci-test-typecheck unless the human explicitly redirects the landing branch.
subtasks:
- T001
- T002
- T003
- T004
- T005
- T006
agent: "codex"
history: []
agent_profile: node-norris
authoritative_surface: .github/workflows/ci.yml
create_intent:
- tsconfig.tests.json
- tests/cassette/assert-tool-client.ts
- scripts/check-register-schema.d.mts
- scripts/check-rubric-citations.d.mts
execution_mode: code_change
model: gpt-6.2-sol
owned_files:
- tsconfig.tests.json
- package.json
- vitest.config.ts
- AGENTS.md
- .github/workflows/ci.yml
- tests/cassette/discrimination-control.test.ts
- tests/a2a/behavioral-runner.test.ts
- tests/adapters/openclaw-sop/runner.test.ts
- tests/cassette/client-tools.test.ts
- tests/cassette/client.test.ts
- tests/cassette/assert-tool-client.ts
- tests/tools/unit/selection.test.ts
- tests/unit/canonical-json.test.ts
- tests/unit/keyspace.test.ts
- tests/unit/memory/privacy.test.ts
- tests/unit/skills-adapter.test.ts
- tests/unit/skills-trigger.test.ts
- tests/scripts/check-register-schema.test.ts
- tests/scripts/check-rubric-citations.test.ts
- scripts/check-register-schema.d.mts
- scripts/check-rubric-citations.d.mts
role: implementer
tags: []
shell_pid: "11503"
---
# WP01 — Enforce the strict test compiler gate

## ⚡ Do This First: Load Agent Profile

Load node-norris via /ad-hoc-profile-load or the mission’s resolved profile loader. Read this prompt, the approved specification, plan, research inventory, and the shared-file protocol, hand-back and orchestration sections of tasks.md before editing.

## Branch strategy and ownership

The orchestrator materializes the lane from lanes.json using the mission handle ci-test-typecheck-01M8J491. The action entry point is `spec-kitty agent action implement WP01 --agent codex --mission ci-test-typecheck-01M8J491`. Planning and WP integration target feat/ci-test-typecheck; the mission PR targets main.

Independent review routes to reviewer-renata on gpt-6.2-astra. Work only in the allocated lane. No Git or GitHub writes by the implementer, including commits, checkout, rebase, push, PR actions or status transitions. All staging and merges belong to the orchestrator. Record out-of-map needs before editing. Use session scratch names prefixed muster106-wp01- (reviewer muster106-rev-wp01-). Keep private keys, personal email addresses and private home paths out of tracked evidence. Use heavy once at top level for heavy commands, one job at a time.

The only optional new helper is tests/cassette/assert-tool-client.ts. Add it only if the two cassette files need to share a checked capability assertion. The two module-specific .d.mts files are the only new script type declarations. src/**, tsconfig.json, pnpm-lock.yaml, action pins, the release workflow and public type signatures remain unchanged in the delivered product diff. Test-file edits in the ownership list require a documented diagnostic or the named comment correction. Additional tests are outside this WP.

## T001 — Establish controls and comparison evidence

1. Identify the actual baseline revision. The design probe used b5fd4d85e51a3993d4d20e06d1d1c1c36476bff3, Node v22.23.5, pnpm 10.27.0, TypeScript 6.0.3 and Vitest 4.1.9. Use the frozen pnpm install. Refresh evidence if main has changed under an overlap.
2. In an isolated baseline copy, plant `const x: string = 12345;` in tests/cassette/discrimination-control.test.ts. Capture `pnpm typecheck` (baseline 0) and `heavy pnpm exec vitest run --typecheck tests/cassette/discrimination-control.test.ts`. This sandbox first hit a Wasm memory reservation error. Its successful control used `NODE_OPTIONS=--disable-wasm-trap-handler heavy pnpm exec vitest run --typecheck tests/cassette/discrimination-control.test.ts`, exit 0 and “Type Errors  no errors”. Record environment failures separately and apply the flag only where needed.
3. Run the temporary inclusive compiler project in research.md. Require TS2322 in that test and a nonzero status. Restore the file in scratch; require the planted TS2322 to disappear and record every remaining located diagnostic. Original inventory had 45 across 12 files.
4. In a clean baseline build directory run the production build. Record exit status, sorted dist paths and hashes by relative path for every .d.ts and the RFC1 schema. Prior scratch evidence showed exit 0, 298 emitted paths and 100 declaration/schema digests. These observed counts describe that revision. Compare like-for-like on the actual merge base.
5. The following paths are relative to the external session scratch root (the work directory outside the mission checkout): typecheck-106-red.zpXlnS (evidence.txt and compiler/Vitest logs), typecheck-106.mleMx2/strict.log and typecheck-106-build-baseline.V6OMG5 (build.exit, emitted-paths.txt, declarations-and-schema.sha256). Use fresh scratch copies for reproductions and keep raw logs local.

## T002 — Define the command

Add tsconfig.tests.json extending ./tsconfig.json. Override rootDir to ".", noEmit to true, include both src/**/*.ts and tests/**/*.ts, and replace inherited exclusions with dist and node_modules. Preserve inherited strict compiler and NodeNext settings. In package.json add only scripts.typecheck:tests with value `tsc --noEmit -p tsconfig.tests.json`. Retain the production-only typecheck and existing build scripts.

Remove the ineffective typecheck block in vitest.config.ts and preserve runtime test discovery and V8 coverage. In AGENTS.md distinguish production and test commands. Run the new command to reproduce the diagnostic inventory before repairs.

## T003 — Repair adapter, cassette and fixture assertions

Update only the obsolete wiring comment in tests/cassette/discrimination-control.test.ts. Preserve ReplayVerdict and its original Pick of id, passed and stale.

Work through the matching rows of research.md, retaining assertion intent and noting focused runtime cases for each correction.

- In the A2A runner test, keep the forbidden system-role check plus the original positive order/count assertions. In the SOP runner test, narrow unknown transcripts with checked shapes; preserve content, redaction, endpoint and measured-duration assertions.
- In both cassette client tests, refine the returned client by checking that chatWithTools is callable and use the existing ToolChatClient contract. Keep positive and absent capability checks, replay misses, request isolation and identity assertions. Narrow exchange.kind before accessing chat opts. Scope any shared helper to the optional cassette path named above.
- In tools selection fixtures use the Node 22 import attribute syntax for the same JSON fixtures. Use the named Ajv2020 export in canonical-json, and give the keyspace fixture an accurate shape permitting a deliberately absent voice.
- In memory privacy, declare the mock’s real input before inspecting calls. In skills-adapter pass strict in the two public adapter calls and retain base in direct validateSkill calls. In skills-trigger obtain types from their defining export. Preserve existing assertions for every fixture.
- Use research.md counts to reconcile each compiler group. Run focused affected Vitest cases, record exact files and count lines, and investigate changes in control flow or case count. Retain overlapping assertions that have landed upstream.

## T004 — Type script contracts and reconcile inventory

Derive adjacent .d.mts declarations from the actual .mjs exports of check-register-schema and check-rubric-citations. Check parameter defaults, optionality and return branches, including sparse parsed entries for malformed input. Verify test callbacks infer their element types. Inspect both test files and change them only when directly required for accurate typing. Run these script suites with their existing process and fixture cases.

Account for every baseline diagnostic in review evidence by file, diagnostic code, specific correction and preserved assertion or guard. Rerun the compiler to zero. Broad casts, ambient wildcard declarations, diagnostic directives, disabling strictness, removing meaningful assertions and excluding helpers do not remedy a diagnostic.

## T005 — Wire and challenge the gate

Insert `pnpm typecheck:tests` as an ordinary unconditional step after the frozen installation in build-test. Keep failure propagation through the existing job on all PRs, including forks, and pushes to main. Verify CI name and triggers, both check names, both smoke commands, Sonar dependency and fork predicate, coverage/quality gate and Release workflow subscription. Preserve action SHA pins and ruleset 17756364.

Compare normalized absolute paths from `pnpm exec tsc -p tsconfig.tests.json --listFilesOnly` with every tracked .ts path below tests. Require zero missing paths, including the A2A fixture server. Run each fault separately in a disposable candidate copy using the exact CI command.

1. Add an unimported new nested tests helper with the numeric assignment to a string. Require its path, TS2322 and nonzero status. Remove the helper and obtain exit 0.
2. Rename only CaseVerdict.stale in the scratch production type. Require TS2344 at the existing Pick in discrimination-control.test.ts and nonzero status. A diagnostic confined to production is insufficient. Restore and obtain exit 0.

Capture command output and statuses without pipelines masking failure. Ensure the actual lane contains neither probe, no source changes and no generated test artifacts.

## T006 — Verify clean integration and hand back

After a fresh frozen installation, disable network access in the local verification environment and run the exact CI command, `pnpm typecheck:tests`. Capture its exit status of zero and verify it emitted no files. Record how networking was disabled. Run production pnpm typecheck and pnpm build from a clean dist, full pnpm test and pnpm test:coverage. Verify nonempty coverage/lcov.info and record actual case/file counts. Execute both smoke checks on the built CLI:

    node dist/cli/index.js check souls/voice-frontdesk/Soul.md
    node dist/cli/index.js cts run cts/manifest.yaml

Compare the T001 dist file-path manifest, declaration and copied schema bytes to the candidate. Verify the source and copied schema match, the CLI path exists, and tests are absent from dist. Compare the package.json structural diff (only the new script), files whitelist, bin and all additional publish roots with the baseline. Verify no published tests; compare sorted dry-pack paths with lifecycle scripts disabled when safe. Any mismatch requires resolution or explicit hand-back.

Append an Activity Log entry to this WP in the main checkout with files owned, any approved allowances, gate counts, proof lines, interpretations and local limitations. Give the orchestrator log locations and restored candidate status. The reviewer independently validates both planted failures in scratch, gate behavior, write scope and confinement, then reports the approval or precise blocking feedback. The orchestrator handles scope checks, commit and hosted verification.

The clean PR must show the expected build step and event-appropriate Sonar conclusion. At PR verification the orchestrator records head SHA, run URL and observed outcomes. Local green results cannot establish hosted results. No deliberate red push is part of this work.

## Activity Log

Append dated implementation and review evidence here during execution.
- 2026-11-28T22:37:55Z – codex – shell_pid=6473 – Assigned agent via action command

- 2026-11-28T22:43:07Z – codex (node-norris) – WP01 implemented and locally verified. Baseline `b5fd4d85e51a3993d4d20e06d1d1c1c36476bff3`; Node 22.23.5, pnpm 10.27.0, TypeScript 6.0.3, Vitest 4.1.9. All 20 product edits are WP01-owned, with no allowances. The script declarations live alongside their corresponding modules. The register-schema tests infer their callback types without edits.
  - **Owned files.** `.github/workflows/ci.yml`, `AGENTS.md`, `package.json`, `tsconfig.tests.json`, `vitest.config.ts`, `scripts/check-register-schema.d.mts`, `scripts/check-rubric-citations.d.mts`, `tests/a2a/behavioral-runner.test.ts`, `tests/adapters/openclaw-sop/runner.test.ts`, `tests/cassette/assert-tool-client.ts`, `tests/cassette/client-tools.test.ts`, `tests/cassette/client.test.ts`, `tests/cassette/discrimination-control.test.ts`, `tests/scripts/check-rubric-citations.test.ts`, `tests/tools/unit/selection.test.ts`, `tests/unit/canonical-json.test.ts`, `tests/unit/keyspace.test.ts`, `tests/unit/memory/privacy.test.ts`, `tests/unit/skills-adapter.test.ts`, and `tests/unit/skills-trigger.test.ts`.
  - **SC-001.** On the baseline with the temporary numeric assignment, `pnpm typecheck` exited 0, and `pnpm exec vitest run --typecheck tests/cassette/discrimination-control.test.ts` exited 0 with four runtime tests and “Type Errors  no errors” after applying the local Node Wasm workaround. The initial Vitest run failed on Wasm memory reservation. The inclusive compiler exited 2 and reported TS2322 at `tests/cassette/discrimination-control.test.ts(153,7)`. Restoration cleared the planted diagnostic. The new command reproduced the 45 pre-existing diagnostics across twelve files before remediation.
  - **Diagnostic corrections.** A2A TS2367 (1) uses a role-list matcher that preserves the forbidden-system, turn-count and order checks. SOP TS18046 (19) uses a checked shape at all four sites and retains model, hostname, redaction, fallback, elapsed-time and entries checks. Cassette TS2339 (5 in client-tools, 3 in client) uses a callable-capability check with `ToolChatClient` and narrows the chat exchange before reading `opts`. The tests still verify pass-through, absence of the plain client's tool method, distinct keys, replay miss, call counts and request value/identity snapshots. The discrimination-control edit was comment-only and retains the original `CaseVerdict` Pick.
  - **Diagnostic corrections, continued.** Script TS7016 (one per module) and TS7006 (four in register-schema) use adjacent typed exports, sparse register fields and the citation success/failure union. Two TS2339 diagnostics surfaced when the rubric tests began checking the union. The object matchers retain both the false result and its bounded or missing-symbol detail. Selection TS2880 (3) uses JSON import attributes at the same fixture sites. Canonical JSON TS2351 (1) uses the named Ajv2020 export for the same Draft 2020 schema validation. Keyspace TS7053 (1) gives the mutable fixture a record shape and retains both the missing voice and unexpected field checks in both layers. Memory TS2352 and TS2493 (one each) type the mock's real messages argument and retain the transcript and privacy checks. Skills adapter TS2345 (2) supplies the public strict mode while direct validations retain base mode. Skills trigger TS2459 (2) gets the types from their defining exports and retains all trigger assertions.
  - **SC-002/003.** The compiler lists all 100 tracked test TypeScript files, including `tests/fixtures/a2a/server/test-server.ts`, and the new cassette helper. In an isolated candidate, `pnpm typecheck:tests` exited 2 with TS2322 at the unimported nested `tests/typecheck-probe/nested/unimported.ts(1,7)`. After restoration it exited 0. Renaming only the production `CaseVerdict.stale` member then produced exit 2 and TS2344 at `tests/cassette/discrimination-control.test.ts(59,40)`. Restoring the production member produced exit 0.
  - **SC-004.** The exact test compiler command exited 0 following a fresh frozen install. A Linux seccomp filter denied both IPv4 and IPv6 socket creation and no files were emitted. Production `pnpm typecheck`, a clean `pnpm build`, both CLI smokes, and the focused, full and coverage suites passed. Focused runtime was 13 files and 267 passed on both baseline and candidate. Full runtime and V8 coverage each ran 99 files with 2042 passed and 3 skipped. LCOV contained 186857 bytes. The CLI check printed OK and the CTS run reported 28 passed and 0 failed. All 298 emitted paths and 100 declaration/schema digests match the baseline. The copied schema matches the source. The package manifest adds only `scripts.typecheck:tests`. Both lifecycle-disabled dry packs list the same 497 paths, contain no tests and have identical non-dist bytes except for the package script addition.
  - **CI and hand-back.** The sole workflow edit adds the unconditional command after frozen installation in the existing build-test job. The existing triggers, check names, action pins, smoke commands, Sonar predicate/dependency/coverage/quality gate and Release subscription were inspected. The orchestrator owns hosted verification at the clean PR head. Both probes ran only in scratch and the lane contains neither probe nor generated build or coverage output.
- 2026-11-28T22:43:30Z – codex – shell_pid=6473 – Strict compiler, both probes, frozen offline install, build and runtime gates passed.
- 2026-11-28T22:43:32Z – codex – shell_pid=11503 – Started review via action command
