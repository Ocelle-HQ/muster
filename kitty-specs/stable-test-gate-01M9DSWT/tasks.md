# Tasks: Stable test gate

**Mission:** `stable-test-gate-01M9DSWT` · **Issue:** Ocelle-HQ/muster#205 (M37, release programme #204, wave 1 — release-blocking)
**Planning branch:** `feat/stable-test-gate` · **Landing:** mission PR `feat/stable-test-gate` → `dev` (BD-004), must land before PR #203 is marked ready
**Spec:** `kitty-specs/stable-test-gate-01M9DSWT/spec.md` (revised post-spec squad `e76e961`; plan-squad errata `5391b67`) · **Plan:** `.../plan.md` (IC-01..IC-06, errata'd) · **Research:** `.../research.md` (probe schedule P1–P3) · **Squad records:** `reviews/spec.squad.md`, `reviews/plan.squad.md`

11 work packages, 43 subtasks. WP01 and WP03 carry the P1/P2 probes; WP01 leads the only ordered
chain (WP01→WP02); the eight site WPs (WP04–WP11) are file-disjoint and parallel with everything
else. The NFR-002 ten-run determinism gate and the PR are operator/orchestrator steps, not WPs.
Every WP is per-file with a single owner; no owned file is shared between WPs.

Binding decisions honored: BD-001 — both fixes ship as one pair in this single mission/PR
(WP01–WP03 + WP04–WP11); BD-003 — unchanged surfaces anchored via C-001/C-002/C-003 and the
merge key checks; OD-001 superseded by BD-005-as-amended/OD-003 (spec.md:15).

## Dependency graph

```
WP01 (P1 probe + FR-003 red evidence) ──► WP02 (script-walker ENOENT tolerance)
WP03 (P2 probe + FR-004/FR-005 tolerance)              [independent]
WP04 … WP11 (site migrations + NFR-004 redesigns)      [file-disjoint, parallel]
all WPs ──► [operator: NFR-002 ten-run gate] ──► [PR feat/stable-test-gate → dev, before #203 ready]
```

## Subtask Index

| ID | Description | WP | Model |
|----|-------------|----|-------|
| T001 | P1 probe: confirm the hoisted-flag-gated `vi.mock("node:fs", importOriginal)` wrapper deletes a fixture subdirectory after the parent listing against the exported `walk()`/`checkRubricCorpus`, module graph undisturbed; capture run evidence | WP01 | opus |
| T002 | Probe gate: if interception does not reach the `.mjs` module graph, STOP and hand back (R2-10 fallback + FR-003/SC-001 spec erratum is an operator call) | WP01 | opus |
| T003 | Write the red-first test `tests/scripts/walk-enoent.test.ts` (deletion trigger + no-deletion baseline on the same fabricated tree); confirm it fails with ENOENT mid-walk against the current walker | WP01 | opus |
| T004 | Confirm the C-004 byte-identity test passes unchanged alongside the red test; `pnpm typecheck:tests` | WP01 | opus |
| T005 | ENOENT-only catch around `readdirSync` at `walk()` `:75` (vanished subtree treated as empty; re-throw all other classes); doc comment records the swallowed class | WP02 | sonnet |
| T006 | WP01's red test turns green; the no-deletion baseline is unchanged | WP02 | sonnet |
| T007 | C-004 byte-identity test passes with the change (output byte-stable on a static tree) | WP02 | sonnet |
| T008 | `pnpm typecheck` + targeted `tests/scripts/` runs green | WP02 | sonnet |
| T009 | P2 probe: pin the testable seam for NI-001's module-load scan (`invariants.test.ts:317-330`, unguarded `readFileSync` `:320`); in-file helper under the hoisted-flag mock per the `:148` convention; if restructuring beyond in-file scope is required, STOP with a restructure proposal | WP03 | opus |
| T010 | Red-first evidence for the `walk()` tolerance (FR-004): mid-walk deletion via an `it()` block (`:498`/`:515` precedent) | WP03 | opus |
| T011 | Implement the `walk()` ENOENT tolerance (defense-in-depth) | WP03 | opus |
| T012 | Red-first evidence for the NI-001 read tolerance (FR-005): a staged file vanishing between git listing and read (basename + staging-mechanism constraints per WP03 T012) | WP03 | opus |
| T013 | Implement the ENOENT-tolerant per-file read; enumeration `:104` and lstat guard `:120` untouched; guard scan semantics unchanged | WP03 | opus |
| T014 | P3 probe (site 1): migrate staging first, capture the real report output (external-id form, digest behaviour) for hand-back — verified, not assumed | WP04 | opus |
| T015 | Migrate `.binding-input-` staging off cwd onto `tmpdir()` + absolute `vi.stubEnv("MUSTER_SOUL_ROOT", …)` | WP04 | opus |
| T016 | Redesign the `:92` artifact-id assertion to the documented external form | WP04 | opus |
| T017 | Redesign `:103-116` byte-edit stability → external behaviour (id changes with content) | WP04 | opus |
| T018 | File green + `pnpm typecheck:tests`; stub lifecycle cleanup per file convention | WP04 | opus |
| T019 | P3 probe (site 2): capture real output for the marker-iteration cases | WP05 | opus |
| T020 | Migrate `.binding-private-member-` staging + absolute stub | WP05 | opus |
| T021 | Redesign `:168-185` marker iterations → redaction properties hold while id/fingerprint change with content | WP05 | opus |
| T022 | File green + `pnpm typecheck:tests` + stub cleanup | WP05 | opus |
| T023 | Migrate `.policy-cli-` staging + absolute stub (`check --adapter heartbeat`) | WP06 | sonnet |
| T024 | File green; confirm no assertion changes needed (migration-only site) | WP06 | sonnet |
| T025 | `pnpm typecheck:tests` + stub cleanup verification | WP06 | sonnet |
| T026 | Migrate `.finding-policy-consumer-` staging + absolute stub | WP07 | sonnet |
| T027 | File green; confirm no assertion changes needed | WP07 | sonnet |
| T028 | `pnpm typecheck:tests` + stub cleanup verification | WP07 | sonnet |
| T029 | Migrate site 6 (`privacy-mixed-host-` `:103`) onto `tmpdir()` + absolute stub (`check` is root-confined) | WP08 | sonnet |
| T030 | Add the site-5 keep-verdict comment (namespace contrast; plan-squad R2-06 scope declaration) | WP08 | sonnet |
| T031 | File green + `pnpm typecheck:tests`; the `it.each(["local","external"])` contrast still proves both namespaces + stub cleanup | WP08 | sonnet |
| T032 | Add the OD-002 keep-verdict comment at the `:22` staging site (project-relative constraint; no cwd seam) | WP09 | sonnet |
| T033 | Comment-only diff verified: the file's tests pass unchanged (no behaviour change) | WP09 | sonnet |
| T034 | `pnpm typecheck:tests` | WP09 | sonnet |
| T035 | P3 probe (site 8): capture real output for the equal-name/equal-byte identity-collapse case | WP10 | opus |
| T036 | Migrate `.muster-report-identity-` staging + absolute stub | WP10 | opus |
| T037 | Redesign `:427`/`:431` with distinct bytes per input (OD-004); the collision proof survives as "distinct bytes → distinct reports" | WP10 | opus |
| T038 | File green + `pnpm typecheck:tests`; test intent preserved (no collision between distinct inputs) + stub cleanup | WP10 | opus |
| T039 | P3 probe (sites 9/10/11): capture the real `:65` artifact-id output post-migration | WP11 | opus |
| T040 | Migrate the site-9 staging root (`:51`) onto `tmpdir()`; the absolute stub at `:52` follows the root | WP11 | opus |
| T041 | Redesign the `:65` artifact-id assertion to the external form (NFR-004; plan-squad R2-01) | WP11 | opus |
| T042 | Migrate the `:80`/`:101` report output dirs onto `tmpdir()` (output-only dirs are not root-confined; no stub change — inputs stay repo fixtures) | WP11 | opus |
| T043 | File green + `pnpm typecheck:tests`; the confinement proofs (`:42-48` relative-stub failure) still pass; stub cleanup verified | WP11 | opus |

## WP01 — Script-walk ENOENT red evidence (P1 probe)

**Prompt:** `tasks/WP01-script-walk-enoent-evidence.md` · **Model:** opus
**Dependencies**: none

**Goal:** P1 probe + the FR-003 red-first evidence test: prove the hoisted-flag-gated
`vi.mock("node:fs", importOriginal)` mechanism reaches the `.mjs` script's module graph and
delete a fixture subdirectory after the parent listing, then pin the red test that fails against
the current walker for the right reason.

**Independent test:** `tests/scripts/walk-enoent.test.ts` fails with ENOENT mid-walk before the
script fix lands, with the no-deletion run on the same fabricated tree as the baseline; the C-004
byte-identity test passes alongside it.

- [x] T001 P1 probe (evidence: command, exit codes, failure reason, vitest version)
- [x] T002 Probe gate — STOP rule on interception failure (operator hand-back)
- [x] T003 Red-first test written and confirmed red
- [x] T004 C-004 passes unchanged; `pnpm typecheck:tests` green

**Dependencies/risks:** the red test must exist before the script fix (WP02) lands. No in-repo
precedent proves `vi.mock("node:fs")` interception reaches a `.mjs` importer (all three
precedents are `.ts`) — that is exactly what P1 probes; the fallback is pinned in the prompt.

---

## WP02 — Script-walker ENOENT tolerance

**Prompt:** `tasks/WP02-script-walker-enoent-tolerance.md` · **Model:** sonnet
**Dependencies**: WP01

**Goal:** IC-01 — close the script-side race: an ENOENT-only catch around `readdirSync` at
`walk()` `:75` in `scripts/check-rubric-citations.mjs` treats a vanished subtree as empty and
re-throws every other error class; the doc comment records the swallowed class.

**Independent test:** WP01's red test turns green; the C-004 byte-identity test passes with the
change (static-tree output byte-identical).

- [x] T005 ENOENT-only catch + doc comment
- [x] T006 Red test green; baseline unchanged
- [x] T007 C-004 byte-identity passes
- [x] T008 `pnpm typecheck` + targeted runs green

**Dependencies/risks:** lands only after WP01's red test exists (red-first). ENOENT is the
minimal correct class: ENOTDIR is the only other class reachable in the same window and is
re-thrown; EACCES/ELOOP are unreachable because symlinks are skipped at `:79`.

---

## WP03 — Invariants walk + NI-001 read tolerance

**Prompt:** `tasks/WP03-invariants-walk-and-read-tolerance.md` · **Model:** opus
**Dependencies**: none

**Goal:** IC-03 — P2 probe first (pin the testable seam for NI-001's module-load scan), then the
same vanished-directory tolerance for the invariants `walk()` (FR-004, defense-in-depth) and
ENOENT tolerance for NI-001's git-enumerated per-file read (FR-005 — the surface that actually
races, OD-003).

**Independent test:** red-first evidence for both tolerances in `tests/unit/invariants.test.ts`;
the guards' scan semantics unchanged (enumeration `:104`, lstat guard `:120` untouched).

- [x] T009 P2 probe — seam decision (or STOP with restructure proposal)
- [x] T010 FR-004 red-first evidence
- [x] T011 FR-004 walk() tolerance implemented
- [x] T012 FR-005 red-first evidence (basename + staging-mechanism constraints per the prompt)
- [x] T013 FR-005 read tolerance implemented; guards unchanged

**Dependencies/risks:** file-disjoint from every other WP. The scan runs at module load — the
probe pins how the in-file helper expresses red-first evidence (the `:148` convention comment
anticipates module-scope helpers; the file has zero export statements today). The subset-skip
nuance is recorded in the spec as unreachable for this mission's race.

---

## WP04 — binding-cli site migration (site 1 + redesigns)

**Prompt:** `tasks/WP04-binding-cli-site-migration.md` · **Model:** opus
**Dependencies**: none

**Goal:** IC-04+IC-05 for `tests/report/binding-cli.test.ts` — P3 probe (real output first),
migrate `.binding-input-` staging (`:87`) onto `tmpdir()` + absolute `MUSTER_SOUL_ROOT` stub,
redesign the `:92` artifact-id assertion and the `:103-116` byte-edit-stability assertions to the
documented external behaviour (NFR-004).

**Independent test:** the file passes with staging outside the repo root; id-changes-with-content
is asserted from real output, not assumed.

- [x] T014 P3 probe (site 1 real output)
- [x] T015 Staging migration + absolute stub
- [x] T016 `:92` id assertion redesign
- [x] T017 `:103-116` stability redesign
- [x] T018 Green + typecheck + stub cleanup

**Dependencies/risks:** IC-05 merges into this per-file WP (same owner, no shared-file protocol).
The external id is digest-keyed: edited bytes → new digest → new id → new filename.

---

## WP05 — binding-privacy site migration (site 2 + redesigns)

**Prompt:** `tasks/WP05-binding-privacy-site-migration.md` · **Model:** opus
**Dependencies**: none

**Goal:** IC-04+IC-05 for `tests/report/binding-privacy.test.ts` — P3 probe, migrate
`.binding-private-member-` staging (`:162`) + absolute stub, redesign the `:168-185` marker
iterations so redaction properties are asserted to hold while id/fingerprint change with content.

**Independent test:** the file passes post-migration; the privacy property is still proved.

- [x] T019 P3 probe (site 2 real output)
- [x] T020 Staging migration + absolute stub
- [x] T021 `:168-185` marker-iteration redesign
- [x] T022 Green + typecheck + stub cleanup

**Dependencies/risks:** per-iteration marker substitution changes the digest — the
inputId-stability (`:178`) and fingerprint-stability (`:185`) assertions fail as written
post-migration; assert the documented external behaviour instead.

---

## WP06 — finding-policy-cli site migration (site 3)

**Prompt:** `tasks/WP06-finding-policy-cli-site-migration.md` · **Model:** sonnet
**Dependencies**: none

**Goal:** IC-04 for `tests/report/finding-policy-cli.test.ts` — migrate `.policy-cli-` staging
(`:17`) onto `tmpdir()` + absolute stub (`check --adapter heartbeat` is root-confined).
Migration-only: no assertion redesign.

**Independent test:** the file passes with staging outside the repo root; no verdict comment
needed (migration site).

- [x] T023 Staging migration + absolute stub
- [x] T024 File green; no assertion changes needed
- [x] T025 Typecheck + stub cleanup

**Dependencies/risks:** none beyond the standard stub rules (absolute path; cleanup per file
convention).

**Erratum (implement-phase re-ruling; full derivation in tasks/WP06 Activity Log):** the
migration-only verdict above was disproven during implementation (T024 came back NEGATIVE with
evidence). The path-glob waiver in the overlap test can never match a migrated (tmpdir-staged)
checklist — `matchWaiver` requires `target.path` for path-glob waivers and `locate()` attributes
no location to out-of-root inputs — and the parser's duplicate-selector guard rejects identical-
fingerprint pairs before `matchWaiver` runs, so CLI-level overlap rejection is unreachable
out-of-root under every waiver-pair shape. Re-ruled (option 1): drop the overlap clause from the
CLI test, rename the test to what it proves, keep the reachable expectations (narrowed prune,
output collisions); the overlap/ambiguity guarantee is preserved at the unit boundary
(tests/report/finding-policy.test.ts:139-140, pre-existing lower boundary); the permissive-
pruning test re-stubs MUSTER_SOUL_ROOT to the repo root (spec site-table row 10 precedent).
Implementation landed per this erratum; the review audited ruling compliance (overlap drop
necessary — restoration reproduces the original red exactly; re-stub load-bearing).

---

## WP07 — finding-policy-consumer site migration (site 4)

**Prompt:** `tasks/WP07-finding-policy-consumer-site-migration.md` · **Model:** sonnet
**Dependencies**: none

**Goal:** IC-04 for `tests/report/finding-policy-consumer.test.ts` — migrate
`.finding-policy-consumer-` staging (`:25`) onto `tmpdir()` + absolute stub. Migration-only.

**Independent test:** the file passes with staging outside the repo root.

- [x] T026 Staging migration + absolute stub
- [x] T027 File green; no assertion changes needed
- [x] T028 Typecheck + stub cleanup

**Dependencies/risks:** none beyond the standard stub rules.

---

## WP08 — privacy site migration (sites 5 + 6)

**Prompt:** `tasks/WP08-privacy-site-5-6-migration.md` · **Model:** sonnet
**Dependencies**: none

**Goal:** IC-04 for `tests/report/privacy.test.ts` — migrate site 6 (`privacy-mixed-host-`
`:103`) onto `tmpdir()` + absolute stub, and add the site-5 keep-verdict comment (local mode
stays under cwd: the `it.each(["local","external"])` parameterization proves privacy in both
identity namespaces; `behave` is not root-confined). Same owner for both sites — no shared-file
protocol needed.

**Independent test:** the file passes; the local/external contrast still proves both namespaces;
the verdict comment documents the keep reason (plan-squad R2-06 scope declaration).

- [x] T029 Site-6 migration + absolute stub
- [x] T030 Site-5 keep-verdict comment (namespace contrast; R2-06)
- [x] T031 Green + typecheck:tests; both-namespace contrast intact + stub cleanup

---

## WP09 — rule-pack-cli verdict comment (site 7)

**Prompt:** `tasks/WP09-rule-pack-cli-verdict-comment.md` · **Model:** sonnet
**Dependencies**: none

**Goal:** IC-04 for `tests/report/rule-pack-cli.test.ts` — comment-only: record the OD-002
keep-verdict at the `:22` staging site (`prepareRulePackCheck` requires project-relative input to
the repo root; `MUSTER_SOUL_ROOT` does not move it; `RunCliOptions` has no cwd seam).

**Independent test:** the diff is comment-only; the file's tests pass unchanged.

- [x] T032 OD-002 keep-verdict comment
- [x] T033 Comment-only diff verified (tests unchanged)
- [x] T034 `pnpm typecheck:tests`

**Dependencies/risks:** the comment prevents a future engineer from "fixing" site 7 and reopening
OD-002 (plan-squad R2-06). No behaviour change of any kind.

---

## WP10 — static-projections site migration (site 8 + redesign)

**Prompt:** `tasks/WP10-static-projections-site-migration.md` · **Model:** opus
**Dependencies**: none

**Goal:** IC-04+IC-05 for `tests/report/static-projections.test.ts` — P3 probe, migrate
`.muster-report-identity-` staging (`:413`) + absolute stub, redesign `:427`/`:431` with distinct
bytes per input (OD-004): external identity keys on basename+bytes, so equal-name/equal-byte
inputs collapse to one report.

**Independent test:** the file passes post-migration with the test's intent preserved — no
collision between distinct inputs ("distinct bytes → distinct reports").

- [x] T035 P3 probe (site 8 collapse case)
- [x] T036 Staging migration + absolute stub
- [x] T037 `:427`/`:431` distinct-bytes redesign
- [x] T038 Green + typecheck; intent preserved + stub cleanup

**Dependencies/risks:** the redesign must preserve the collision proof's intent, not just go
green (IC-05 risks).

---

## WP11 — soul-input-root site migration (sites 9/10/11 + `:65` redesign)

**Prompt:** `tasks/WP11-soul-input-root-site-migration.md` · **Model:** opus
**Dependencies**: none

**Goal:** IC-04+IC-05 for `tests/unit/soul-input-root.test.ts` — P3 probe, migrate the site-9
staging root (`:51`) with the absolute stub (`:52`) following the root, redesign the `:65`
artifact-id assertion to the external form (NFR-004; plan-squad R2-01 — the assertion was
unowned before the plan-squad erratum), and migrate the `:80`/`:101` report output dirs
(output-only dirs are not root-confined; no stub change — inputs stay committed repo fixtures).

**Independent test:** the file passes; the confinement proofs (`:42-48` relative-stub failure,
`MUSTER_SOUL_ROOT` escape hatch) still pass — NFR-001 unchanged.

- [x] T039 P3 probe (sites 9/10/11 real output)
- [x] T040 Site-9 staging root migration; stub follows root
- [x] T041 `:65` artifact-id redesign (external form)
- [x] T042 `:80`/`:101` output-dir migration
- [x] T043 Green + typecheck; confinement proofs pass; stub cleanup verified

**Dependencies/risks:** this WP carries SC-004's `:65` clause (plan-squad R2-01/R2-05 coverage
note); `src/cli/soul-input.ts` itself is never modified (NFR-001).

