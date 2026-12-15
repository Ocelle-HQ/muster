# Research: CLI output accuracy

Phase 0 evidence for `plan.md`. Mission `cli-output-accuracy-01M9PG3J`, branch `feat/cli-output-accuracy` (cut from `dev@cbdfb18`).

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

## Spec-phase probes (defect reproduction, 2026-12-13)

Run on the mission branch during the post-spec squad (raw outputs: `reviews/squad/probes/`):

- **d1 — cts read failure reported as F.1 violation**: `cts run /tmp/no-such-manifest.yaml` → `muster: CTS manifest failed Appendix F.1 validation:` + `manifest: cannot read manifest "…": ENOENT…`, exit 2. Confirms D1 (`manifest.ts:259-264` catch → violation).
- **d2 — config missing by basename**: `run --config config.yaml` (missing) → `muster: Repository input "config.yaml" is missing or inaccessible.`, exit 2 — no `unexpected error:` prefix → the `repo-run.ts:205` `safeDiagnostic` path (R2 §0 adjudication); quoted relative path survives redaction.
- **d3 — behavioral replay summary counts static only**: repo's own cassette fixture, `memory run --behavioral --replay` → `memory: PASS — memory adapter: all 0 case(s) passed` while the findings list shows `[privacy] … PASS` and `[recall] … PASS`, exit 0. Confirms D3 (`memory/index.ts:491-492` counts `resolvedManifest.cases`).
- **d4 — memory-utilization misattribution**: env-scrubbed run against default `localhost:11434` → `summary: "memory-utilization adapter: 1 of 1 case(s) failed"`, `exitCode: 1`, all-refuse guard wording per `legacy-expected.json:135-142`. Confirms D4 and that the corpus row IS the BD-002 scenario (R2-08).

## Anchor re-verification

- Spec baseline re-verified on the mission branch after #218 (zero `src/` changes since `6ac978a`): `git diff --name-only 6ac978a..cbdfb18` = 42 `kitty-specs/` + 10 `tests/` + 1 `scripts/` (erratum R2-18).
- R2 merged ledger: 20 entries (FIND ×15, DECISION ×1, ERATUM ×4); R3 refutation: **20/20 STAND**, 0 refuted, 0 downgraded; three anchor corrections (R3-N3): `tests/repo/config.test.ts:27/:32` (not `:25/:31`), `evaluateAllRefuseGuard` at `controls.ts:68-82`, spec D4 comment cite `1342-1352`.
- New evidence (R3): **N1** — the codebase ships "every run errored → endpoint fatal → exit 2" twice (`index.ts:983-992` behave, `:1874-1879` a2a; corpus pins `legacy-expected.json:105-109`, `:335-344`; test pin `tests/a2a/behavioral-cli.test.ts:347`) — explicitly declined by BD-002 (exit 1 required). **N2** — the rubric is a versioned published artifact (`docs/rubric/memory-utilization-taxonomy.md:2` v2.0.0, breaking-change contract `:31-33`); attribution-wording-only changes do not alter grading semantics → no bump (rationale recorded in the PR per plan IC-04).
- Note corrections (do not propagate): verify-R1-L2 item 5 ("never passes through safeDiagnostic" — wrong mechanism; R2 §0 adjudicated), verify-R1-L1 item 3 ("cli.test.ts:211/687/718 does not exist" — wrong; all three exist), R1-L1 F6 ("docs/guides has only three pages" — wrong; 13 pages).

## Corpus facts (IC-06 inputs)

- `tests/report/legacy-matrix.json`: revision `37782d5c3391c9e99329546757e7bc242646ee56`, 38 rows.
- `tests/report/legacy-compatibility.test.ts:18` (`productRevision === matrix.revision`), `:31` (76 cases), `:33-41` (parity across human/json/md/both).
- Rows churning under BD-003: `legacy-expected.json:135-142` (memory-utilization human/json — the BD-002 scenario), `:347`/`:357` (skills-alias/skills-both held-control rows).
- M40 collision (R2-09/C-005): draft PR #217 changes six stderr corpus lines — `:308/:313` (crosslayer-alias), `:348/:353` (skills-alias), `:368/:373` (heartbeat-alias; `:352` is a stdout row — the spec C-005 cite is corrected in plan/research only, erratum E-1) — + src line `index.ts:1338` + `tests/cassette/heartbeat.test.ts:187` (pins the same warning string; travels with any partial application) + CHANGELOG + two docs copies; `capture-legacy.ts` regeneration from a checkout without #217 silently reverts its wording.

## Phase 0 probes (planned; evidence to be appended)

- **P1** corpus mechanics (plan IC-06): apply #217's corpus diff + new wording in a scratch checkout; run `pnpm vitest tests/report/legacy-compatibility.test.ts`; record command + output here.
- **P2** typed cts error (plan IC-01): spike `ManifestReadError` + `doCtsRun` catch; run the two pin test files; record which assertions fail (expected: exactly `unit/cli.test.ts:392-397` + `binding-static-sources.test.ts:64-66`).
### Probe evidence (orchestrator, 2026-12-15)

- **P1 corpus mechanics — PASS.** Scratch `/tmp/m42-pre-p1` (worktree of `feat/cli-output-accuracy` @ 6f18714). Applied #217's corpus + src hunks (`tests/report/fixtures/legacy-expected.json`, `src/cli/index.ts` via `git diff HEAD origin/fix/208-deprecation-window -- <files> | git apply --3way`) cleanly. `pnpm vitest run tests/report/legacy-compatibility.test.ts`: 1 passed (76 cases × human/json parity; revision gate `corpus.productRevision === matrix.revision` green). Regeneration reproduces #217's attribution/held-control wording → the IC-06 regeneration path is viable; the hand-edit stop condition did not trigger.
- **P2 typed cts error — PASS.** Scratch `/tmp/m42-pre-p2` (same base). Spike: `ManifestReadError`/`ManifestParseError` thrown from the read catch (`manifest.ts:259-264`) / parse catch (`:267-272`); `doCtsRun` (`index.ts:638-643`) wraps `loadManifest` with `.catch` → `ExecutionError("cts manifest read/parse error: …")`. Ran the 7 manifest-touching suites (182 tests): exactly 2 failures — `unit/cli.test.ts` "Appendix F.1: unreadable/invalid manifest → exit 2, stdout empty" (`:392-397`, the `:396` substring pin) and `binding-static-sources.test.ts` "includes complete malformed manifest bytes but omits an unreadable source" (`:64-66` union pin); 180 passed. No pin break beyond the expected set → DQ-1 mechanism (a) confirmed; WP01 dispatch cleared.
