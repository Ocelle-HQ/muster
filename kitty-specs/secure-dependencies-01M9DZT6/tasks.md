---
model: task:high
---

# Tasks
Three reviewable WPs from the plan's Implementation Concern map (IC-01..IC-04): the overrides
migration bundled with its forced-consequence release-gate script edits (they must land together
or the mission PR's own rehearsal gate goes red), the lockfile refresh that depends on it, and the
independent CI audit guard. Disjoint `owned_files` per WP — no shared product files.

| WP | Steps | Owner | Model |
| --- | --- | --- | --- |
| [WP01](tasks/WP01-overrides-migration.md) | T001–T006, settings-only workspace yaml, pnpm-field removal, release-gate script edits, A/B probe | node-norris | task:low |
| [WP02](tasks/WP02-lockfile-refresh.md) | T007–T012, red-first audit capture, surgical three-hunk lockfile edit, frozen+audit verify, suite green, minimality | node-norris | task:high |
| [WP03](tasks/WP03-ci-audit-guard.md) | T013–T016, audit step in build-test, fork-PR placement, red-first plant, risk note | node-norris | task:high |

## Shared-file protocol and hand-back

No product file is edited by more than one WP — each file below has a single owner and no editor:

| File | Owner WP | Editor WP | Allowed edit |
| --- | --- | --- | --- |
| `package.json` | WP01 | — | remove the `pnpm` field only (NFR-001) |
| `pnpm-workspace.yaml` (new) | WP01 | — | create, settings-only overrides block (C-005) |
| `scripts/release-smoke.mjs` | WP01 | — | drop `--ignore-workspace` at `:74` (FR-006a) |
| `scripts/prepare-image.mjs` | WP01 | — | drop the flag `:45-46` + copy the yaml `:42-43` (FR-006b) |
| `pnpm-lock.yaml` | WP02 | — | surgical three-hunk fast-uri edit (FR-003) |
| `.github/workflows/ci.yml` | WP03 | — | add the audit `run:` step (FR-005) |

WP02 **reads** `pnpm-workspace.yaml` (WP01's output) so the lockfile's recorded `overrides:`
section matches the new source, but never edits it — that is the WP02→WP01 dependency, not file
sharing. WP02 reverts any `package.json` change a resolution might introduce (lockfile-only,
FR-003/NFR-001).

Hand-back points (agents never commit, merge, push, or write to GitHub — orchestrator only):

- Each implementer stops after finishing its subtasks and capturing evidence **in its lane**; it
  reports and waits. The orchestrator runs the scope check + key check, commits, dispatches the
  independent reviewer, and merges lanes.
- Any point needing a `gh` write (PR, label, workflow dispatch), a setting, an approval or a
  secret: the agent stops and reports what is needed; the orchestrator or operator acts.
- This mission's PR needs **no** operator secret (the rehearsal gate is unconditional and the
  audit step uses the public registry endpoint). Release-time smoke vars are post-merge
  follow-ups (see Operator steps).

## Model routing

This harness has no Sonnet/Opus dispatch; the standing ground-rule routing maps to task agents at
the recorded effort tier. **Never Fable.** Every WP review is independent and runs at the heavy
tier (the Opus-equivalent seat); a rejected WP returns to the same implementer.

| WP | Ground-rule tier | Harness dispatch | Why |
| --- | --- | --- | --- |
| WP01 | Sonnet (well-specified) | task:low | probe-verified mechanical shape; exact edits + anchors given |
| WP02 | Opus (re-pin / security) | task:high | security-pin remediation; surgical lockfile edit + integrity proof |
| WP03 | Opus (security guard / CI wrapper) | task:high | fail-closed audit guard; fork-PR placement + risk |
| all reviews | Opus | task:high (reviewer seat) | every WP gets an independent reviewer that re-runs the proofs |

## Implement-phase orchestration rules

- **Merge order / lanes:** WP01 → WP02 (WP02 depends on WP01, BD-005). WP03 is independent for
  authoring, but **claim WP03 before lane-b (WP02) merges into the mission branch, and merge WP03
  after WP02**: T015's red-first plant needs the pre-refresh lockfile in-lane (a lane cut after
  WP02 merges carries the post-refresh lockfile, the plant exits 0 and SC-005 evidence is
  uncapturable), and the audit step must never land on a pre-refresh tip (red mission-PR CI until
  WP02 merges — contradicts plan IC-03). `claim.sh WP02` merges the transitive WP01 lane into
  WP02's lane. Each WP is one lane (`lane-a/b/c`); heavy runs serialise through the flock.