---

## Shared-file protocol

No owned file is shared between WPs — every WP owns its file(s) exclusively (IC-04+IC-05 merge
per file). The protocol table also records the unowned invariants:

| File | Owner | Editors | Allowed edit |
|---|---|---|---|
| `tests/scripts/walk-enoent.test.ts` | WP01 | none | — |
| `scripts/check-rubric-citations.mjs` | WP02 | none | — |
| `tests/unit/invariants.test.ts` | WP03 | none | — |
| `tests/report/binding-cli.test.ts` | WP04 | none | — |
| `tests/report/binding-privacy.test.ts` | WP05 | none | — |
| `tests/report/finding-policy-cli.test.ts` | WP06 | none | — |
| `tests/report/finding-policy-consumer.test.ts` | WP07 | none | — |
| `tests/report/privacy.test.ts` | WP08 | none | — |
| `tests/report/rule-pack-cli.test.ts` | WP09 | none | — |
| `tests/report/static-projections.test.ts` | WP10 | none | — |
| `tests/unit/soul-input-root.test.ts` | WP11 | none | — |
| `tests/scripts/check-rubric-citations.test.ts` | unowned (C-004 guard) | none | must pass unchanged; never edit |
| `src/**` | unowned (NFR-003) | none | never edit |
| `kitty-specs/stable-test-gate-01M9DSWT/research.md` (probe evidence) | orchestrator | WPs hand back evidence only | orchestrator records probe results at hand-back |
| `lanes.json`, `status.json`, `acceptance-matrix.json`, `issue-matrix.md`, `status.events.jsonl` | spec-kitty CLI | none | regenerate, never hand-merge |

