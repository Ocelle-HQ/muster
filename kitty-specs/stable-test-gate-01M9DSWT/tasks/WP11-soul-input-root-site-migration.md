---
work_package_id: WP11
title: "soul-input-root site migration (sites 9/10/11 + :65 redesign)"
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
- T039
- T040
- T041
- T042
- T043
phase: "Phase 3 - Staging migration & redesigns"
model: opus
execution_mode: code_change
owned_files:
- tests/unit/soul-input-root.test.ts
authoritative_surface: tests/unit/soul-input-root.test.ts
agent: "omp"
shell_pid: "126497"
history:
- "Created by the orchestrator (ocelle-design tasks phase) for mission stable-test-gate-01M9DSWT"
---

# WP11 — soul-input-root site migration (sites 9/10/11 + `:65` redesign)

## Objective

IC-04 + IC-05 merged for `tests/unit/soul-input-root.test.ts` — one owner for three staging sites
(same file): migrate the site-9 staging root and the site-10/11 report output dirs off the repo
root, and redesign the `:65` artifact-id assertion (NFR-004; plan-squad R2-01 — SC-004's `:65`
clause was unowned before the plan-squad erratum; this WP owns it).

## Site facts (spec site table rows 9/10/11)

- **Site 9** (`:51`, `.muster-soul-root-`): staging root; the absolute stub **already exists** at
  `:52` (`vi.stubEnv("MUSTER_SOUL_ROOT", resolve(root))`) — it follows the root variable, so
  migrating the root to `tmpdir()` carries the stub along. Command exercised: `check` —
  root-confined.
- **Site 10** (`:80`, `.muster-soul-report-`) and **site 11** (`:101`, same prefix): report
  **output** dirs — not root-confined (inputs stay committed repo fixtures under the default
  root), so they migrate to `tmpdir()` with **no stub change**.
- **`:65`**: artifact-id assertion computed relative to the repo root — post-migration the input is
  external, so the report carries
  `<layer>:external:<encoded-basename>:<sha256-of-input-bytes>` (`src/cli/report/writer.ts:95`).
- **Confinement proofs** (`:42-48`, relative-stub failure — the `MUSTER_SOUL_ROOT` escape hatch):
  must still pass; NFR-001 is unchanged and `src/cli/soul-input.ts` is never modified.

## Procedure

### T039 — P3 probe (real output first)

