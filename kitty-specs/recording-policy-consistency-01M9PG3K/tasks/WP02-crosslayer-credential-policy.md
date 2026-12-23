---
work_package_id: WP02
title: crosslayer credential policy — keyless record + record-mode-gated warning (IC-01)
dependencies: []
requirement_refs:
- FR-001
- FR-002
- SC-001
- SC-002
planning_base_branch: feat/recording-policy-consistency
merge_target_branch: feat/recording-policy-consistency
branch_strategy: Planning artifacts for this mission were generated on feat/recording-policy-consistency. During /spec-kitty.implement this WP may branch from a dependency-specific base, but completed changes must merge back into feat/recording-policy-consistency unless the human explicitly redirects the landing branch.
subtasks:
- T003
- T004
- T005
- T006
- T007
phase: Phase 1 - Implementation
history: []
agent_profile: node-norris
authoritative_surface: src/cli/sop-crosslayer-cassette.ts
execution_mode: code_change
model: task:high
owned_files:
- src/cli/sop-crosslayer-cassette.ts
- src/crosslayer/manifest-runner.ts
- src/crosslayer/rule-survival.ts
- src/cli/index.ts
- tests/cassette/crosslayer.test.ts
- tests/crosslayer/unit/rule-survival.test.ts
tags: []
tracker_refs:
- '#212'
---

# Work Package WP02 — crosslayer credential policy (IC-01)

## Goal

Crosslayer recording requires only an endpoint; the three key guards drop in lockstep; an unset-key
stderr warning rides a threaded warn callback, gated to record mode. Confirmed by the P2
orchestrator pre-step.

## Read first

- `kitty-specs/recording-policy-consistency-01M9PG3K/plan.md` — IC-01 (anchors, warn-thread
  mechanism R2-10, F-05/F-08 dispositions), Phase 0 probes P2.
- `kitty-specs/recording-policy-consistency-01M9PG3K/spec.md` — FR-001, FR-002, SC-001, BD-003.

## Hard rules

- In `src/cli/index.ts` touch ONLY the `:1601` region (the sole `new CrossLayerCassette` site):
  add the warn-thread param (`io.errLine`), record-mode gated. The construction site is outside
  the `:1606-1614` try; ctor is trivial → NE-1 unaffected (R2-10). All other `index.ts` regions
  (`:741-751`, `:887-889`, `:1046`, `:1396-1399`, `:2941-2955`, `doBehaveRun`) belong to WP03.
- Guards drop in lockstep — all three: `sop-crosslayer-cassette.ts:88-93` (recording),
  `manifest-runner.ts:382-385` (live-run), `rule-survival.ts:368-374` (runBaseline; `@throws`
  doc `:358` updated). The endpoint-only throw survives: the `!config` check stays
  (`crosslayer.test.ts:85` pin). New guard message is endpoint-only wording — free, zero test
  matches (F-08).
- `resolveApiKey :268-275` **deleted** with its call `:590`, stale doc `:263-267`, and the full
  `apiKey` parameter thread: `dispatchCase :616` → wrapper param `:664` → `runBehavioralCase :675`
  → param `:400` → consumer `liveBehavioralSource :406` (F-08 disposition: delete — parameter
  removal through the dispatch wrapper chain, R2-07). The warning reads `process.env` directly in
  the closure, independent.
