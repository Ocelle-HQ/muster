---
work_package_id: WP10
title: "static-projections site migration (site 8 + redesign)"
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
- T035
- T036
- T037
- T038
phase: "Phase 3 - Staging migration & redesigns"
model: opus
execution_mode: code_change
owned_files:
- tests/report/static-projections.test.ts
authoritative_surface: tests/report/static-projections.test.ts
agent: "omp"
shell_pid: "126497"
history:
- "Created by the orchestrator (ocelle-design tasks phase) for mission stable-test-gate-01M9DSWT"
---

# WP10 — static-projections site migration (site 8 + redesign)

## Objective

IC-04 + IC-05 merged for `tests/report/static-projections.test.ts`: migrate the site-8 staging dir
off the repo root and redesign the identity-collapse assertions with distinct bytes per input
(OD-004), preserving the collision proof's intent.

## Site facts (spec site table row 8)

- Staging: `mkdtemp(join(process.cwd(), ".muster-report-identity-"))` at `:413`; command
  exercised: `check` (+`--report`) — root-confined, so the site needs the stub.
- The test reads the fixture bytes (`:415`), writes them identically to two subdirs (`:417-421`),
  runs the check (`:422-424`), then asserts `toHaveLength(2)` (`:427`) and a Set of size 2 (`:431`).
- Post-migration both inputs are external, and the external identity is
  `<layer>:external:<encoded-basename>:<sha256-of-input-bytes>` (`src/cli/report/writer.ts:95`):
  equal name + equal bytes → **same identity → one report → the assertions fail**. The collapse is
  the documented external behaviour, not a bug (OD-004).

## Procedure

### T035 — P3 probe (real output first)

