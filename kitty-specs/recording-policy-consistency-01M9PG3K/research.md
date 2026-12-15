# Research: Recording policy consistency

Phase 0 evidence for `plan.md`. Mission `recording-policy-consistency-01M9PG3K`, branch `feat/recording-policy-consistency` (cut from `dev@cbdfb18`).

## Environment & pins

| Item | Value | Evidence |
|---|---|---|
| Base ref | `dev@cbdfb18` (PR #218, stable-test-gate) | `git log -1 origin/dev` |
| Node | v22.22.2 | `node -v` (2026-12-13) |
| pnpm | 10.27.0 (`packageManager` pin) | `package.json`; `pnpm -v` |
| spec-kitty CLI | 4.0.0rc8 (uv tool, installed 2026-11-10) | `spec-kitty -v` |
| Project spec-kitty | 3.2.5 (`last_upgraded_at` 2026-07-09) | `.kittify/metadata.yaml` |
| New dependencies | none | plan pins section |

**Tooling note (recorded because it blocked the design phase):** CLI 4.0.0rc8 against the 3.2.5 project layout returns `LEGACY_CHARTER_STATE` for every doctrine-loading command (`next`, `plan`, `tasks`); mission creation (`specify`) is unaffected. A 3.2.5 CLI downgrade is not runnable in this environment (its `orchestrator_api` import breaks against current typer: `module 'typer._click.exceptions' has no attribute 'Abort'`). Resolution: `spec-kitty upgrade --yes` migrated the project in both mission clones; the 203-file upgrade commit was **reset** in each clone (kept in the working tree, uncommitted) so the PR-bound branches keep the 3.2.5 layout and a clean diff. Upgrading `dev`'s `.kittify` is a separate operator decision (it is also the likely blocker for the M38 secure-deps landing worktree).

## Evidence basis

No live probes were run for this mission: both policy surfaces (credential guards, overwrite refusal) are fully observable in the offline suite and were anchor-verified line-by-line by the squad on the branch (`45e0a15` = planning commit on `dev@cbdfb18`).

- R2 merged ledger: 22 entries (DECISION ×5 D-01…D-05, FIND ×9 F-01…F-09, ERATUM ×8 E-1…E-8); R3 refutation: **22/22 STAND**, 0 refuted, 0 downgraded.
- R3 remainder resolutions: F-01 inventory complete (full sweep of every `--record` site in `tests/cassette/*.test.ts` + `tests/integration/capped-record.test.ts`); `tsconfig.json` carries no `noUnusedParameters`/`noUnusedLocals` (both lenses' claim confirmed); D-01's cassette-less live path reaches `runRuleSurvival`, but the guard itself is shadowed by the `manifest-runner.ts:384` `!apiKey` pre-filter on that path and fires only on direct calls (unit-pinned `rule-survival.test.ts:833-861`) — R2-08 amendment; the "no `liveClient`" clause was also inaccurate: `index.ts:1619` passes it unconditionally, `:1622` under budget (R3-B reinforcement).
- New evidence (R3): **NE-1** — a suspected fourth bare `unexpected error:` site (`index.ts:1601` CrossLayerCassette construction) was **refuted**: the guard fires inside `enroll` (`sop-crosslayer-cassette.ts:88-93`) which runs inside `runCrossLayerManifest`'s try (`index.ts:1609`) → wrapped as `crosslayer manifest run failed:`; the three-site inventory stands. **NE-2** — `skills.test.ts:257-275` ("Cannot publish" rollback) runs against a fresh target set (`unrelated.json` is not a target) → survives the mission intact; `:272` remains the sole refusal pin. **NE-3** — `heartbeat.test.ts` has no re-record site (`:89/:139/:195` are first records in fresh dirs) → zero churn there.
- Erratum E-5 count drift: `git rev-list --count 6ac978a..HEAD` = 15 (R2's 14 + this mission's planning commit); `git diff --stat 6ac978a..HEAD -- src/` empty — zero `src/` changes, re-verification conclusion survives.
- Key anchors (R3 re-checked): guards `sop-crosslayer-cassette.ts:89`, `manifest-runner.ts:382-385` + `resolveApiKey :268-275` (call `:590`, consumer `liveBehavioralSource :406`), `rule-survival.ts:367-374` (call `:582-587`; reachable via `manifest-runner.ts:406/:419-420`, per-case catch `:622-641`); transport omits Authorization on empty key (`src/core/behavioral/client.ts:10-11`); target sets include the index (`memory-cassette.ts:186`, `skill-heartbeat-cassette.ts:302`; guide `docs/guides/skills-heartbeat-cassettes.md:17`); firing scopes (`skill-heartbeat-cassette.ts:302` under `if (!this.replayed)`; `memory-cassette.ts:489-497` under `if (opts.record)`); behave uncapped path (`index.ts:951/:964/:969`, `request-options.ts:20-22` → `requestBudget` undefined without `--max-requests`); error-wrap inventory (bare `index.ts:1046/:1396-1399/:887-889`; wrapped `:1613/:2551/:1701-1703`; `runCli` catch `:3446-3451`); warn threading precedent (`memory-cassette.ts:532` `finish(warn?)`, invoked `index.ts:1610`); stderr capture constraint (`crosslayer.test.ts:20-23`; `console.warn` precedent `rule-survival.ts:451` uncapturable); `process.env` conformance ban (`tests/behavioral/runner.test.ts:755-768`, exempt `:763-767`); M43 WP1 collision (`issue #211` verbatim, throw site `memory-cassette.ts:56`).

## Cross-mission boundaries

- M43 #211 (cassette-integrity): not started; C-003 — coordinate only if its OQ-6 picks digest/binding options; BD-006(ii) declines the cassette-specific error class precisely to avoid the WP1 collision.
- M42 #210: disjoint **regions** of `src/cli/index.ts` (E-6): M44 ≈ `:887-889/:951/:964/:969/:1046/:1396-1399/:2941-2955`; M42 ≈ `:1342-1352/:1427-1446/:1949-1965/:2219-2228/:2434-2446`. No corpus overlap with M44 (M42 owns the BD-003 corpus regeneration).
- M40 #217 (draft): `src/cli/index.ts` deprecation-notice region — disjoint from all M44 surfaces.

## Phase 0 probes (planned; evidence to be appended)

- **P1** gate order (plan IC-02/IC-03): spike `assertCassetteTargets` + gate placement; run `tests/cassette/skills.test.ts` + `tests/cassette/memory.test.ts`; record pin `:272` status + hard-break inventory match.
- **P2** keyless record (plan IC-01): spike guard drop; run crosslayer recording tests under the env-scrubbed harness; record exit code + warning visibility in captured stderr.
### Probe evidence (orchestrator, 2026-12-15)

- **P1 gate order — PASS.** Scratch `/tmp/m44-pre-p1` (worktree of `feat/recording-policy-consistency` @ 24fc00c). Spike: `src/cli/cassette-publication.ts` (`assertCassetteTargets`, plain `Error("Cassette target already exists: <name>")`) + gate at the top of `recordTargets` (after `inspectDirectory`, before the folding/alias checks). `pnpm vitest run tests/cassette/skills.test.ts tests/cassette/memory.test.ts`: skills green (pin `:272` inert-green, as predicted — checkTargets path unchanged); memory 8 failed / 41 passed, failures mapping exactly to the enumerated hard breaks (`:261`⊃`:273-274`, `:323-341` ×3, `:373-388` ×2, `:390-408`, `:410-420`). Propagation proven: refusal surfaces as exit 2 on the rewritten path (assertion diff `expected 2 to be +0`), not a swallowed error → D-03 API shape holds; WP01/WP03 dispatch cleared.
- **P2 keyless record — PASS.** Scratch `/tmp/m44-pre-p2` (same base). Spike: dropped the `:89` guard; keyless provider path pushes a warning drained through `finish(warn)` → `io.errLine`. Env-scrubbed run (`env -u MUSTER_API_KEY -u SYNTHETIC_CROSS_KEY`): keyless probe test green — record exit 0 + warning text present in captured stderr; crosslayer suite 5/6 green (keyed recording unaffected). One expected flip: "keeps static and skipped populations independent…" — the dropped guard no longer blocks the keyless path, so the test's `forbidden` live-factory barrier is reached (called 2×); this is the recording-policy behavior change WP02 owns, not a propagation failure. Warning is visible to the harness via the io callback → F-05 channel (io-callback threading) confirmed; WP02 dispatch cleared.