## Hand-back points

1. **WP01 T002 — P1 probe failure**: if in-process `vi.mock` interception does not reach the
   `.mjs` module graph, the implementer stops. The child-process `--import` fallback becomes the
   pinned FR-003 evidence mechanism and the FR-003/SC-001 "in-process" wording needs a spec
   erratum — an operator decision (plan-squad R2-10 deferred decision point). Activating the
   fallback requires the orchestrator to amend WP01's `owned_files` (preload-patch + replacement
   evidence-test paths) before implementation resumes.
2. **WP03 T009 — P2 seam**: if the NI-001 module-load scan cannot be made testable with an
   in-file helper, the implementer stops with a restructure proposal and the constraint that
   motivates it (research.md P2 fallback).
3. **P3 probe outputs (T014/T019/T035/T039)**: real report-output snippets are handed back before
   the NFR-004 assertion redesigns are finalised — verified against real output, not assumed.
4. **Every WP completion**: red/green run evidence + typecheck output go to the orchestrator; the
   orchestrator reviews (independent seat), commits (orchestrator-only commits), and merges into
   the mission branch. Implementers never commit, push, or open PRs. Per the operator's design
   review of the `ebfb845` snapshot (PR #218): WP02's hand-back names its start ref — the mission
   commit containing WP01's red test — and how containment was verified; WP01/WP02 hand back the
   separate green and red commands with their outcomes (green: the C-004 guard and invariants run
   explicitly; red: `tests/scripts/walk-enoent.test.ts` alone); WP05/WP10 hand back the assertions
   that preserve the original guarantees (fingerprint stability at fixed input identity;
   project-path collision at identical bytes).
5. **After all WPs merge**: the NFR-002 ten-run gate runs (operator step), the record goes into
   the mission PR, and the orchestrator opens the PR `feat/stable-test-gate` → `dev` for operator
   review/merge (wave 1: before PR #203 is marked ready).

## Implement-phase orchestration rules

- **Merge order**: dispatch every lane except lane-b immediately (lanes.json `parallel_group 0` —
  WP01, WP03–WP11); WP02 (lane-b) only after WP01 merges into the mission branch
  (`parallel_group 1`, `depends_on_lanes ["lane-a"]`); the operator ten-run gate, then the PR, last.
- **Expected-red window**: between the WP01 and WP02 merges the mission branch is expected to fail
  `pnpm test` (FR-003 red-first evidence); full-suite runs are meaningful only after WP02 lands.
  Interim checks run as separate explicit commands (PR #218 finding 2): green —
  `pnpm vitest run tests/scripts/check-rubric-citations.test.ts tests/unit/invariants.test.ts`
  (C-004 guard + invariants must pass); red — `pnpm vitest run tests/scripts/walk-enoent.test.ts`
  must fail with ENOENT mid-walk (signature: `ENOENT ... scandir <staged-subdir>` from the
  `readdirSync` in `walk()`) until WP02's catch lands. Never run the whole `tests/scripts/`
  directory as an interim green check — it selects the deliberately red test.
- **Mission merge**: after the last lane merges into the mission branch
  (`kitty/mission-stable-test-gate-01M9DSWT`, lanes.json:5), spec-kitty's mission merge lands it
  into `feat/stable-test-gate` (`target_branch`, lanes.json:6 — BD-004's mechanism); the ten-run
  gate and the PR then run on `feat/stable-test-gate`. WP frontmatter `merge_target_branch` is
  the mission branch; `feat/stable-test-gate` is landed only by the mission merge, never by a WP
  merge (PR #218 finding 1).
- **Lane materialisation**: `lanes.json` (written by finalize-tasks) maps each WP to one lane;
  worktrees under `.worktrees/<mission>-lane-x`; the coordination worktree holds `status.json`.
  Claim → implement in the lane → hand back → orchestrator key-checks → merge.
- **Key check at merge**: owned-files disjointness per lane; the C-004 byte-identity test passes
  unchanged; `git diff` shows no `src/` changes and no `package.json`/`pnpm-lock.yaml` changes (no
  new dependencies); `tests/scripts/check-rubric-citations.test.ts` byte-untouched; NFR-003 scope
  (test staging + vanished-file handling only); SC-002 end state — the broadened grep
  `rg -n "mkdtemp\(join\((mode|process)" tests/` returns exactly 3 lines at end state
  (Rulings 7 below): site 5 (mode-conditional `behave` staging, KEPT), site 7 (per OD-002, KEPT),
  and the tests/scripts/walk-enoent.test.ts:5 doc comment (red-evidence documentation, not a
  staging site) — each per its documented verdict; ANY other match is a failure. Verified on the
  integrated mission-branch tree (9455fa6).
- **Regenerate-not-merge**: `lanes.json`, `status.json`, `acceptance-matrix.json`,
  `issue-matrix.md` are CLI-derived — regenerate via spec-kitty, never hand-merge conflicts.
- **History fold**: lane and mission-branch history folds into the mission PR's squash merge (repo
  convention: PRs squash-merge; the PR title is the `feat:` commit that cuts the minor release).
  Per BD-004 the mission PR targets `dev`; `dev` → `main` continues via PR #203.
- **Review**: every WP review is an independent seat (ground rules); a rejected WP goes back to
  the same implementer with the feedback.
- **Rulings**: spec-kitty quirks are worked around within its CLI, never by filing a spec-kitty
  issue; departures are recorded in this section (recorded below).

### Rulings recorded during implementation

1. **CLI surface mismatch (spec-kitty 3.2.5)**: the claim/review scripts passed `--profile` to
   `agent action implement` / `agent action review`, which 3.2.5 does not accept; the scratch
   copies drop the flag. No WP frontmatter carries `agent_profile`; model routing lives in the
   `model:` field.
2. **Status-surface split-brain**: 3.2.5 materialised `status.json` + the event log in the main
   checkout while the coord worktree was left without the mission directory; transactional reads
   reported every WP `genesis`. Fix: removed the stale empty coord worktree (branch kept at base);
   status events append in the main checkout for this mission.
3. **No `--refresh-planning-commit`**: 3.2.5's `agent mission finalize-tasks` accepts only
   `--json`, `--validate-only`, `--target-branch`. If analyze ever requires re-finalization
   after errata, escalate to the operator with this ruling recorded.
4. **issue-matrix approval guard (departure)**: 3.2.5 hard-requires filled verdicts in
   `issue-matrix.md` before a WP can be approved, with no verdict-writing command and no bypass;
   the file is CLI-owned. The orchestrator hand-filled the four rows (with follow-up handles) and
   recorded verdicts via move-task from the main checkout.
5. **Merge-order deviation (WP02)**: WP02 was claimed before lane-a's mission-branch merge;
   compensated — 3.2.5's claim action merged lane-a into lane-b at claim time (dependency merge
   verified). Remaining lanes merged post-approval (no CLI lane-merge command in 3.2.5).
6. **for_review staleness-guard race**: concurrent merges advanced the mission tip during reviews;
   remedy: rebase the lane onto the tip (with byte-identity proof) or, when the reviewed surface
   is provably unchanged, `--force` the verdict move — never rewrite the reviewed SHA. Three real
   instances recorded (WP06/WP08/WP09 reviews); the to-review.sh pre-move rebase closes most.
7. **SC-002 end-state grep expectation corrected**: exactly 3 lines at end state (kept site 5,
   kept site 7, walk-enoent doc comment) — recorded in the Key check bullet above; the keep-
   verdict comments must not reproduce the literal grep pattern.

Full ruling text with evidence: the WP Activity Logs (`tasks/WP*.md`) and `reviews/*.squad.md`.

## Model routing

Per the Ocelle ground rules, recorded per WP in the WP frontmatter `model:` field and honoured
where the harness allows (the session-pool deviation is recorded in `reviews/plan.squad.md`
ruling 5). Never Fable, any seat.

| WP | Seat | Rationale |
|---|---|---|
| WP01 | opus | P1 probe — mechanism risk (no in-repo `.mjs`-interception precedent); probe-gate discipline |
| WP02 | sonnet | well-specified minimal diff (ENOENT-only catch) |
| WP03 | opus | P2 probe — module-load seam, the riskiest mechanism in the mission |
| WP04 | opus | NFR-004 redesign reasoning (digest-keyed external id) |
| WP05 | opus | NFR-004 redesign reasoning (marker iterations vs identity) |
| WP06 | sonnet | mechanical migration |
| WP07 | sonnet | mechanical migration |
| WP08 | sonnet | mechanical migration + inert verdict comment |
| WP09 | sonnet | comment-only |
| WP10 | opus | redesign + preserving the collision-proof intent (OD-004) |
| WP11 | opus | `:65` redesign + three-site stub/output migration (plan-squad R2-01) |

All WP reviews: opus seat (ground rules).

## Operator steps (not WPs)

1. **NFR-002 ten-run determinism gate (SC-003)** — after all WPs merge into the mission branch
   and the mission merge lands `feat/stable-test-gate`: ten
   consecutive `pnpm test` runs, sequential, under the heavy wrapper (flock + systemd-run), on the
   operator's machine, all at a single SHA; if the branch advances during the gate, the count
   restarts at run 1 (spec erratum R2-08 — a restart re-establishes the single-tree condition; it
   is not a retry). Wall duration: run 1 produces the official post-change number for the PR
   record (the probe-time measurement in research.md is the pre-change baseline). Per-run record
   schema per NFR-002; record goes in the mission PR. No retries (BD-002).
2. **P1 fallback decision** — only if WP01's probe fails: operator call on the child-process
   `--import` evidence mechanism + the FR-003/SC-001 spec erratum (plan-squad R2-10).
3. **PR review and merge** — operator reviews and merges `feat/stable-test-gate` → `dev`; wave 1
   requires this before PR #203 is marked ready.
4. **Board** — the orchestrator moves issue #205 to Done when the PR merges (already In Progress +
   assigned to the operator).
5. **Documented follow-ups** (only possible after the squash merge — never WPs, because the accept
   gate needs every WP done):
   - **ENOENT-only scope of the walker/invariants tolerances is not test-pinned** (WP02/WP03
     reviewer findings): widening either catch to swallow-all keeps the suites green — a re-throw
     guard test would pin the ENOENT-only scope. Also: exclusion behaviour is unpinned (no
     excluded dirs in the scratch tree).
   - **The SC-002 grep is the authoritative staging check** (WP07/WP08 findings): a staging
     revert is caught by the grep, not by the tests themselves (fingerprint-keyed waivers need no
     location; per-file isolation masks stub/cleanup regressions) — a repo-level guard test
     asserting no check/resolve test stages under cwd would pin it structurally.
   - **Cleanup/unstub hygiene is not test-pinned** (WP06/WP08 findings, same class): the
     afterEach unstub + finally-rm cleanup is by-convention hygiene; vitest per-file isolation is
     the actual cross-file protection.
   The site-5 residual race surface stays protected by FR-001/FR-005 tolerance per the spec's
   residual note.