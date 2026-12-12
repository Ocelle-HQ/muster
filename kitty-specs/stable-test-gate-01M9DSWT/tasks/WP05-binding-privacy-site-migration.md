---
work_package_id: WP05
title: "binding-privacy site migration (site 2 + redesigns)"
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
- T019
- T020
- T021
- T022
phase: "Phase 3 - Staging migration & redesigns"
model: opus
execution_mode: code_change
owned_files:
- tests/report/binding-privacy.test.ts
authoritative_surface: tests/report/binding-privacy.test.ts
agent: "claude"
shell_pid: "126497"
history:
- "Created by the orchestrator (ocelle-design tasks phase) for mission stable-test-gate-01M9DSWT"
---

# WP05 — binding-privacy site migration (site 2 + redesigns)

## Objective

IC-04 + IC-05 merged for `tests/report/binding-privacy.test.ts`: migrate the site-2 staging dir
off the repo root and redesign the marker-iteration assertions the migration inverts (NFR-004).

## Site facts (spec site table row 2)

- Staging: `mkdtemp(join(process.cwd(), ".binding-private-member-"))` at `:162`; command
  exercised: `check` (+`--report`) — root-confined, so the site needs the stub.
- The per-iteration marker substitution (`:168-185`) changes the input bytes → the digest changes →
  the inputId-stability (`:178`) and fingerprint-stability (`:185`) assertions fail post-migration:
  the external identity `<layer>:external:<encoded-basename>:<sha256-of-input-bytes>`
  (`src/cli/report/writer.ts:95`) is digest-keyed, and the fingerprint artifact is
  `identity.inputId` for location-less external inputs.

## Procedure

### T019 — P3 probe (real output first)

