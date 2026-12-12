---
work_package_id: WP04
title: "binding-cli site migration (site 1 + redesigns)"
dependencies: []
requirement_refs:
- FR-002
- NFR-001
- NFR-003
- NFR-004
- C-003
tracker_refs:
- "#205"
planning_base_branch: feat/stable-test-gate
merge_target_branch: kitty/mission-stable-test-gate-01M9DSWT
branch_strategy: "Planning artifacts for this mission were generated on feat/stable-test-gate. During /spec-kitty.implement this WP branches from a dependency-specific base; its completed changes merge into the mission branch kitty/mission-stable-test-gate-01M9DSWT (lanes.json mission_branch), and spec-kitty's mission merge lands the mission branch into feat/stable-test-gate (the PR branch) unless the human explicitly redirects the landing branch."
subtasks:
- T014
- T015
- T016
- T017
- T018
phase: "Phase 3 - Staging migration & redesigns"
model: opus
execution_mode: code_change
owned_files:
- tests/report/binding-cli.test.ts
authoritative_surface: tests/report/binding-cli.test.ts
agent: "claude"
shell_pid: "126497"
history:
- "Created by the orchestrator (ocelle-design tasks phase) for mission stable-test-gate-01M9DSWT"
---

# WP04 — binding-cli site migration (site 1 + redesigns)

## Objective

IC-04 + IC-05 merged for `tests/report/binding-cli.test.ts` (same owner, one per-file WP):
migrate the site-1 staging dir off the repo root and redesign the artifact-identity assertions the
migration inverts (NFR-004), verified against real output.

## Site facts (spec site table row 1)

- Staging: `mkdtemp(join(process.cwd(), ".binding-input-"))` at `:87`; command exercised:
  `check` (+`--report`) — a trusted-root-confined command, so the site needs the stub.
- Post-migration the input is outside the repo root → the report carries the external identity
  `<layer>:external:<encoded-basename>:<sha256-of-input-bytes>` (`src/cli/report/writer.ts:95`,
  documented `:62-70`; in-tree examples `binding-cli.test.ts:370`, `:422`), and the location
  property is lost (`src/cli/index.ts:390-396`).

## Procedure

### T014 — P3 probe (real output first)

