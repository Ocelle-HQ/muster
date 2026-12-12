---
work_package_id: WP03
title: "Invariants walk + NI-001 read tolerance"
dependencies: []
requirement_refs:
- FR-004
- FR-005
tracker_refs:
- "#205"
planning_base_branch: feat/stable-test-gate
merge_target_branch: kitty/mission-stable-test-gate-01M9DSWT
branch_strategy: "Planning artifacts for this mission were generated on feat/stable-test-gate. During /spec-kitty.implement this WP branches from a dependency-specific base; its completed changes merge into the mission branch kitty/mission-stable-test-gate-01M9DSWT (lanes.json mission_branch), and spec-kitty's mission merge lands the mission branch into feat/stable-test-gate (the PR branch) unless the human explicitly redirects the landing branch."
subtasks:
- T009
- T010
- T011
- T012
- T013
phase: "Phase 1 - Probes & red-first evidence"
model: opus
execution_mode: code_change
owned_files:
- tests/unit/invariants.test.ts
authoritative_surface: tests/unit/invariants.test.ts
agent: "omp"
shell_pid: "126497"
history:
- "Created by the orchestrator (ocelle-design tasks phase) for mission stable-test-gate-01M9DSWT"
---

# WP03 — Invariants walk + NI-001 read tolerance

## Objective

IC-03, two tolerances in one file (one review surface, per the IC's ownership hint):

1. **FR-004** (defense-in-depth, BD-005 as amended; OD-001 superseded): `walk()` at `tests/unit/invariants.test.ts:77`
   skips a directory that disappears mid-walk instead of throwing ENOENT, with FR-003's red-first
   evidence pattern.
2. **FR-005** (the surface that actually races, OD-003): NI-001's git-enumerated per-file read —
   `readFileSync` at `:320` over the `git ls-files --cached --others --exclude-standard` listing
   at `:104` — skips a vanished file (ENOENT) instead of crashing the module-load scan.

## Why the probe comes first (P2)

The NI-001 scan runs at **module load** (`:317-330` block; the temp prefixes are confirmed
non-ignored and absent from `BASE_EXCLUDES`, so git enumeration sees staged files and a staged
file vanishing between listing and read crashes the scan mid-suite). The file's convention comment
at `:148` anticipates module-scope helpers, but the file has **zero export statements** today.
The probe pins the testable seam: an in-file helper under a hoisted-flag-gated
`vi.mock("node:fs", importOriginal)` wrapper (the `vi.mock` hoist places the mock above the
module-load execution). For the `walk()` tolerance no seam is needed at all — the test lives in
the same file and calls `walk()` directly from an `it()` block (`:498`/`:515` precedent).

## Procedure

### T009 — P2 probe (seam decision)

- Determine how the module-load scan's red-first evidence is expressed in-file: hoisted-flag
  wrapper armed before import, scan re-run or guarded re-execution, or whatever the seam analysis
  shows. Record the decision + red/green run output for hand-back.
- **STOP rule** (research.md P2 fallback): if no in-file seam works and the scan must be
  restructured beyond in-file scope, stop and hand back a restructure proposal with the
  constraint that motivates it. Do not restructure unilaterally.
- Note what must NOT change: the git enumeration itself (`:104`) and the lstat guard (`:120`).

### T010 — FR-004 red-first evidence

- Test calls `walk()` from an `it()` block with the hoisted-flag-gated `vi.mock("node:fs",
  importOriginal)` wrapper deleting a fixture subdirectory after the parent listing.
- Confirm red against the current `walk()` (ENOENT propagates) for the right reason.

### T011 — FR-004 implementation

- Same vanished-directory tolerance as the script walker: ENOENT-only skip, treat the vanished
  subtree as empty. `walk()` is module-private and called only with fixed subtrees
  (`:335`, `:374-375`, `:396-398`, `:414`, `:498`, `:515`) — never with the repo root — so the
  tolerance cannot change what the guards see for existing trees (the spec records the subset-skip
  nuance as unreachable for this mission's race).

### T012 — FR-005 red-first evidence

- Stage a file under a git-enumerated prefix, make it vanish between the `:104` listing and the
  `:320` read; confirm the module-load scan crashes today (red) for the right reason.
- Staging constraints (post-tasks squad R2-08/N-2): the staged basename must not match any
  citation-candidate shape in the rubric corpus (`extractCitations` over `docs/rubric/*.md` —
  `isPathMatch` `:139-141` suffix-matches bare basenames; exactly one exists today, `trigger.ts`),
  and the staging mechanism must not be `mkdtemp(join(process.cwd(), …))` in test source — the
  SC-002 end-state key-check grep must return exactly the two kept sites. Stage with a plain unique
  file (`writeFileSync`, e.g. `vanished-fixture-<rand>.txt`) whose content is inert to every
  repo-wide guard; record the chosen name in the hand-back.

### T013 — FR-005 implementation

- ENOENT-tolerant per-file read in the `:317-330` scan block: a vanished file is skipped, the
  scan completes. Enumeration (`:104`) and lstat guard (`:120`) untouched; the guards' scan
  semantics (which files each guard sees) unchanged for stable trees.

## Verification (hand-back)

- Seam decision + red/green run output for both tolerances (command, exit codes, failure reasons,
  vitest version).
- The file's existing guards all still pass (run the full file, not just the new tests).
- `pnpm typecheck:tests` green.

## Constraints

- Own only `tests/unit/invariants.test.ts`. No `src/` changes (NFR-003); no new dependencies;
  no runner-config changes.
- The red-first evidence pattern follows FR-003's pinned mechanism (hoisted-flag-gated
  `vi.mock("node:fs", importOriginal)`); if WP01's probe activated the child-process fallback for
  the script, this file's in-process mechanism is unaffected (`.ts` importer — the three
  precedents prove interception works here).