Migrate the staging first (T036's edit), then run the exercised path with the equal-name/equal-byte
pair and capture the real report output: the collapsed identity, the digest, the report file count.
Hand the snippets back — NFR-004: verified, not assumed.

### T036 — Staging migration + stub

- `mkdtemp(join(process.cwd(), ".muster-report-identity-"))` → `mkdtemp(join(tmpdir(), …))`
  (from `node:os`).
- `vi.stubEnv("MUSTER_SOUL_ROOT", <absolute staged root>)` — absolute (a relative value fails by
  design, `src/cli/soul-input.ts:10-16`); cleanup per file convention.

### T037 — `:427`/`:431` distinct-bytes redesign (OD-004)

Give the two staged inputs **distinct bytes** so the digest-keyed external identities differ:
the collision proof survives as "distinct bytes → distinct reports" (`toHaveLength(2)` and Set
size 2 hold again). The test's intent — no collision between distinct inputs — must be preserved,
not just made green (IC-05 risks): a future equal-name/equal-byte collision remains the documented
external behaviour and is asserted nowhere as a guarantee of separation.

The distinct-bytes case is not the only identity coverage: also keep the project-path collision
case — identical bytes (and same basename) at two distinct project paths must still produce two
distinct reports (`toHaveLength(2)` + Set size 2); a regression that collapses the two project
inputs must still fail (PR #218 finding 3). Mechanism guidance: tracked fixtures for the project
inputs, staging only the report output in `tmpdir()`; choose the exact shape against the T035
evidence (NFR-004) — the SC-002 end state (no cwd staging) holds either way.

### T038 — Verification

- File green; `pnpm typecheck:tests` green.
- Post-migration the file's staging no longer matches
  `rg -n "mkdtemp\(join\((process|mode)" tests/report/static-projections.test.ts` (SC-002 end
  state).
- Stub cleanup verified (no env leak into sibling files).
- Hand back: diff, probe snippets, runs, typecheck output, and the assertions that preserve the project-path collision guarantee (PR #218 finding 3).

## Constraints

- Own only `tests/report/static-projections.test.ts`. No `src/` changes (NFR-003); stub-only
  `MUSTER_SOUL_ROOT` usage (C-003); no new dependencies; C-004 guard untouched.

## Activity Log

- 2026-12-11T19:16:23Z – omp – shell_pid=126497 – Assigned agent via action command
- 2026-12-11T19:44:52Z – omp – shell_pid=126497 – WP10 implementation complete: site-8 staging migrated off the repo root and the identity-collapse case redesigned per OD-004 (T035–T038 work done). Per the mission rules file, NO status moves, NO mark-status, NO commits were performed — hand-back to the orchestrator.

  Files changed (owned): `tests/report/static-projections.test.ts` only (+45/−5, the single review surface). Out-of-map edits: none. C-004 guard (`tests/scripts/check-rubric-citations.test.ts`) byte-untouched; no `src/`, `package.json`, `pnpm-lock.yaml`, or runner-config changes (NFR-003); `MUSTER_SOUL_ROOT` stubbed, never extended (C-003); no new dependencies. Start ref: lane-j branch `kitty/mission-stable-test-gate-01M9DSWT-lane-j` based on mission tip `1404669`; the work sits uncommitted in the lane worktree for the orchestrator to commit. `git status` in the lane shows exactly one modified file.

  T036 staging migration: `mkdtemp(join(process.cwd(), ".muster-report-identity-"))` → `mkdtemp(join(tmpdir(), ".muster-report-identity-"))` + `vi.stubEnv("MUSTER_SOUL_ROOT", dir)` (mkdtemp result is already absolute; the WP04/WP05/WP06 stub convention, e.g. binding-privacy.test.ts:165-166; this file's own first portable test at :353); cleanup `vi.unstubAllEnvs()` + test-local `finally rm` (this file's convention). SC-002 end state verified: `rg -n "mkdtemp\(join\((process|mode)" tests/report/static-projections.test.ts` → no match (exit 1).

  T035 P3 probe — real report output (verified, not assumed; capture `/tmp/oc-m37-impl/m37-wp10-probe-output.jsonl`, run log `m37-wp10-probe.log`; probe script `m37-wp10-probe.mts` via `pnpm exec tsx` from the lane root, exercising the same `runCli(["check", …, "--report", …])` path the test uses). Verbatim:

  ```
  {"case":"A-equal-name-equal-byte-external","exitCodes":[0,0],"reportFileCount":1,"names":["rfc1-check-ba0ee216cf6f5cb18350d53edcdb3c9669e600152ad553efef56d4e6dcbe3144.json"],"reports":[{"filename":"rfc1-check-ba0ee216cf6f5cb18350d53edcdb3c9669e600152ad553efef56d4e6dcbe3144.json","inputId":"rfc1:external:Soul.md:ca76362467369e1be7993cb8374c0a1aeccc505feee60afad04b7320c7395ad9"}]}
  {"case":"A-digest-check","writtenBytesSha256":"ca76362467369e1be7993cb8374c0a1aeccc505feee60afad04b7320c7395ad9","inputIdDigestMatches":true,"distinctInputIds":1}
  {"case":"B-distinct-bytes-external","exitCodes":[0,0],"reportFileCount":2,"names":["rfc1-check-59e1bc5ee58b07304c6714193e6d8b61ac2a9088c811668fe36300d3a29c73f2.json","rfc1-check-ba0ee216cf6f5cb18350d53edcdb3c9669e600152ad553efef56d4e6dcbe3144.json"],"reports":[{"filename":"rfc1-check-59e1bc5ee58b07304c6714193e6d8b61ac2a9088c811668fe36300d3a29c73f2.json","inputId":"rfc1:external:Soul.md:958a83e0914f6f49e67a90f7120b51f12dedcb0d3bde41f444a5a9444c81cbff"},{"filename":"rfc1-check-ba0ee216cf6f5cb18350d53edcdb3c9669e600152ad553efef56d4e6dcbe3144.json","inputId":"rfc1:external:Soul.md:ca76362467369e1be7993cb8374c0a1aeccc505feee60afad04b7320c7395ad9"}]}
  {"case":"B-digest-check","firstInputId":"rfc1:external:Soul.md:958a83e0914f6f49e67a90f7120b51f12dedcb0d3bde41f444a5a9444c81cbff","firstExpected":"rfc1:external:Soul.md:ca76362467369e1be7993cb8374c0a1aeccc505feee60afad04b7320c7395ad9","secondInputId":"rfc1:external:Soul.md:ca76362467369e1be7993cb8374c0a1aeccc505feee60afad04b7320c7395ad9","secondExpected":"rfc1:external:Soul.md:958a83e0914f6f49e67a90f7120b51f12dedcb0d3bde41f444a5a9444c81cbff","firstMatches":false,"secondMatches":false,"distinctInputIds":2}
  {"case":"C-project-path-collision-identical-bytes","exitCodes":[0,0],"reportFileCount":2,"names":["rfc1-check-4ed64d8551c4db844c1f2a79d246444d5ccb7e3a49d2e95baf57c76e398df6af.json","rfc1-check-dd811b5c4001d1e99bac3546d5f9248d563023c11faeb53792dd10ea945e13c6.json"],"reports":[{"filename":"rfc1-check-4ed64d8551c4db844c1f2a79d246444d5ccb7e3a49d2e95baf57c76e398df6af.json","inputId":"rfc1:project:examples/behave/Soul.md"},{"filename":"rfc1-check-dd811b5c4001d1e99bac3546d5f9248d563023c11faeb53792dd10ea945e13c6.json","inputId":"rfc1:project:examples/soul/Soul.md"}]}
  {"case":"C-bytes-check","behaveSha256":"3704f2023e30899521ba1b8c6c8b50337bf4d0a75c26cf6a732084aaa289dde0","soulSha256":"3704f2023e30899521ba1b8c6c8b50337bf4d0a75c26cf6a732084aaa289dde0","bytesIdentical":true,"exitCodes":[0,0]}
  ```

  (Reading note for the B lines: `first*`/`second*` are positional labels from the probe's write order; `readdir` returned the two reports in filename-hash order, so the positions are swapped — the set of inputIds is exactly the set of the two written-bytes digests: {958a83e0…, ca763624…} = {sha256(raw+"\n"), sha256(raw)}, `distinctInputIds` 2.)

  Probe facts: (1) the equal-name/equal-byte external pair collapses to ONE report — `rfc1:external:Soul.md:ca763624…`, the digest equal to the sha256 of the written fixture bytes (`inputIdDigestMatches` true; `reportFileCount` 1) — OD-004's premise confirmed empirically, no deviation; (2) distinct bytes (fixture vs fixture + one trailing newline) → two reports, each identity carrying its own written digest, `check` still exits 0 for both; (3) the tracked-fixture pair `examples/soul/Soul.md` + `examples/behave/Soul.md` — the only same-basename byte-identical pair in the repo (repo-wide content scan) — at identical bytes and distinct project paths → two distinct reports `rfc1:project:examples/soul/Soul.md` / `rfc1:project:examples/behave/Soul.md`, `check` exits 0 for both (also confirmed standalone via `pnpm dev check` before the probe).

  Red-first evidence (post-migration, pre-redesign): `pnpm vitest run tests/report/static-projections.test.ts` — exit 1, `Tests 1 failed | 21 passed (22)`; the `:427` `toHaveLength(2)` fails for the right reason — the collapse:

  ```
  AssertionError: expected [ Array(1) ] to have a length of 2 but got 1
   ❯ tests/report/static-projections.test.ts:428:21
  ```

  (capture `m37-wp10-red-migrated.log`; pre-migration baseline `Tests 22 passed (22)`, tail capture `m37-wp10-baseline.log`.)

  T037 redesign: the single `it` split into two (WP05 precedent), the guarantees separate. (a) "writes distinct reports for external same-basename inputs with distinct bytes": tmpdir staging + absolute stub; the two staged inputs keep the same basename (`Soul.md`) with distinct bytes (fixture vs fixture + trailing newline — the probe verified `check` still exits 0, so the original success-path semantics hold); the ruled `:427` `toHaveLength(2)` and `:431` Set-size-2 assertions are preserved, plus the NFR-004 exact form verified against the probe (binding-cli.test.ts:93/:105 + binding-privacy.test.ts:184 convention; `sha256` helper copied from binding-cli.test.ts:11). (b) "writes distinct reports for identical same-basename project inputs" (original name kept — it still proves exactly that): the project-path collision case (PR #218 finding 3) on tracked fixtures; report output staged in tmpdir only (`.muster-report-project-`), no stub (inputs stay inside the project root — output-only dirs are not root-confined); a premise assertion pins the two fixtures byte-identical so a future fixture edit fails loudly instead of silently weakening the proof.

  Gates (lane worktree; Node v22.22.2, pnpm 10.27.0, vitest 5.1.2; scratch under `/tmp/oc-m37-impl/`, prefix m37-wp10-; gate commands under the heavy wrapper):
  - `pnpm vitest run tests/report/static-projections.test.ts` — green twice consecutively, `Tests 23 passed (23)` each run (m37-wp10-green-1.log, m37-wp10-green-2.log) — determinism spot-check.
  - `pnpm vitest run tests/scripts/check-rubric-citations.test.ts` — `Tests 20 passed (20)`, byte-untouched (m37-wp10-c004.log).
  - Combined `pnpm vitest run tests/report/static-projections.test.ts tests/scripts/check-rubric-citations.test.ts` — `Test Files 2 passed (2)`, `Tests 43 passed (43)`: no stub leak (m37-wp10-combined.log). The whole `tests/scripts/` directory was never run as a check.
  - `pnpm typecheck` — exit 0 (m37-wp10-typecheck.log). `pnpm typecheck:tests` — exit 0 (m37-wp10-typecheck-tests.log).
  - SC-002 grep on the owned file — no match (exit 1). Residue grep on the owned file for `process\.cwd`, probe instrumentation (`oc-m37`), and home-path tokens: the only `process.cwd` hits are the three pre-existing manifest-path constructions (:307, :308, :385 — untouched by this WP); no probe instrumentation, no user paths.

  Interpretations recorded:

  1. The exact external-form assertion in (a) goes beyond the literal `:427`/`:431` wording ("`toHaveLength(2)` and Set size 2 hold again"): chosen against the T035 evidence per the prompt's "choose the exact shape against the T035 evidence (NFR-004)" and the merged WP04/WP05 convention of pinning the digest-keyed form against the written bytes; it strengthens, not replaces, the ruled assertions (both still present).
  2. Project-path collision mechanism: the prompt's "tracked fixtures for the project inputs" — a repo-wide content scan found exactly one same-basename byte-identical tracked pair, `examples/soul/Soul.md` ≡ `examples/behave/Soul.md` (sha256 3704f202… both); the test asserts that byte-identity as a premise so fixture drift cannot silently drop the guarantee. Report output staged in tmpdir only; no stub (inputs stay inside the project root).
  3. Distinct-bytes variant: fixture + one trailing newline — the smallest byte edit that moves the digest; the probe verified `check` still exits 0 (the edited soul stays valid), preserving the original success-path semantics.
  4. Test (a)'s name states what it proves; test (b) keeps the original name, which still matches exactly what it proves (the WP06 review criterion). The equal-name/equal-byte collapse itself is asserted nowhere (documented external behaviour per OD-004 — no separation guarantee is claimed for it).
  5. No terminology renames or new domain terms were introduced (the diff uses the spec's own wording), so the charter terminology-canon context was not run.
  6. Full `pnpm test` deliberately not run here: the assignment's gates are the scoped runs above; the NFR-002 ten-run gate is the operator's post-merge step.

  Hand-back (tasks.md hand-back 4 — assertions preserving the original guarantees, verbatim from the final file):

  - Project-path collision at identical bytes (PR #218 finding 3), test (b) — premise + collision proof:

    ```ts
      const [first, second] = tracked;
      expect(await sha256(await readFile(first))).toBe(await sha256(await readFile(second)));
    ```

    ```ts
      const names = await readdir(destination);
      expect(names).toHaveLength(2);
      const reports = await Promise.all(names.map(async (name) =>
        JSON.parse(await readFile(join(destination, name), "utf8"))
      ));
      expect(new Set(reports.map(({ inputId }) => inputId)).size).toBe(2);
    ```

    (identical bytes, same basename, two distinct project paths → two `rfc1:project:` reports; a regression that collapses the two project inputs fails the Set assertion.)

  - Distinct-input separation under the migrated external identity, test (a) — ruled cardinality + NFR-004 form:

    ```ts
      const inputIds = reports.map(({ inputId }) => inputId).sort();
      expect(new Set(inputIds).size).toBe(2);
      // NFR-004: the external identity carries the digest of the written bytes;
      // verified against the real report output, not assumed.
      expect(inputIds).toEqual(contents.map(content =>
        "rfc1:external:Soul.md:" + sha256(content)).sort());
    ```

    The orchestrator records the P3 snippets above in research.md (probe-results section).
- 2026-12-11T19:50:27Z – omp – shell_pid=126497 – WP09 site-7 OD-002 keep-verdict comment added (comment-only; 6/6 claims verified against source); 5/5 x2; typecheck x2 green; grep 1 match (site-7 line, comment adds none)
- 2026-12-11T19:50:29Z – omp – shell_pid=126497 – Started review via action command
- 2026-12-11T20:02:48Z – user – shell_pid=126497 – Review passed: site-8 migration + OD-004 redesign independently verified. Red-first reproduced on scratch (1 failed|21 passed, collapse at :428 for the right reason); T035 probe re-derived byte-identical with independent digest checks; lane-j gates green (static-projections 23x2, C-004 guard 20, combined 43 no stub leak, typecheck + typecheck:tests exit 0); SC-002 grep 0 matches on owned file and mission end-state exactly 3 kept lines; plants confirm collapse, premise drift, and cwd-staging regressions are caught (NFR-004 form assertion also catches the cwd revert); scope = owned file only, frozen surfaces untouched, key confinement clean. Non-blocking record note: the 'only same-basename byte-identical tracked pair' claim holds only when scoped to case-sensitive Soul.md files (repo-wide scan finds 13 exactly-two groups + README.gitkeep multi-groups); the test does not depend on uniqueness - the premise assertion pins byte-identity.