Migrate the site-9 staging root first (T040's edit), then run the exercised path and capture the
real `:65` artifact-id output post-migration (external form, digest, report location). Hand the
snippets back — NFR-004: verified, not assumed.

### T040 — Site-9 staging root migration

- `mkdtemp(join(process.cwd(), ".muster-soul-root-"))` → `mkdtemp(join(tmpdir(), …))` (from
  `node:os`).
- The `:52` absolute stub follows the root automatically (`resolve(root)`); confirm it still
  resolves to the tmpdir path — a relative value fails by design (`src/cli/soul-input.ts:10-16`).

### T041 — `:65` artifact-id redesign

Replace the repo-root-relative id expectation with the documented external form from the T039
evidence (digest-keyed; changes with content; location property lost — `src/cli/index.ts:390-396`).

### T042 — `:80`/`:101` output-dir migration

- Both report output dirs → `mkdtemp(join(tmpdir(), …))`.
- **No stub change**: the inputs stay committed repo fixtures under the default root; output-only
  dirs are not root-confined.

### T043 — Verification

- File green; `pnpm typecheck:tests` green.
- Confinement proofs (`:42-48`) still pass (relative-stub failure) — NFR-001 unchanged.
- Post-migration none of the file's staging matches
  `rg -n "mkdtemp\(join\((process|mode)" tests/unit/soul-input-root.test.ts` (SC-002 end state);
  stub cleanup verified.
- Hand back: diff, probe snippets, runs, typecheck output.

## Constraints

- Own only `tests/unit/soul-input-root.test.ts`. No `src/` changes (NFR-003 — `soul-input.ts`
  itself is never modified); stub-only `MUSTER_SOUL_ROOT` usage (C-003); no new dependencies;
  C-004 guard untouched.

## Activity Log

- 2026-12-11T19:19:57Z – omp – shell_pid=126497 – Assigned agent via action command
- 2026-12-11T19:32:42Z – omp (WP11 implementer, lane-k) – T039/T040/T041/T042/T043 complete; sites 9/10/11 migrated onto tmpdir(); `:65` assertion redesigned to the verified external form; probe confirmed plan-squad R2-01's premise — no deviation-protocol trigger fired
  - **Files changed**: `tests/unit/soul-input-root.test.ts` (owned) — diff `1 file changed, 9 insertions(+),
    6 deletions(-)`: site-9 staging root (`:51` pre-edit) → `mkdtemp(join(tmpdir(), ".muster-soul-root-"))`
    (+ `tmpdir` import from `node:os`); the absolute stub unchanged (`resolve(root)` follows the root —
    tmpdir paths are absolute); the `:65` artifact-id assertion redesigned (verbatim below); site-10 (`:80`)
    and site-11 (`:101`) report output dirs → `mkdtemp(join(tmpdir(), ".muster-soul-report-"))` with **no stub
    change** (inputs stay committed repo fixtures under the default root); now-unused `relative`/`sep` imports
    dropped. No out-of-map files; no `src/` changes; C-004 guard byte-untouched (git status shows only the
    owned file).
  - **T039 probe evidence** (verified, not assumed). Red-first: after the T040 root migration only, the scoped
    run failed exactly at the artifact-id assertion (`1 failed | 6 passed`) — confinement proofs and the
    site-10/11 tests still passed. Verbatim failure excerpt:
    ```
    AssertionError: expected [ { …(3) } ] to deep equally contain { role: 'checked-file', …(2) }
    - Expected: { "id": "../../../../../../tmp/.muster-soul-root-AFdqtc/Soul.md", "role": "checked-file",
                 "sha256": "958a83e0914f6f49e67a90f7120b51f12dedcb0d3bde41f444a5a9444c81cbff" }
    + Received: [ { "id": "rfc1:external:Soul.md:958a83e0914f6f49e67a90f7120b51f12dedcb0d3bde41f444a5a9444c81cbff",
                   "role": "checked-file",
                   "sha256": "958a83e0914f6f49e67a90f7120b51f12dedcb0d3bde41f444a5a9444c81cbff" } ]
     ❯ tests/unit/soul-input-root.test.ts:65:50
    ```
    Standalone probe (scratch `/tmp/oc-m37-impl/m37-wp11-probe.mts`, tsx, cwd = lane root): same path via
    `runCli(["check", input, "--json", "--report", output])` with the tmpdir root and `MUSTER_SOUL_ROOT` set —
    full output:
    ```json
    {
      "exitCode": 0,
      "reportFilenames": ["rfc1-check-59e1bc5ee58b07304c6714193e6d8b61ac2a9088c811668fe36300d3a29c73f2.json"],
      "artifacts": [
        {
          "id": "rfc1:external:Soul.md:958a83e0914f6f49e67a90f7120b51f12dedcb0d3bde41f444a5a9444c81cbff",
          "role": "checked-file",
          "sha256": "958a83e0914f6f49e67a90f7120b51f12dedcb0d3bde41f444a5a9444c81cbff"
        }
      ],
      "artifactKeys": ["id", "role", "sha256"],
      "reportInputId": "rfc1:external:Soul.md:958a83e0914f6f49e67a90f7120b51f12dedcb0d3bde41f444a5a9444c81cbff",
      "computedExternalId": "rfc1:external:Soul.md:958a83e0914f6f49e67a90f7120b51f12dedcb0d3bde41f444a5a9444c81cbff",
      "checkJsonOk": true
    }
    ```
    Confirmed: (a) the migrated identity takes the external form `<layer>:external:<encoded-basename>:<sha256>`
    with layer `rfc1` (check default adapter, `src/cli/index.ts:488`); (b) the id digest equals the sha256 of
    the input bytes — the test's own computed value matches the report byte-for-byte; (c) the report filename
    is digest-keyed; (d) the artifact carries exactly `id`/`role`/`sha256` — no `location` property for
    external inputs (`locate()` → undefined, `src/cli/index.ts:390-396`). R2-01's premise holds; the redesign
    stayed within the ruled scope.
  - **Redesigned `:65` assertion** (verbatim, post-T041; now `:65-70`):
    ```ts
    const digest = createHash("sha256").update(bytes).digest("hex");
    // External inputs (outside the repo root) carry the digest-keyed external identity
    // (<layer>:external:<encoded-basename>:<sha256-of-input-bytes>); no location property.
    expect(report.suites[0]?.binding?.artifacts).toContainEqual({
      role: "checked-file", id: `rfc1:external:Soul.md:${digest}`, sha256: digest,
    });
    ```
  - **Gates** (lane-k, after `pnpm install`; base 90109cb):
    - baseline (pre-edit): `pnpm vitest run tests/unit/soul-input-root.test.ts` — Test Files 1 passed (1),
      Tests 7 passed (7), Duration 1.45s.
    - probe run (post-T040, pre-redesign): 1 failed | 6 passed (7) — the single failure is the artifact-id
      assertion (red-first evidence above); Duration 569ms.
    - post-T041/T042 run 1: Test Files 1 passed (1), Tests 7 passed (7), Duration 688ms; run 2 (consecutive,
      determinism spot-check): Test Files 1 passed (1), Tests 7 passed (7), Duration 654ms.
    - `pnpm vitest run tests/scripts/check-rubric-citations.test.ts` — Test Files 1 passed (1), Tests 20
      passed (20) (C-004 guard, byte-untouched); Duration 2.28s.
    - combined scoped run (owned file + C-004 guard, stub-leak check): Test Files 2 passed (2), Tests 27
      passed (27); Duration 2.26s.
    - `pnpm typecheck` (tsc --noEmit) — exit 0; `pnpm typecheck:tests` (tsc --noEmit -p tsconfig.tests.json)
      — exit 0.
    - SC-002 grep `rg -n "mkdtemp\(join\((mode|process)" tests/unit/soul-input-root.test.ts` — 0 matches
      (exit 1) after migration. Repo-wide `tests/` cross-check: remaining code matches are site 5
      (`privacy.test.ts:72`, mode-conditional `behave` staging, keep) and site 7 (`rule-pack-cli.test.ts:31`,
      OD-002 keep) — the two kept sites — plus `static-projections.test.ts:413` (site 8, owned by the
      concurrently running WP10 on lane-j, not yet migrated in this base) and a doc-comment mention in
      `walk-enoent.test.ts:5`. Observation only; WP10's file is outside this WP's scope.
    - Confinement proofs (`:43-49` post-edit, relative-stub failure for check/resolve) pass in every
      post-migration run — NFR-001 unchanged; `src/cli/soul-input.ts` untouched.
    - Stub cleanup: the file's `afterEach` (`vi.unstubAllEnvs()` / `vi.clearAllMocks()`) unchanged; every
      staged dir removed in `finally` (`rm(root)` / `rm(reports)`); git status shows no leftover
      `.muster-soul-*` dirs under the repo root (clean except the owned file).
  - **Interpretations**: (a) the redesigned id uses layer `rfc1` — the check default-adapter layer
    (`src/cli/index.ts:488`), taken from the verified report output, not assumed; (b) the digest is computed
    once and used for both the id and the `sha256` property — the probe shows the report's id digest and
    sha256 property carry the same value (the input-bytes digest); (c) the two-line comment above the
    assertion records the external form and the lost location property, matching the file's inline-comment
    convention; (d) line refs in this entry are post-edit (net +3 lines: the tmpdir import and two comment
    lines) — pre-edit refs `:51/:52/:65/:80/:101` map to post-edit `:52/:53/:65-70/:83/:104`; the
    confinement proofs move `:42-48` → `:43-49`; (e) the standalone probe ran under tsx with the scratch
    script in /tmp (per the rules' scratch convention) — no repo file added.
- 2026-12-11T19:35:18Z – omp – shell_pid=126497 – WP09 site-7 OD-002 keep-verdict comment added (comment-only; 6/6 claims verified against source); 5/5 x2; typecheck x2 green; grep 1 match (site-7 line, comment adds none)
- 2026-12-11T19:35:21Z – omp – shell_pid=126497 – Started review via action command
- 2026-12-11T19:44:46Z – user – shell_pid=126497 – WP11 review passed: sites 9/10/11 migrated to tmpdir() with stub following root (T040/T042); :65 assertion redesigned to verified external form rfc1:external:Soul.md:<sha256-of-input-bytes> (T041, NFR-004/R2-01). Confinement proofs byte-identical and passing; src/ and C-004 guard untouched; red-first reproduced in scratch (1 failed | 6 passed at the id assertion only); probe re-run byte-matches Activity Log; sensitivity mutations (wrong layer, wrong sha256) each fail; gates 7 passed x2, 20 passed, 27 passed combined, typecheck+typecheck:tests exit 0; SC-002 grep 0 matches in owned file. Interpretations (a)-(e) all verified. Non-blocking note: report filename is keyed by sha256 of canonicalJson([layer,command,inputId]), distinct from the artifact content digest — Activity Log claim (c) wording is loose but the test never asserts filenames.