- **Key check at merge:** `scopecheck.py` refuses any staged path outside the WP's `owned_files`
  (plus recorded allowances); `keycheck.sh` rejects `/home/<user>` paths, personal emails and
  private-key material in the staged diff.
- **Regenerate-not-merge for generated files:** the lockfile is **hand-edited surgically in WP02
  only** — `pnpm update` is disqualified by probe (it drifts the dev tree / re-ranges
  `package.json`), so it is never regenerated across lanes. No other generated file is touched;
  if spec-kitty derived views need rebuilding, `spec-kitty materialize`.
- **History fold:** one planning commit first, then one commit per WP; orchestrator-only commits
  (allowance edits) fold into the WP they belong to. The rebuilt tree must be byte-identical
  (`git diff <old> <new>` empty). Keep a local backup ref of the pre-fold head.
- **Red-first throughout:** every check/fix shows it failing for the right reason first; each gate
  has a plant (WP02's A/B audit pair, WP03's pre-refresh guard plant).
- **Issue-matrix gate:** fill `issue-matrix.md` verdicts before the first WP `approved`
  transition — the implement-review Gate-4 CLI guard hard-rejects `move-task --to approved/done`
  on `unknown`/empty rows. #206 is `in-mission` until merge, then `fixed`; the other rows take
  their terminal verdicts per the skill's allow-list — confirm each issue's current status when
  filling.

## Operator steps

None required for this mission's PR. Documented **post-merge follow-ups** (not WPs — the accept
gate needs every WP done; these can only happen after the squash merge):