Migrate the staging first (T015's edit), then run the exercised `check --report` path against the
migrated staging and capture the real report output: the external-id form actually carried, the
digest behaviour under byte edits, and the report file counts/names. Hand the snippets back —
NFR-004 requires "verified against real output, not assumed". The `:92`/`:103-116` redesigns are
finalised against this evidence.

### T015 — Staging migration + stub

- `mkdtemp(join(process.cwd(), ".binding-input-"))` → `mkdtemp(join(tmpdir(), ".binding-input-"))`
  (from `node:os`).
- `vi.stubEnv("MUSTER_SOUL_ROOT", <absolute staged root>)` — absolute path required; a relative
  value fails by design (`src/cli/soul-input.ts:10-16`).
- Stub lifecycle: cleanup per the file's convention (`vi.unstubAllEnvs` / `afterEach`).

### T016 — `:92` artifact-id redesign

Replace the repo-root-relative id expectation with the documented external form from the T014
evidence (digest-keyed; changes with content).

### T017 — `:103-116` stability redesign

The byte-edit stability property is structurally incompatible with the digest-keyed external id
(edited bytes → new digest → new id → new filename → two report files). Assert the documented
external behaviour — id changes with content — per the T014 evidence, or restructure so the test
still proves what its name claims. Do not keep a stability assertion the external identity cannot
satisfy.

### T018 — Verification

- File green; `pnpm typecheck:tests` green.
- Post-migration the file's staging no longer matches
  `rg -n "mkdtemp\(join\((process|mode)" tests/report/binding-cli.test.ts` (SC-002 end state).
- Stub cleanup verified (no env leak into sibling files).
- Hand back: diff, probe snippets, red/green runs, typecheck output.

## Constraints

- Own only `tests/report/binding-cli.test.ts`. No `src/` changes (NFR-003); `MUSTER_SOUL_ROOT`
  is stubbed, never extended (C-003); no new dependencies; the C-004 guard test is untouched.

## Activity Log

- 2026-12-10T20:45:08Z – omp – shell_pid=126497 – Assigned agent via action command
- 2026-12-11T16:49:04Z – omp – wp04-implementer – WP04 implementation complete. T014 P3 probe captured real output before the redesigns were finalised (NFR-004: verified, not assumed); staging migrated to `tmpdir()` + absolute `MUSTER_SOUL_ROOT` stub; the `:92` id and `:103-116` stability assertions redesigned against the probe evidence. Stopping and reporting per the implementation rules — no commit, no status write (orchestrator-only).

  Files changed (lane-d worktree, branch `kitty/mission-stable-test-gate-01M9DSWT-lane-d`, base `6ac978a`; left uncommitted for the orchestrator):

  - MODIFIED `tests/report/binding-cli.test.ts` (440 → 449 lines) — the sole change (the WP's owned file). `git status` shows only this modified file; `git diff` empty for the C-004 guard, `src/`, `package.json`, `pnpm-lock.yaml`. Key-confinement check on the changed file: ok (no host paths, no scratch paths).

  T014 — P3 probe (real output first). Method: applied the T015 migration first, then temporarily instrumented the migrated staging path with a probe test that exercised the `check --report` path three times (raw bytes → edited bytes (+`\n`) → raw bytes again) and dumped the real report output to scratch (`/tmp/oc-m37-impl/m37-wp04-probe-output.json`; probe removed before hand-back — the final diff contains no instrumentation). Findings, all verified against real output:

  - External-id form: `rfc1:external:Soul.md:<sha256-of-input-bytes>` — the layer is `rfc1` (check with the default rfc1 adapter, `src/cli/index.ts:488`), not the command name `check`; the top-level `inputId`, the binding `inputId`, and the checked-file artifact `id` all carry this string; the artifact `sha256` is the same digest. Verbatim run-1 artifact:

    ```
    {"id":"rfc1:external:Soul.md:6b6ae7027fed7a2e4ed1b8658a231a1332142af941301b8ace94fb3b575202cd","role":"checked-file","sha256":"6b6ae7027fed7a2e4ed1b8658a231a1332142af941301b8ace94fb3b575202cd"}
    ```

  - Digest behaviour under byte edits: edited bytes (+`\n`) → new digest `c81abfc692ce7dd2562e3966889841a842e084a513a291453569140fa795c190` → new inputId → new report filename; the reports dir holds both files (run 1: `rfc1-check-c17aad6529adb68d2ae2ac6c569d22b483e6762515d519e742c5d76ebda4db0e.json`; run 2 adds `rfc1-check-1ac7c7ac63854f537e4052bc10625d92667077543ca10a72115a266ef9d5b114.json`). Restoring the original bytes recarries the original filename with unchanged content (`firstFilenameRecarried: true`, `firstReportUnchanged: true`) — identity is purely digest-keyed.
  - Report file counts/names: run 1 → 1 file; run 2 (edited) → 2 files; run 3 (restored) → 2 files (first overwritten in place).
  - Native output invariant: all three runs share stdout sha256 `23e25eb235955b07b3b121d47244f66aa66e9f97fb93a5169ff1521a8cdbc69e`, status 1, stderr "" — the `expect(await invoke(args)).toEqual(firstNative)` property holds post-migration.
  - Fingerprints change with content (run 1 `30c6ff676676c1b807289e90d2a0dee054797e2ba047b81ed7afb0ac6163ee92` → run 2 `fbde298cb3c03bdfe9bf20b5145987b7fe62416b4d06c5dc5c1adc7baa86a8cb`; probe `equal: false`). Interpretation: the external input loses its location uri (the finding keeps only `logicalPath: "voice"`; `locate` returns undefined outside the root, `src/cli/index.ts:390-396`), so the fingerprint's artifact part falls back to `identity.inputId` (`src/cli/report/static.ts:124-127`), which is digest-keyed — the old stability assertion cannot hold, and the probe proves it rather than assuming it.

  T015 — staging migration: `mkdtemp(join(process.cwd(),".binding-input-"))` → `mkdtemp(join(tmpdir(),".binding-input-"))`; added `vi.stubEnv("MUSTER_SOUL_ROOT",resolve(local))` (absolute; the `soul-input-root.test.ts:52` convention — a relative value fails by design, `soul-input.ts:10-16`). Stub lifecycle: the file's existing `afterEach` `vi.unstubAllEnvs()` cleans it (the only other `MUSTER_SOUL_ROOT` stub in the file is the pre-existing one in the "keeps a missing input fatal" test); no env leak into sibling files.

  T016 — `:92` artifact-id redesign: `relative(process.cwd(),file)` → `"rfc1:external:Soul.md:"+sha256(raw)` (the documented external form from the T014 evidence; the hardcoded layer matches the in-tree example convention — the `behave:external:`/`heartbeat:external:` assertions). The now-unused `relative` import removed.

  T017 — `:103-116` stability redesign: replaced the stability assertions with the documented external behaviour — the reports dir now holds two files; the first report is retained byte-identically; the second report's `inputId` is the edited-digest external id and is asserted `.not.toBe(first.report.inputId)` (id changes with content); the artifact binds `{id:editedId, role:"checked-file", sha256:sha256(edited)}`; the finding fingerprint changes with content (per the probe). Test renamed to "binds the changed input byte and re-identifies the changed external input by digest while keeping the output outside the input" — the old name's "portable path" claim is no longer satisfiable for an external input. No stability assertion the external identity cannot satisfy remains.

  T018 — gates (lane-d after `pnpm install`; Node v22.22.2, pnpm 10.27.0, vitest v5.1.2):

  - `pnpm vitest run tests/report/binding-cli.test.ts` — exit 0 (green): Test Files 1 passed (1); Tests 28 passed (28). Two further consecutive runs: 28 passed (28) each (determinism spot-check; the ten-run NFR-002 gate remains an operator step).
  - `pnpm vitest run tests/scripts/check-rubric-citations.test.ts` — exit 0 (green; C-004 guard byte-untouched): Test Files 1 passed (1); Tests 20 passed (20).
  - `pnpm typecheck` — exit 0. `pnpm typecheck:tests` — exit 0.
  - SC-002: `rg -n "mkdtemp\(join\((mode|process)" tests/` no longer matches this file; the 10 remaining hits are sites 2–11 owned by other WPs (this lane is a group-0 parallel lane based on `6ac978a` and does not contain those lanes' changes — by design; the mission-wide SC-002 end state completes when all lanes merge).
  - The whole `tests/scripts/` directory was never run as a check (lane-d predates the walker tolerance; tasks.md orchestration rules).

  Red-first evidence (verbatim; command `pnpm vitest run tests/report/binding-cli.test.ts` after the T015 migration and before the T016/T017 redesign; exit code 1; the failure is the old `:92` id assertion — the migration inverts the artifact identity exactly as the site-table row 1 predicted):

  ```
  FAIL  tests/report/binding-cli.test.ts > binds the changed input byte while keeping the portable path and prior output ownership outside the input
  AssertionError: expected { artifacts: [ { …(3) } ], …(6) } to match object { method: 'static', …(1) }
  (5 matching properties omitted from actual)

  - Expected
  + Received

  @@ -1,9 +1,9 @@
   {
     "artifacts": [
       {
-       "id": "../../../../../../tmp/.binding-input-ijV8hh/Soul.md",
+       "id": "rfc1:external:Soul.md:6b6ae7027fed7a2e4ed1b8658a231a1332142af941301b8ace94fb3b575202cd",
         "role": "checked-file",
         "sha256": "6b6ae7027fed7a2e4ed1b8658a231a1332142af941301b8ace94fb3b575202cd",
       },
     ],
     "method": "static",

  ❯ tests/report/binding-cli.test.ts:98:45
  ```

  Full captures (scratch): `/tmp/oc-m37-impl/m37-wp04-red-migration.log` (red run), `/tmp/oc-m37-impl/m37-wp04-probe-output.json` (P3 probe dump), `/tmp/oc-m37-impl/m37-wp04-p3-probe.log` (probe run banner).

  Blockers: none.
- 2026-12-11T16:59:13Z – omp – shell_pid=126497 – WP04 hand-back verified
- 2026-12-11T17:00:52Z – claude – shell_pid=126497 – Started review via action command
- 2026-12-11T17:18:25Z – user – shell_pid=126497 – Review passed: all gates re-run green in lane-d (binding-cli 28 passed x2 determinism spot-check, C-004 guard 20 passed byte-untouched, typecheck + typecheck:tests exit 0). Independent probe re-verification on scratch copy m37-rev-wp04-probe reproduces the implementer's T014 dump exactly: external id rfc1:external:Soul.md:<sha256>, digest-keyed filenames, report counts 1-2-2, native-output invariant (stdout 23e25eb2 across runs), first report retained, fingerprints change with content. Plant (a) reverting the :92 id to relative() reproduces the recorded red signature at :98:45; plant (b) dropping the digest-change/filename assertions still catches identity regressions (digest-blind scheme caught by the :98 binding; stale-identity shape caught via secondName read, with the retained artifacts/fingerprint assertions load-bearing); all 13 assertions verified satisfiable by external identity and binding the changed bytes (ids independently computed from sha256(raw)/sha256(edited), not tautologies). Scope: only tests/report/binding-cli.test.ts (+19/-10, 440->449 lines); SC-002 grep no longer matches the file; no frozen surface edited; key confinement ok; stub lifecycle cleaned by the file's afterEach. Interpretations verified against source: fingerprint fallback to digest-keyed inputId (static.ts:124-127), rfc1 layer for check default adapter (index.ts:488), absolute MUSTER_SOUL_ROOT requirement (soul-input.ts:10-16). Non-blocking note for the orchestrator: post-rebase, the broadened SC-002 grep shows 10 staging sites (2-11) plus one doc-comment match in tests/scripts/walk-enoent.test.ts:5 (WP01 artifact) - judge at the mission-wide SC-002 end-state check.
