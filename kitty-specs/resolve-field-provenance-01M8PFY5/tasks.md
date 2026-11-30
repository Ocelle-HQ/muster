---
mission: resolve-field-provenance-01M8PFY5
model: gpt-6.2-sol
---
# M23 work packages

Serial implementation uses the approved [plan](plan.md), including nonfinite-value erratum E-001. Each independent review uses reviewer-renata on gpt-6.2-astra. The orchestrator assigns the available GPT equivalents for the Ocelle reasoning and implementation seats.

## WP01 — Trace effective field assignments

**Dependencies**: None

**Requirement refs**: FR-006, FR-007, FR-008, NFR-001, C-001, SC-002, SC-003

[WP01 prompt](tasks/WP01-trace-field.md) · node-norris / gpt-6.2-astra

- [x] T001 Repeat the Commander and Standard Merge probes in research.md; add red-first resolver tests with an independently scripted counted loader. The root extending left and right, both extending base, must load [left,base,right,base] once per occurrence, in both plain and traced runs. At the existing depth limit check a legal chain and one extra level, identical loader calls and depth diagnostic in both modes, and no winner on failure.
- [x] T002 Implement request-local, non-eager adapter delegation and an optional resolver capture alongside the actual merges. No second walk, global mutable state, adapter I/O, core imports of adapters or fabricated winners. Verify simultaneous independent requests and that construction leaves the thresholds getter unevaluated.
- [x] T003 Implement branch-local summaries with own-path presence, prefix blockers and stable occurrence routes. Pin four branch-export cases and the restored root history from the spec. Include equal values, ordered mixins, nested extends, null, atomic lists and type changes.
- [x] T004 Track candidate-state origins until the selected root profile has merged. Project only the chosen state’s relevant applied delta and its true source. Test two references supplying sibling keys, profile-induced state selection, a profile-authored state origin, sticky ancestor replacement and ignored nested state changes.
- [x] T005 Run pnpm exec vitest run tests/unit/field-trace.test.ts and pnpm typecheck:tests. Plant an extra reference load and a swapped state author separately; capture expected red assertions, remove plants and rerun green. Record the exact ordered loader and origin evidence.

## WP02 — Expose one-field CLI explanations

**Dependencies**: WP01

**Requirement refs**: FR-001, FR-002, FR-003, FR-004, FR-005, NFR-001, C-001, SC-003

[WP02 prompt](tasks/WP02-explain-cli.md) · node-norris / gpt-6.2-sol

- [x] T006 Start with a failing real runCli test. Add the resolve-local option, track repeated occurrences, validate grammar and distinguish explicit format via option-source metadata. Check both argument orders, default versus explicit canonical-json, global JSON before/after command, invalid syntax and a missing root to prove usage-first exit 2 with the syntax/conflict diagnostic on stderr, no file-read diagnostic and empty stdout.
- [x] T007 Use WP01’s request-scoped adapter in the existing checkSoulFile path. Preserve loader restrictions, mode and report gate. Cover strict failures, malformed/materialized invalid input, cycle and rejected references via real temp-file CLI tests. All failure stdout is empty; preserve execution errors and suppress successful permissive warnings while printing actual profile and state. Combine a failed check with state.base: require the ordinary failed-report diagnostic, no lookup diagnostic or winner and empty stdout. Run separate successful permissive profile-fallback and state-fallback cases and assert actually applied names, exit 0 and empty stderr for each.
- [x] T008 Render escaped selections, source paths, route, phase, values, winner, final effective value and final newline. Implement reserved roots including descendants, scalar/list terminal, unsupported map/list traversal, never-present, explicit null, loss and restoration priorities. Verify lost history, authored blocker path/value, absent/no winner on stderr.
- [x] T009 Check raw displayed values recursively before any output. A nonfinite leaf, nested list, superseded assignment or replacing ancestor produces diagnostic and source on stderr, exit 1 and no winner. Test .inf, -.inf, .nan and genuine null with real extension fields; keep unflagged bytes unchanged.
- [x] T010 Run pnpm exec vitest run tests/unit/resolve-explain-cli.test.ts tests/unit/cli.test.ts and pnpm typecheck:tests. Plant a report-gate bypass against an invalid materialized config and verify an empty-stdout assertion goes red; remove plant and verify green.