- The first 2.0.0 controlled release smoke (`release.yml`) needs `MUSTER_SMOKE_ENABLED` set to
  `true` — a repo var the smoke is gated on (`release-smoke.mjs` requires `=== "true"`); confirm
  it is set or set it as part of this follow-up — plus `MUSTER_SMOKE_ENDPOINT`,
  `MUSTER_SMOKE_APPROVED_ORIGIN`, `MUSTER_SMOKE_MODEL` and the `MUSTER_SMOKE_KEY` secret. These
  bite at release time (PR #203), not at mission-PR time.
- C-006 canary: the first post-merge dependabot PR is the read-only check that dependabot-core
  handles a packages-less workspace yaml.
- The first `container-release.yml` run verifies the `prepare-image.mjs` closure edits (FR-006b) —
  the release-time leg of SC-006, which no mission-PR gate exercises; WP01's synthetic-closure
  dry run covers the edit pre-merge.

## WP01 — Migrate overrides to the settings file and keep the release gate green

Dependencies: none. [Work package](tasks/WP01-overrides-migration.md)

- [x] T001 Create `pnpm-workspace.yaml` (settings-only, no `packages:` key) with the overrides
      block identical in selectors and targets to `package.json` `pnpm.overrides` (C-005).
- [x] T002 Remove the `pnpm` field from `package.json`; nothing else (NFR-001; the
      `packageManager` pin is untouched — NFR-003/C-001).
- [x] T003 Verify on pnpm 10.27.0: the settings-only file is accepted and
      `pnpm install --frozen-lockfile` passes with the lockfile accepted unchanged (SC-001/SC-002,
      FR-002) — the recorded `overrides:` section matches the new source.
- [x] T004 Edit `scripts/release-smoke.mjs`: drop `--ignore-workspace` from the install array at
      `:74` (FR-006a); keep the array **shared** with the consumer install at `:96`.
- [x] T005 Edit `scripts/prepare-image.mjs`: drop the flag (`:45-46`) and copy
      `pnpm-workspace.yaml` into the closure (`:42-43`); the `:50` removal list already covers
      `node_modules/.pnpm-workspace-state-v1.json` (no extra cleanup).
- [x] T006 A/B probe evidence (SC-006), run in the post-migration lane tree on the pinned pnpm
      10.27.0 — red leg: `pnpm install --frozen-lockfile --ignore-workspace` fails with
      `ERR_PNPM_LOCKFILE_CONFIG_MISMATCH`; green leg: `pnpm install --frozen-lockfile` passes with
      the lockfile byte-identical (`git diff --exit-code pnpm-lock.yaml` empty). Capture both legs
      (command + exit code + error string). The unflagged leg may run online (the flagged leg's
      config check fires before any store access); the `--offline` shape is `research.md` surface 11.

## WP02 — Refresh the lockfile to clear the prod advisories

Dependencies: WP01. [Work package](tasks/WP02-lockfile-refresh.md)

- [ ] T007 Capture red-first evidence on the pre-refresh tree: `pnpm audit --prod` exits 1 with
      11 vulnerabilities (7 high, 2 moderate, 2 low), all `fast-uri@3.1.2` — capture the audit
      **table**, not just the exit code (FR-003/FR-005, SC-003).
- [ ] T008 Surgical three-hunk `pnpm-lock.yaml` edit — `:949-950` (entry key + integrity),
      `:2671` (ajv snapshot dep), `:2984` (snapshots): `fast-uri` 3.1.2 → 3.1.9; integrity
      registry-verified (`pnpm view fast-uri@3.1.9 dist.integrity` byte-match) (FR-003).
- [ ] T009 Capture the lockfile **and** `package.json` diffs; if a resolution touches
      `package.json`, `git restore` it to the lane-base state before proceeding (no staged edit
      persists; lockfile-only, NFR-001/FR-003).
- [ ] T010 Verify `pnpm install --frozen-lockfile` passes and `pnpm audit --prod` exits 0 with
      0 vulnerabilities (SC-003).
- [ ] T011 Verify the offline suite is green: `pnpm test` (FR-004) and the CI gates
      typecheck:tests / build / test / CLI smoke — the two `node dist/cli/index.js …` runs at
      `.github/workflows/ci.yml:46-49` (SC-004).
- [ ] T012 Confirm minimality: the lockfile diff is confined to the three fast-uri hunks
      (`:949-950`, `:2671`, `:2984`); 0 unrelated version drift; 0 devDependency changes
      (NFR-004/NFR-002).

## WP03 — Add the CI audit guard

Dependencies: none. [Work package](tasks/WP03-ci-audit-guard.md)

- [x] T013 Add the audit step — the exact command `pnpm audit --prod`, no additional flags,
      fail-closed, default audit-level low — to the **build-test** job of
      `.github/workflows/ci.yml`, as a `run:` step (not a new `uses:`) positioned immediately
      after the CLI smoke step (the last of the eight) with name `Audit prod dependencies`
      (FR-005, BD-002).
- [x] T014 Verify placement: build-test runs on every `pull_request` including forks (no `if:`);
      do **not** put the step in the sonarcloud job, whose `if:` skips fork PRs (spec-squad carry).
- [x] T015 Red-first plant (SC-005): the guard command fails on the pre-refresh lockfile (exit 1,
      11 vulnerabilities) — captured in-lane (this lane carries the pre-refresh lockfile; if it
      ever does not, reconstruct the pre-refresh tree via
      `git show <planning-base>:pnpm-lock.yaml` rather than capturing on a post-refresh tip).
- [x] T016 Document the known risk (legacy registry audit endpoint, pnpm/pnpm#11265;
      `ERR_PNPM_AUDIT_BAD_RESPONSE` is distinguishable from advisory findings) in the ci.yml step
      comment (in-lane); record the exact PR-body risk-note text in the lane report for the
      orchestrator to paste at PR time (the PR body is a `gh` write — hand-back, not in-lane).