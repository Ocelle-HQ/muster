# Research — test compiler coverage

## Baseline reproduction

Revision `b5fd4d85e51a3993d4d20e06d1d1c1c36476bff3`, Node v22.23.5, pnpm 10.27.0, TypeScript 6.0.3 and Vitest 4.1.9. An isolated local checkout contained the temporary assignment `const x: string = 12345;` inside the discrimination-control test. This probe was local. No hosted run URL exists for it. [Original review evidence](https://github.com/Ocelle-HQ/muster/issues/106)

| Command or control | Observed exit and evidence |
| --- | --- |
| `pnpm typecheck` | 0. The production program did not see the assignment. |
| `pnpm exec vitest run --typecheck tests/cassette/discrimination-control.test.ts` | Initial sandbox run exited 1 on WebAssembly memory reservation. With the local environment override `NODE_OPTIONS=--disable-wasm-trap-handler` the same command exited 0, ran four tests and reported “Type Errors  no errors”. Keep that workaround local to affected environments. |
| `pnpm exec tsc --noEmit -p tsconfig.test-probe.json` | 2. The tests-inclusive project emitted TS2322 at tests/cassette/discrimination-control.test.ts(153,7). |
| Same command after removing the planted error | 2. The inventory contained 45 pre-existing diagnostics in twelve files. The planted TS2322 disappeared. |

The probe project extended tsconfig.json, used rootDir ".", noEmit true, included both src/**/*.ts and tests/**/*.ts and excluded dist and node_modules. Adopt this effective project in a dedicated command so an unimported helper also participates, independently of test-runner discovery. Combining it with the production emit project would alter the production root and build layout. Retain the existing production command for current callers.

## Diagnostic-to-correction and assertion-preservation inventory

The following are implementation hypotheses to verify with the strict compiler and original runtime tests. Include the actual correction and preserved checks per group in review evidence. Counts are baseline diagnostics, not passing test totals.

| File(s) under tests | Diagnostic and intended correction | Assertions or behavior to preserve |
| --- | --- | --- |
| a2a/behavioral-runner.test.ts | TS2367 (1). Inspect the observed roles with a runtime matcher that accepts an arbitrary forbidden value. | Assert exactly two turns, user/assistant order and absence of a system turn. |
| adapters/openclaw-sop/runner.test.ts | TS18046 (19). Narrow unknown transcripts using a test-side runtime shape check for the concrete fields exercised. Apply at each affected access. | Preserve model and host checks, secret/path redaction, real elapsed time and transcript-content assertions. |
| cassette/client-tools.test.ts and cassette/client.test.ts | TS2339 (8). Refine the returned ChatClient using a checked test-side assertion for callable chatWithTools using the existing ToolChatClient signature. Narrow the exchange by kind before reading chat request opts. | Keep positive tool passthrough, plain client’s absent method, distinct keys, replay misses, call counts and snapshot identity/value checks. Leave production public types intact. |
| scripts/check-register-schema.test.ts and scripts/check-rubric-citations.test.ts | TS7016 (2), TS7006 (4). Add adjacent module-specific scripts/check-register-schema.d.mts and scripts/check-rubric-citations.d.mts declarations derived from their concrete JavaScript exports and result branches. Model sparse parsed fields as optional where the JavaScript leaves them absent. Verify parameter optionality, unions and element types against source and malformed-input fixtures. Let callback parameters infer from them. | Preserve register parsing, error detail, corpus/citation checks and CLI cases. No wildcard declaration or implicit any. |
| tools/unit/selection.test.ts | TS2880 (3). Use Node 22 import attributes for JSON at the three call sites. | Same JSON fixtures and selection cases. |
| unit/canonical-json.test.ts | TS2351 (1). Use the CJS-compatible named Ajv2020 export already used in the skills schema adapter. | Construct the Draft 2020 validator and preserve schema validation. |
| unit/keyspace.test.ts | TS7053 (1). Type the intentionally incomplete fixture as a mutable document-shaped record permitting deletion of voice. | Keep both the absent required key and unexpected favorite_color, checking both layers. |
| unit/memory/privacy.test.ts | TS2352 and TS2493 (2). Give the mock its actual messages parameter signature before reading its recorded calls. | Check the actual submitted transcript and privacy boundary. |
| unit/skills-adapter.test.ts | TS2345 (2). Use strict in the two adapter entry-point calls. Its public Mode is strict or permissive. The adapter ignores that argument and forwards base internally. Retain base in all direct validateSkill calls. | Check valid and invalid fixtures, severity, path and nonempty section. |
| unit/skills-trigger.test.ts | TS2459 (2). Import the two types from their defining exported types module. | Type-only change. Preserve trigger outcomes and controls. |

## Toolchain and CI compatibility

The frozen lockfile resolves TypeScript 6.0.3, Vitest/coverage-v8 4.1.9 and Ajv 8.20.0. No new supply-chain component, container image or external action is needed. Retain checkout df4cb1c069e1874edd31b4311f1884172cec0e10, pnpm/action-setup 0ebf47130e4866e96fce0953f49152a61190b271, setup-node 48b55a011bda9f5d6aeb4c2d9c7362e8dae4041e and SonarSource/sonarqube-scan-action 713881670b6b3676cda39549040e2d88c70d582e exactly as checked into CI. Keep the lockfile and existing action references untouched. The required build and Sonar check names and Release workflow subscription are externally consumed. Production output comparison, local negative probes and clean hosted PR confirmation are separate evidence items in the plan.