- Warn mechanism pinned (R2-10): a warn param on the `CrossLayerCassette` constructor
  (`sop-crosslayer-cassette.ts:72-75`), `io.errLine` passed at `index.ts:1601`. Threading via
  `MemoryCassetteOptions` is DECLINED (would put IC-01 inside IC-03's heavily-rewritten file).
  Precedent: `finish(warn?)` `memory-cassette.ts:532`, invoked `index.ts:1610`. `console.warn`
  is RULED OUT (harness captures stderr only through `runCli`'s io callbacks).
- Gating (F-05): the warning is emitted from the recording seam (enroll closure), **gated to
  record mode** — construction fires on every non-replay (`memory-cassette.ts:485-497`, evidence
  only: this WP does NOT edit that file); no warning on live `--cassette` non-record. Env read on
  the record path only.
- Credential source unchanged (NFR-003): the warning names the unset env var, never its value;
  the repo's secret-shape test stays green.
- `src/core/` is untouched (nothing is added to `src/core/behavioral/` — F-05; the transport
  already omits Authorization on empty key, `client.ts:10-11`).
- Deliberate contract updates (FR-002 — record each in the report; the PR records the contract
  change): `crosslayer.test.ts:85-96` sequence (`:88` forbidden assertion inverts; the `!config`
  throw at `:85` survives) + the new keyless-warning test (R2-04: crosslayer `--record` with the
  key env unset → exit 0 + warning present in captured stderr via `io.errLine`; natural home is
  the `:85-96` sequence, recording into a fresh target directory or a separate `it` block).
  Flip shape pinned per plan IC-05: the `forbidden` factory stays, only the forbidden assertion
  inverts, exit stays 2 (the throw travels the `:1606-1614` wrap path); the exit-0 evidence rides
  the new keyless-warning test. `:93`'s re-record assertion stays as-is in this WP (the refusal gate is
  WP03's). `rule-survival.test.ts:833-861` deliberate update (BD-003).
- No commits, pushes, merges, or GitHub writes.

## Subtasks

- [ ] T003 Red-first: invert ONLY the forbidden assertion at `crosslayer.test.ts:88` (factory
      stays `forbidden`, exit stays 2) + add the keyless-warning test recording into a fresh
      target directory (or a separate `it` block — fresh root per beforeEach, churn-free);
      capture the red run (current code exits 2 without a key).
- [ ] T004 Drop the three guards (sop `:88-93`, manifest-runner `:382-385`, rule-survival
      `:368-374` + `@throws` `:358`); endpoint-only wording; delete `resolveApiKey` thread (F-08).
- [ ] T005 Warn-callback threading: ctor param (`sop-crosslayer-cassette.ts:72-75`), `io.errLine`
      at `index.ts:1601`, record-mode gated, env read on the record path only.
- [ ] T006 `rule-survival.test.ts:833-861` deliberate update (BD-003).
- [ ] T007 Full gate: `pnpm typecheck && pnpm test` green; `crosslayer.test.ts:85` pin survives;
      record the green run.

## Done when

T003–T007 complete in the lane; red-first evidence captured; `owned_files` only; report to the
orchestrator (scope + key checks, commit, independent reviewer).

## Activity Log

### 2026-12-15 — implementation (lane-b, implementer M44ImplWP02)

T003–T007 complete. No git or GitHub writes performed; lane left uncommitted for the orchestrator.

**Files changed (all owned_files; no out-of-map edits):**
- `src/cli/sop-crosslayer-cassette.ts` — ctor gained the warn param (4th arg, R2-10); enroll closure: endpoint-only guard (`!config` check stays, message "Crosslayer recording requires a configured endpoint"), record-mode-gated unset-key warning via the warn callback (env read on the record path only — short-circuit on `this.opts.record`).
- `src/crosslayer/manifest-runner.ts` — deleted the API-key resolution section (header comment + stale doc + `resolveApiKey`), the `apiKey` local at old `:590`, and the `apiKey` parameter through `dispatchCase`/`runBehavioralCase`/`liveBehavioralSource` incl. all call sites (F-08/R2-07). `liveBehavioralSource` keeps the endpoint-only check.
- `src/crosslayer/rule-survival.ts` — deleted the `runBaseline` key guard (old `:367-374`) and the `@throws` doc line (old `:358`); the keyless live path proceeds.
- `src/cli/index.ts` — ONLY the `:1601` region: `new CrossLayerCassette({...opts,budget}, absManifestPath, clientFactory, io.errLine)` (warn thread). 1 line changed.
- `tests/cassette/crosslayer.test.ts` — inverted ONLY the forbidden assertion at old `:88` (`toHaveBeenCalled`; factory stays `forbidden`, exit stays 2 via the forbidden throw → `:1606-1614` ExecutionError wrap); new keyless-warning `it` block after the old `:96` test (fresh root per beforeEach, records into a fresh tape dir): manifest endpoint with `api_key_env:"SYNTHETIC_CROSS_KEY"` stubbed `""` → exit 0 + stderr contains the env var name. `:93` re-record untouched.
- `tests/crosslayer/unit/rule-survival.test.ts` — deliberate BD-003 update of the "credentials check" test: keyless live path proceeds (6 fetches, baseline passes) and no request carries an `authorization` header (NFR-005 preserved); header coverage comment updated.

**Gates (T007):** `pnpm typecheck` green. `pnpm test`: 183 test files passed; 3268 passed | 4 skipped (3272) — pre-edit baseline 3267 passed | 4 skipped (3271); delta +1 = the new keyless-warning test. `crosslayer.test.ts:85` `!config` pin survives (test green). Logs: `/tmp/ocelle-implement/m44-wp02-baseline-test.log`, `m44-wp02-red-first.log`, `m44-wp02-focused-green.log`, `m44-wp02-regression-planted.log`, `m44-wp02-gate.log`.

**Red-first evidence (tests edited, production untouched — `m44-wp02-red-first.log`):**
- crosslayer "keeps static and skipped populations…" — `AssertionError: expected "vi.fn()" to be called at least once` (guard still blocked the factory).
- crosslayer "records keyless and warns…" — exit 2, `crosslayer manifest run failed: Crosslayer recording requires a configured endpoint and API key`.
- rule-survival "proceeds on the live path…" — `Error: API key environment variable "MUSTER_TEST_API_KEY" is not set. …`.

**Regression coverage (per changed assertion — rule 6):**
- crosslayer old `:88` `expect(forbidden).not.toHaveBeenCalled()` — original guarantee: keyless crosslayer record refused exit 2 with the live factory never reached; varying input: key env empty vs set; fixed: `--record --json`, manifest endpoint configured; production exercised: enroll guard → MemoryCassette `source()` → `clientFactory`. Replacement inverts the assertion (exit-2 evidence moved to the new keyless test). Planted regression: key condition re-added to the guard → focused run failed on `expected "vi.fn()" to be called at least once` (`m44-wp02-regression-planted.log`); restored byte-identical (diff clean) → 41/41 green.
- New keyless-warning test (new check): red-first above; under the planted guard it failed on the exit assertion (exit 2 + guard error) — it detects guard re-introduction; restored → green.
- rule-survival old `:833-861` — original guarantee: `runBaseline` throws a configuration error before any runs when `apiKeyEnv` unset; fetch never called; varying input: env key unset vs set; fixed: live endpoint, 3+3 runs; production exercised: runBaseline key guard → buildChatClient → runProbeNTimes. Replacement: keyless proceeds, no Authorization header (the NFR-005 half of the original guarantee preserved). Planted regression: runBaseline guard re-added → focused run failed (`Error: API key environment variable "MUSTER_TEST_API_KEY" is not set.`); restored → green.

**Interpretations:**
- The "API-key resolution" section header (old manifest-runner `:259-261`) went with the section — orphaned once `resolveApiKey` is gone (the card listed the stale doc `:263-267`; the header is deadweight in the same dead section).
- The `@throws` doc line was removed, not reworded: `runBaseline` no longer has a configuration throw; the "Errored run = failed run" doc line above it stays.
- Warning text: `API key environment variable "<NAME>" is not set; recording proceeds without credentials.` — names the env var, never its value (NFR-003); unprefixed (io.errLine callers are mixed; the `finish(warn)` precedent prefixes at the call site, here the callback is `io.errLine` itself).
- Gating: `this.opts.record` short-circuits the env read (no read on live non-record); the closure never fires on replay (MemoryCassette replay branch). `memory-cassette.ts` untouched, as pinned.
- Blockers: none.