## Activity Log

- 2026-12-10T18:50:09Z – omp – shell_pid=126497 – Assigned agent via action command
- 2026-12-10T19:59:44Z – omp – shell_pid=126497 – WP03 implementation complete: FR-004 walk() + FR-005 NI-001 read tolerances landed in tests/unit/invariants.test.ts with red-first evidence captured per tolerance (T009–T013 work done). Per the mission rules file, NO status moves, NO mark-status, NO commits were performed — hand-back to the orchestrator.

  Files changed (owned): `tests/unit/invariants.test.ts` only (+131/−4, the single review surface per IC-03). Out-of-map edits: none. C-004 guard (`tests/scripts/check-rubric-citations.test.ts`) byte-untouched; no `src/`, `package.json`, or runner-config changes (NFR-003). Start ref: lane-c branch `kitty/mission-stable-test-gate-01M9DSWT-lane-c` based on `6ac978a`; the work sits uncommitted in the lane worktree for the orchestrator to commit.

  Seam decision (T009, P2): the in-file seam works — no restructure, no STOP. A `vi.hoisted` flag state (`race`) + `vi.mock("node:fs", importOriginal)` wrapper (the exact `capped-record.test.ts:12` / `memory.test.ts:14` / `skills.test.ts:16` convention; `importOriginal<typeof import("node:fs")>()` kept in the pinned form) hoists above the file's module-load execution; each wrapper passes its args through verbatim and is one-shot (clears its flag after firing). FR-004's trigger is armed from its own `it()` block (walk() called directly, `:498`/`:515` precedent). FR-005's trigger is armed from the module body immediately before the NI-001 enumeration: the body stages `vanishedFixture` under the repo root, `git ls-files` (`:104`) sees it, and the wrapped `readFileSync` deletes it the moment the scan reads it (`:320` region) — a genuine ENOENT in exactly the listing→read window. The git enumeration (`:104`) and lstat guard (`:120`) are untouched.

  Fixture (T012 constraints): chosen name `vanished-fixture-<randomUUID-8-hex>.txt` (the red run's was `vanished-fixture-43eb3f82.txt`), staged with a plain `writeFileSync` at the repo root — NOT `mkdtemp(join(process.cwd(), …))`; SC-002's broadened grep still returns exactly the 11 inventoried sites (verified in this lane after the change). The basename matches none of the 11 cited candidate basenames in the rubric corpus (cli.md, contradiction-lint.ts, crosslayer-contradiction-gate.md, fixture-suite.test.ts, index.ts, judge.ts, manifest.ts, manifest.yaml, skills-suite.test.ts, trigger.ts, types.ts); the content is inert to every repo-wide guard (no secret-pattern shape, no fetch token). The wrapper deletes the fixture on read, so nothing persists — verified no residue after both the red and the green runs.

  Gates (lane worktree; Node v22.22.2, pnpm 10.27.0, vitest 5.1.2; scratch evidence under /tmp/oc-m37-impl/, prefix m37-wp03-):
  - `pnpm typecheck` — exit 0 (m37-wp03-gate-typecheck.txt).
  - `pnpm typecheck:tests` — exit 0 final (m37-wp03-gate-typecheck-tests.txt). First intermediate run caught one annotation issue in the mock wrapper (`string` → `BufferEncoding` for the `readFileSync` options parameter), fixed before any red capture; every state after that typechecked clean.
  - Red-first FR-004 (walk test + mock present, no tolerance): `pnpm vitest run tests/unit/invariants.test.ts` — exit 1, `Tests 1 failed | 21 passed (22)`; `Error: ENOENT: no such file or directory, scandir '/tmp/muster-walk-race-Pu24tq/vanishing'`, stack through the wrapped `readdirSync` into walk()'s recursion — the real defect, not a test bug (m37-wp03-r1-red-fr004.txt).
  - Green FR-004 (after the walk() tolerance): same command — exit 0, `Tests 22 passed (22)` (m37-wp03-r2-green-fr004.txt).
  - Red-first FR-005 (arm staged, read tolerance absent): same command — exit 1, `Test Files 1 failed (1)`, `Tests no tests`; `Error: ENOENT: no such file or directory, open '<lane-worktree>/vanished-fixture-43eb3f82.txt'`, stack: wrapped `readFileSync` ← module-load scan read loop — the module-load scan dies mid-suite exactly as OD-003 describes (m37-wp03-r3-red-fr005.txt).
  - Green FR-005 (after the read tolerance): same command — exit 0, `Tests 23 passed (23)` (m37-wp03-r4-green-fr005.txt); three further consecutive runs all 23/23.
  - Pinned interim green check: `pnpm vitest run tests/scripts/check-rubric-citations.test.ts tests/unit/invariants.test.ts` — exit 0, `Test Files 2 passed (2)`, `Tests 43 passed (43)` — C-004 guard byte-untouched and green alongside every in-file guard (m37-wp03-gate-c004-plus-invariants.txt). The whole `tests/scripts/` directory was never run as a check (orchestration rules).

  Interpretations recorded:

  1. FR-005's race is armed unconditionally on every module load of this file (T009's "hoisted-flag wrapper armed before import" option): the hoisted flag is set by the module body before the scan, so every `pnpm test` run stages the fixture, meets the ENOENT, and the tolerance skips it — the tolerance is exercised by the suite itself (including the NFR-002 ten-run gate), not only by evidence runs. The fixture is transient by construction (wrapper deletes on read; one-shot flag), so the tree stays clean; the C-004 checker's output is citation-driven and insensitive to the transient file (proven by the combined 43/43 run).
  2. The FR-005 red evidence is a module-load crash (T012: "confirm the module-load scan crashes today (red) for the right reason") — the honest shape for a scan that runs at import; the FR-004 red was captured in a separate intermediate state (walk test + mock, no FR-005 arm, no tolerances) so the module-load crash cannot mask it.
  3. The red-first sequence was incremental, one tolerance at a time: state 1 = mock + FR-004 test → red R1; state 2 = + walk() tolerance → green R2; state 3 = + FR-005 arm → red R3; state 4 = + read tolerance + FR-005 test → green R4. The final diff is the union of the four states.
  4. The walk-race fixture tree lives under `tmpdir()` via `mkdtempSync(join(tmpdir(), "muster-walk-race-"))` — the file's own `:447` pattern; it matches no SC-002 grep site.
  5. No terminology renames or new domain terms were introduced (the diff applies the spec's canonical wording), so the charter terminology-canon context was not run.
  6. Full `pnpm test` was deliberately not run here: the assignment's gates are typecheck / typecheck:tests / scoped vitest runs / the C-004 guard, and the full-suite NFR-002 gate is the operator's post-merge step.
- 2026-12-10T20:05:19Z – omp – shell_pid=126497 – WP03 tolerances landed with red-first evidence; P2 seam proven in-file (no restructure)
- 2026-12-10T20:05:21Z – omp – shell_pid=126497 – Started review via action command
- 2026-12-10T20:32:09Z – user – shell_pid=126497 – WP03 review passed (independent seat). FR-004 walk() + FR-005 NI-001 read ENOENT tolerance verified at lane-c d31e871, single owned file tests/unit/invariants.test.ts (+131/-4). Re-run gates: invariants 23/23, C-004 guard 20/20 byte-untouched, combined 43/43, typecheck + typecheck:tests exit 0. Scratch-copy weakening: dropping the FR-004 catch turns the walk-race test red with the ENOENT scandir signature; dropping the FR-005 catch crashes the module-load scan (Tests no tests) - both plants catch their regression. Non-blocking coverage gap: widening either catch to swallow all error classes is not caught by the suite (no re-throw guard test exists); code itself is ENOENT-only and documented. SC-002 grep still exactly 11 sites; fixture transient with no residue after normal or crashed runs; git enumeration and lstat guard untouched; C-004 checker provably insensitive. All six recorded interpretations judged sound.
