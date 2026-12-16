# Research — cassette-integrity (M43, muster#211)

Ref: HEAD `ac496a3` (branch `kitty/mission-cassette-integrity-01M9XE8E`, base = dev `3fa6e51`).
Probes run during design; each row: ref, tool/version, command/observation, result, decision.

| # | Probe | Evidence | Result | Decision |
|---|---|---|---|---|
| P-1 | Digest computability | R5 feasibility check at `ac496a3`: `canonicalJson` (`src/core/canonical-json.ts`) handles an exchange-minus-`durationMs` copy; all 243 fixture exchanges carry `durationMs`; provenance is per-exchange | exclusion well-defined; coverage claim (BD-5) holds | `exchangeDigest = sha256(canonicalJson(exchange \ {durationMs}))` via one shared core helper |
| P-2 | Migration byte-stability | R5 jq/serialization sweep: all 23 cassette fixture files already canonical-form (0 re-serialization diffs); 11/16 case files carry `fixture.invalid` provenance, 5 carry `127.0.0.1` | in-place digest add + version bump re-serializes to identical bytes apart from the added fields | migration script (not re-recording); `rigged-case.json` keeps exact rigged content |
| P-3 | Error routing at load seams | `src/cli/index.ts:3376` (preflight `readCassetteCase`), `:958` (`buildCaseClient`, outside the per-case try `:960-963`), `src/core/behavioral/runner.ts:497-501` (`describeRunError` stale-labels only `CassetteMissError`) | per-case "suite continues" routing would need new machinery; fail-fast typed abort is achievable at the CLI top catch (`index.ts:~3508-3510`) | fail-fast typed abort (spec Edge "Digest verification point") |
| P-4 | Seam inventory | R2 first-hand: three independent load+record families — `src/core/cassette/store.ts:55-64/75-84` (no version check, `JSON.parse` casts `:63/:83`, swallow-catches `:58-62`/`:78-82`); `src/cli/memory-cassette.ts` (guards `:75-76/:113-114`, writer `:531-532`, leaks `:54/57/67/76/80/114/118/120/448`); `src/cli/skill-heartbeat-cassette.ts` (guards `:77/:112-113`, stamp `:338-340`, leaks `:58/70/79/82/113/118/120`). Seven CLI surfaces; `a2a run` (`index.ts:3152`) has no cassette loader | all three seams must stamp + verify; one `SCHEMA_VERSION` bump covers all guards | BD-4 (all seams), shared digest helper, typed errors replace every enumerated leak |
| P-5 | Script runner precedent | `package.json`: `"fixtures:report": "tsx scripts/generate-report-fixtures.mts"`; tsx ^4.21.0 devDep; `scripts/generate-memory-cassettes.mts` imports `runCli` from `src/cli/index.js` | `.mts` + tsx is the established migration/generation pattern | migration script = `scripts/migrate-cassettes-v2.mts`, run via tsx |
| P-6 | Binding chain | `readReportInputSync` defined `src/core/report/binding.ts:47`, called `store.ts:59/79` + both CLI seams; role `"cassette"` `src/core/report/types.ts:119`; capture wiring `src/cli/index.ts:391/493/414`; all seven cassette commands reach `runReported` inside `bytes.run` | cassette bytes already observed for reports; only verification + test + docs remain | FR-006 as a data assertion; no new binding machinery |
| P-7 | Supply chain | no new dependencies: `node:crypto` sha256 + existing `canonicalJson` + existing tsx | nothing to pin | none |

## Deferred interview questions

`spec-kitty plan` ran non-interactively; its defaults were taken and any questions recorded
as deferred are answered here: scope, digest shape, seam coverage and migration mechanism
were all settled by operator decisions BD-1..BD-5 before planning.