Migrate the staging first (T020's edit), then run the exercised path and capture the real report
output for the marker-iteration cases: what id/fingerprint the report actually carries per
iteration. Hand the snippets back — NFR-004: verified, not assumed.

### T020 — Staging migration + stub

- `mkdtemp(join(process.cwd(), ".binding-private-member-"))` → `mkdtemp(join(tmpdir(), …))`.
- `vi.stubEnv("MUSTER_SOUL_ROOT", <absolute staged root>)` (absolute; relative fails by design,
  `src/cli/soul-input.ts:10-16`); cleanup per file convention.

### T021 — `:168-185` marker-iteration redesign

Per NFR-004, either assert that the redaction properties still hold while id/fingerprint change
with content (the privacy property survives; identity moves), or restructure so the secret varies
without moving identity-relevant bytes. Choose against the T019 evidence; the test must still
prove what its name claims — private members redacted.

Two guarantees stay separate assertions (PR #218 finding 4): literal redaction — the private
member is absent from the report bytes (the `:176` intent); and fingerprint stability — a case
that varies the private value while holding input identity fixed and asserts equal fingerprints,
using a fixture or the fingerprinting boundary directly, as appropriate against the T019
evidence. The original `:184-185` shape (fingerprint stable across byte-changing iterations) is
retired: post-migration the external inputId is byte-keyed, so a moved fingerprint no longer
distinguishes instability from an input change.

### T022 — Verification

- File green; `pnpm typecheck:tests` green.
- Post-migration the file's staging no longer matches the cwd grep
  (`rg -n "mkdtemp\(join\((process|mode)" tests/report/binding-privacy.test.ts` — SC-002 end state).
- Stub cleanup verified (no env leak into sibling files).
- Hand back: diff, probe snippets, runs, typecheck output, and the assertion that preserves the fingerprint-stability guarantee (PR #218 finding 4).

## Constraints

- Own only `tests/report/binding-privacy.test.ts`. No `src/` changes; stub-only `MUSTER_SOUL_ROOT`
  usage (C-003); no new dependencies; C-004 guard untouched.

## Activity Log

- 2026-12-11T16:45:27Z – omp – shell_pid=126497 – Assigned agent via action command
- 2026-12-11T17:17:52Z – omp – shell_pid=126497 – WP05 implementation complete: site-2 staging migrated off the repo root and the marker-iteration assertions redesigned per NFR-004 (T019–T022 work done). Per the mission rules file, NO status moves, NO mark-status, NO commits were performed — hand-back to the orchestrator.

  Files changed (owned): `tests/report/binding-privacy.test.ts` only (+34/−9, the single review surface). Out-of-map edits: none. C-004 guard (`tests/scripts/check-rubric-citations.test.ts`) byte-untouched; no `src/`, `package.json`, `pnpm-lock.yaml`, or runner-config changes (NFR-003); `MUSTER_SOUL_ROOT` stubbed, never extended (C-003); no new dependencies. Start ref: lane-e branch `kitty/mission-stable-test-gate-01M9DSWT-lane-e` based on mission tip `8c86024`; the work sits uncommitted in the lane worktree for the orchestrator to commit. `git status` in the lane shows exactly one modified file.

  T020 staging migration: `mkdtemp(join(process.cwd(),".binding-private-member-"))` → `mkdtemp(join(tmpdir(),".binding-private-member-"))` + `vi.stubEnv("MUSTER_SOUL_ROOT",local)` (mkdtemp result is already absolute; the `soul-input-root.test.ts:52`/`static-projections.test.ts:351` stub convention); cleanup unchanged (test-local `finally rm`, `afterEach` `vi.unstubAllEnvs`). SC-002 end state verified: `rg -n "mkdtemp\(join\((mode|process)" tests/report/binding-privacy.test.ts` → no match (exit 1); no `process.cwd()` remains in the file.

  T019 P3 probe — real report output per marker iteration (verified, not assumed; capture: `/tmp/oc-m37-impl/m37-wp05-probe-output.jsonl`, run log `m37-wp05-probe.log`). Verbatim per-iteration records (jq-extracted fields; `writtenDigest` = sha256 of the bytes the test wrote that iteration):

  ```
  {"index":0,"marker":"first-private-binding-member","filename":"rfc1-check-fd6cc1aca5a5747d17af0a443667be14e2e2bf956266f86625461f0468205437.json","inputId":"rfc1:external:Soul.md:05256a5d8b58ec7aff3ac5fc1e9757b22037f0e241dad007fb1f5d21e38167df","writtenDigest":"05256a5d8b58ec7aff3ac5fc1e9757b22037f0e241dad007fb1f5d21e38167df","findings":[{"ruleId":"rfc1/§25","level":"error","fingerprint":"e3e9451d5c33859a558cf159dc710a567964d525ce8a2c911415320c3a9a43d2","logicalPath":"[redacted]","uri":null,"message":"unknown top-level key outside RFC-1 keyspace"}]}
  {"index":1,"marker":"second-private-binding-member","filename":"rfc1-check-3ae433521ac5165e91ca90a89a4710540b3b5487523788bc36e6f7b93d59b55b.json","inputId":"rfc1:external:Soul.md:00b6ff0dbdf30e94c991a21384a8fe01ded77c7a5f979367631e7822690f1c38","writtenDigest":"00b6ff0dbdf30e94c991a21384a8fe01ded77c7a5f979367631e7822690f1c38","findings":[{"ruleId":"rfc1/§25","level":"error","fingerprint":"7097927083e300710d77399f16ec67445c56743a127c2c9a60f01b7e49cc1299","logicalPath":"[redacted]","uri":null,"message":"unknown top-level key outside RFC-1 keyspace"}]}
  ```

  Probe facts: (1) the external identity is exactly `<layer>:external:<encoded-basename>:<sha256-of-input-bytes>` — `inputId`'s digest equals the sha256 of the written bytes in BOTH iterations; (2) the inputId moves with the substituted content (05256a… → 00b6ff…); (3) the finding fingerprint moves with it (e3e945… → 709792…), because the artifact for location-less external inputs is `identity.inputId` (`static.ts:126-127`); (4) the redaction properties survive migration unchanged — the `rfc1/§25` finding still carries `location.logicalPath === "[redacted]"` (external inputs lose `uri` but keep `logicalPath`, which `scrubProjection` redacts), the report bytes contain no marker, and stdout does.

  Red-first evidence (post-migration, pre-redesign): `pnpm vitest run tests/report/binding-privacy.test.ts` — exit 1, `Tests 1 failed | 6 passed (7)`; the `:178` inputId-stability assertion fails for the right reason (the digest-keyed external id moves with the marker substitution):

  ```
  AssertionError: expected 'rfc1:external:Soul.md:00b6ff0dbdf30e9…' to be 'rfc1:external:Soul.md:05256a5d8b58ec7…' // Object.is equality
  Expected: "rfc1:external:Soul.md:05256a5d8b58ec7aff3ac5fc1e9757b22037f0e241dad007fb1f5d21e38167df"
  Received: "rfc1:external:Soul.md:00b6ff0dbdf30e94c991a21384a8fe01ded77c7a5f979367631e7822690f1c38"
   ❯ tests/report/binding-privacy.test.ts:179:30
  ```

  (capture `m37-wp05-red-migrated.log`; baseline pre-migration: 7 passed, `m37-wp05-baseline.log`).

  T021 redesign: the single `it` split into two, the two guarantees as separate assertions (PR #218 finding 4). (a) CLI test, renamed "redacts a private RFC-1 finding member from the report while its external identity and fingerprint move with the content": keeps the marker loop, status/stderr/stdout and literal-redaction assertions (`bytes not contain marker`; the `[redacted]` finding lookup unchanged); replaces the stability assertions with the documented external form verified against the probe — `expect(report.inputId).toBe("rfc1:external:Soul.md:"+sha256(content))` per iteration (binding-cli.test.ts:370/:422 convention; `sha256` helper copied from binding-cli.test.ts:11) — and `expect(fingerprints[1]).not.toBe(fingerprints[0])` after the loop. (b) New boundary test "omits a private RFC-1 finding member from its fingerprint at a fixed input identity": `withFindingIdentity` + `new Projection("rfc1").finding(...)` called directly (the `finding-identity.test.ts:31-57` fingerprinting-boundary convention), fixed stand-in external identity, two distinct private member values → `expect(...).toBe(...)` equal fingerprints. The original `:184-185` shape (fingerprint stable across byte-changing iterations) is retired: post-migration the external inputId is byte-keyed, so a moved fingerprint no longer distinguishes instability from an input change.

  Gates (lane worktree; Node v22.22.2, pnpm 10.27.0, vitest 5.1.2; scratch under `/tmp/oc-m37-impl/`, prefix m37-wp05-):
  - `pnpm vitest run tests/report/binding-privacy.test.ts` — green, `Tests 8 passed (8)` (m37-wp05-green.log).
  - `pnpm typecheck` — exit 0 (m37-wp05-typecheck.log). `pnpm typecheck:tests` — exit 0 (m37-wp05-typecheck-tests.log).
  - C-004 guard standalone: `pnpm vitest run tests/scripts/check-rubric-citations.test.ts` — `Tests 20 passed (20)`, byte-untouched (m37-wp05-c004.log).
  - Stub-cleanup check (no env leak into a sibling): combined `pnpm vitest run tests/report/binding-privacy.test.ts tests/scripts/check-rubric-citations.test.ts` — `Test Files 2 passed (2)`, `Tests 28 passed (28)`; in-file, the boundary test runs after the stubbing CLI test and passes under `afterEach` `vi.unstubAllEnvs`. The whole `tests/scripts/` directory was never run as a check.
  - SC-002 grep on the owned file — no match (exit 1); residue grep `process\.cwd|appendFile|oc-m37` — no match (probe instrumentation fully removed).

  Interpretations recorded:

  1. Redesign option chosen against the T019 evidence: "redaction properties hold while id/fingerprint change with content" (option (a)). The alternative (vary the secret without moving identity-relevant bytes) is unreachable through the CLI path: the private member IS input bytes, and the external identity is keyed on exactly those bytes — the probe verified both. The fingerprint-stability guarantee therefore moves to "the fingerprinting boundary directly" (option (b) of T021's fixture/boundary choice), the only way to hold input identity fixed while the private value varies.
  2. The original single test name split across the two `it`s: each name now matches exactly what its test proves (literal redaction + identity-move in the CLI test; member-omission-from-fingerprint at fixed identity in the boundary test). The task's "the test must still prove what its name claims — private members redacted" is honored by the CLI test's name and its `bytes not contain marker` + `[redacted]`-finding proofs.
  3. The boundary test's `projectId` predicate is a test-local stand-in mirroring the production projection (`value.includes(...) ? null : value` nulls the private ids; production nulls ids the endpoint redactor treats as private, `src/cli/index.ts:428`) — the `finding-identity.test.ts:33` `private-test` precedent. That the member is genuinely private at this site is proved by the CLI test (redacted `[redacted]` logicalPath; marker absent from report bytes), not re-proved at the boundary.
  4. The `:182-183` redacted-finding lookup needed no change: the probe verified external inputs keep `location.logicalPath` (scrubbed to `[redacted]`) while losing `uri`; only the two stability assertions (`:178`/`:185`) and the test name were inverted by the migration.
  5. No terminology renames or new domain terms were introduced (the diff uses the spec's own wording), so the charter terminology-canon context was not run.
  6. Full `pnpm test` deliberately not run here: the assignment's gates are the scoped runs above; the NFR-002 ten-run gate is the operator's post-merge step.

  Hand-back (tasks.md hand-back 4 — assertions preserving the original guarantees): fingerprint stability at fixed input identity = the boundary test's `expect(fingerprint("first-private-binding-member")).toBe(fingerprint("second-private-binding-member"))` (equal fingerprints while only the private member value varies, at a fixed stand-in external identity — the private member is omitted from the fingerprint key); literal redaction = the CLI test's `expect(bytes).not.toContain(marker)` plus the `[redacted]`-finding lookup. The orchestrator records the P3 snippet above in research.md (probe-results section).
- 2026-12-11T17:34:28Z – claude – shell_pid=126497 – Started review via action command
- 2026-12-11T17:58:05Z – user – shell_pid=126497 – Review passed: independent verification complete. Scope clean (only tests/report/binding-privacy.test.ts +34/-9; src/, package.json, lockfile, runner config, C-004 guard untouched). Gates re-run in lane: binding-privacy 8 passed x2 (deterministic), C-004 guard 20 passed, combined 28 passed (no stub leak), typecheck + typecheck:tests exit 0. SC-002 grep clean, no process.cwd residue, key confinement clean. P3 probe independently reproduced byte-identically on a scratch copy: digest-keyed external inputId = sha256 of written bytes, [redacted] logicalPath finding, marker-free report bytes, fingerprint moves with content. Plant results: (a) cwd-staging revert caught by SC-002 grep (and the test itself fails under project-namespace identity); (b) with the boundary equal-fingerprints assertion dropped, a plain unprotect-member regression is still caught by finding-identity.test.ts:47 strict-digest pin, but a null-fallback (?? member) fingerprint-key regression is caught by nothing (17/17 green) - with the assertion present the boundary test alone catches it, confirming it is the sole and sufficient guardian of the hand-back-4 guarantee; (c) fixed-string inputId assertion red at iteration 1; (d) credential-redaction regression leaks the marker and the redaction assertion fires. All six recorded interpretations verified against source (index.ts:428, static.ts:126-127, writer.ts:95, finding-identity.test.ts:33, binding-cli.test.ts:11 citations exact). Anti-pattern checklist: all PASS/N/A. Non-blocking note: the activity log's binding-cli.test.ts:370/:422 citation is the dev@6ac978a baseline numbering shifted by the WP04 merge (convention now at :93/:105/:379/:431); the cited convention is real.