## WP03 — Ship worked Souls and compatibility proofs

**Dependencies**: WP02

**Requirement refs**: FR-002, FR-005, FR-008, NFR-001, C-001, SC-001, SC-002, SC-003, SC-004

[WP03 prompt](tasks/WP03-verify-examples.md) · node-norris / gpt-6.2-sol

- [x] T011 Add a red-first end-to-end expectation for the exact quickstart commands. Supply two shippable trees using only listed files. Assert ordered 55/35/20 and the profile winner; assert the inherited state winner’s referenced file and full nested authored path.
- [x] T012 Document runnable resolve commands, example output and which setting to edit in README.md. Check the input trees are included by package allowlist and resolve all references from shipped files. Open the printed author files and assert the actual YAML-path values match each winner.
- [x] T013 Compare ordinary and explained lookup for supported fields of the checked-in composition/order, merge/scalar_replace (voice.formality), profiles/overlay (--profile concise, voice.verbosity) and state/base_explicit CTS cases. Use merge/null_value for unflagged byte parity; its dotted literal extension key is outside the explanation path grammar. Compare implicit/explicit canonical-json directly against checked-in expected bytes with no extra newline, and keep ordinary pretty JSON/YAML coverage.
- [x] T014 Run pnpm exec vitest run tests/unit/resolve-explain-acceptance.test.ts; plant an incorrect expected winner and verify the test catches it before restoring. Run pnpm typecheck, pnpm typecheck:tests, pnpm build, pnpm test, and the built CLI check on souls/voice-frontdesk/Soul.md and cts run on cts/manifest.yaml. Record baseline differences and actual pass/fail.

## Shared-file protocol

| Owner | Editor | Allowed edit |
|---|---|---|
| WP01 | WP01 | RFC-1 adapter source and resolver unit tests only. |
| WP02 | WP02 | src/cli/index.ts resolve registration, resolve action and checkSoulFile adapter selection only; dedicated helper and CLI tests. |
| WP03 | WP03 | README resolve example, named shipped example files and dedicated CTS acceptance test. |
| Orchestrator | Orchestrator | Reconcile adjacent mission registration and README edits, keeping both missions' behavior. |

## Hand-back and lane integration

After analyze-ready, materialize lanes from finalized lanes.json. Sync coordination into each lane and integrate approved dependency lane changes before dispatch. Merge WP01 → WP02 → WP03. At each green hand-back check owned-file scope and staged key confinement using the Ocelle keycheck before commit and again at lane merge. Agents never perform git operations or write to GitHub. Independent reviewers rerun proofs and return rejected work to the same implementer. Regenerate derived status and generated outputs from source instead of hand-merging. Serialize heavy jobs. Run integrated type checks, build, full suite and built smoke; refresh evidence after shared-file reconciliation.

## Rulings and operator steps

Use the issue scope, approved design and existing toolchain. No operator provisioning. Orchestrator owns approvals, labels, pushes and PRs within authorization. After independent reviews, acceptance and pre-merge squad, fold to one planning commit followed by one green commit per WP. Squash merge and branch deletion each require their applicable explicit authorization. No post-merge work package.

## Codex claim and review record

From the mission clone with the managed session toolchain active (source the workspace work/env), the orchestrator runs `spec-kitty agent action implement WP01 --agent codex --mission resolve-field-provenance-01M8PFY5`, substituting the next dependency-ready WP ID. Read the emitted prompt and lane/worktree location, cross-check finalized lanes.json, then dispatch its frontmatter agent_profile/model. The orchestrator appends the implementer’s evidence and subsequent reviewer disposition in the main checkout Activity Log, leaving source ownership unchanged. When integrating overlapping README.md and src/cli/index.ts, preserve both missions by context and rerun the skills-comparison and resolve-explain entry-point tests on the combined tree.
