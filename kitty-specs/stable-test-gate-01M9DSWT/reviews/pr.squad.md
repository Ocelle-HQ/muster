# Pre-merge (PR) squad record — mission stable-test-gate-01M9DSWT (issue Ocelle-HQ/muster#205)

**Point-cut**: pre-merge review of the integrated mission diff — `git diff origin/dev...HEAD`
(three-dot; merge-base `6ac978a` = `origin/dev`, HEAD `0ae98b2`, branch `feat/stable-test-gate`).
**PR**: Ocelle-HQ/muster#218 — draft, base `dev`, head `feat/stable-test-gate`, body ends
"Closes #205".
**Mission**: Ocelle-HQ/muster#205 (M37 stable-test-gate, release programme #204 wave 1,
release-blocking).
**Date**: 2026-12-12.
**Procedure source**: ocelle squad.md recast of the adversarial-squad-deployment procedure
(4 R1 lenses → R2 merge seat → R3 refuters → orchestrator rulings → R6 gate), same shape as
`reviews/spec.squad.md`, `reviews/plan.squad.md`, `reviews/tasks.squad.md`.
**Status**: CONFIRMED — R3 refutation applied (defects D1–D8 fixed; observations N1–N2 recorded); orchestrator-confirmed 2026-12-12 (see R6 gate line).

## Lens roster (R1)

| Lens | Seat question | Seat | Source report (provenance) | Verdict summary |
|---|---|---|---|---|
| L1 | Spec fidelity: does the integrated diff implement FR-001..005 / NFR / C / SC exactly, site-table verdicts honored, errata landed, scope frozen? | reviewer (read-only; session-pool model spark/Qwen4-35B-A3B:high — per-seat model selection unavailable in this harness, departure recorded per plan.squad.md ruling 5) | `/tmp/oc-m37-impl/m37-pr-squad/R1-L1.md` (transcript `history://pr-squad-l1-2`) | 20/20 verdict lines PASS; 0 findings; overall **correct** (confidence 0.95) |
| L2 | Blast radius: file inventory vs tasks.md shared-file protocol, frozen surfaces byte-untouched, hygiene (secrets/scratch residue), packaging, lane/branch residue | reviewer (same note) | `/tmp/oc-m37-impl/m37-pr-squad/R1-L2.md` (transcript `history://pr-squad-l2-2`) | 3 PASS / 2 CONDITIONAL / 0 FAIL; 1 sev2 finding (F-001 stale remote branch); 4 non-blocking observations |
| L3 | Test quality: load-bearing assertions, red-first evidence, stub hygiene, residual race surface, suite determinism | reviewer (same note) | `/tmp/oc-m37-impl/m37-pr-squad/R1-L3.md` (transcript `history://pr-squad-l3`) | 5/5 PASS; 3 sev3 findings (F1–F3); overall **correct** — nothing blocks merge |
| L4 | CI / release impact: publish-path flake removal, semantic-release mechanics, CI workflows, base branch, PR-body contract; PR title/scope | reviewer (same note) | `/tmp/oc-m37-impl/m37-pr-squad/R1-L4.md` (transcript `history://pr-squad-l4`) | 4 PASS / 1 CONDITIONAL / 0 FAIL; 1 sev2 + 2 sev3 findings; merge **release-safe, CONDITIONAL on Finding 1**; title `fix:` correct as-is |

Scratch paths above are provenance only; every artifact cited in this record body is
repo-relative (the one exception is PR-S3-05's installed-package evidence, cited under
`node_modules/`). R2 (merge) and R3 (refuter) seats are `reviewer` agents on the same
session-pool model (transcripts `history://pr-squad-r2`, `history://pr-squad-r3`); the
orchestrator rules and commits (this seat writes the record only — no commit, no other file
touched).

## Round summary

- **R1** (4 lenses, parallel, read-only): **7 findings** — L1: 0, L2: 1 (sev2), L3: 3 (sev3),
  L4: 3 (1 sev2 + 2 sev3). **Severity across lenses: sev1 = 0 · sev2 = 2 · sev3 = 5.**
- **Verdict tally per lens** (items checked / PASS / CONDITIONAL / FAIL):
  L1 — 5 areas (20 verdict lines) / 20 / 0 / 0; L2 — 5 / 3 / 2 / 0; L3 — 5 / 5 / 0 / 0 (item 4 PASS with one
  informational note); L4 — 5 / 4 / 1 / 0.
- **Corroborated facts counted once** (dedupe rule): the SC-002 end-state grep returning exactly
  3 lines (`privacy.test.ts:72` kept site 5, `rule-pack-cli.test.ts:31` kept site 7/OD-002,
  `walk-enoent.test.ts:5` doc comment) is reported by all four lenses (L1 §2 SC-002, L2 O-2,
  L3 item 4, L4 item 1) — one fact, four independent confirmations. The vanished-fixture
  crash-only leak (L3 F2) is also noted by L1 (observation ii) and L2 (O-1). The ENOENT-only
  scope not being test-pinned appears in L3 F1 and L4 item 3 / Finding 3 — kept as two findings
  because their core facts differ (missing re-throw guard test vs kept cwd staging sites as
  race surface), with the shared sub-fact cross-referenced.
- **L1 informational observations** (not findings, not patch defects): (i) the SC-004
  "only artifact-id expectation updated" clause reads correctly only jointly with the
  grep-authoritative site table — spec-prose wording tension, no diff issue; (ii) the FR-005
  probe fixture leaves an inert untracked repo-root file only if the test process is killed
  inside the write→read window (⊂ L3 F2 — L1 covers only the kill path; self-cleaning on every normal path).

## Findings register (deduplicated; severities and evidence preserved from lens reports)

### Sev2 (2)

**PR-S2-01 — Stale remote branch: PR #218 head is 168 commits behind the reviewed tree**
(source: L2 F-001, confidence 1.0)
`origin/feat/stable-test-gate` = `339e750` (planning-phase tip) vs local HEAD `0ae98b2`;
`git rev-list --count origin/feat/stable-test-gate..HEAD` = 168; merge-base ancestorship is
strict (no divergence — verified via live `git ls-remote` and `gh pr view 218`: headRefOid
`339e750`, state OPEN, isDraft true, base `dev`). Impact: PR #218 currently displays the
pre-implementation tree — none of the reviewed diff (script ENOENT catch, 10 test migrations,
retrospective) is visible on the PR, and the NFR-002 ten-run gate record must go in the PR
body, so the gate evidence cannot be attached until the branch is pushed. Not a code defect —
an operational prerequisite. Fix: fast-forward `git push origin feat/stable-test-gate` before
the PR is finalized (suffices absent a fold; a fold makes it moot). Evidence: repo/PR state
(`gh pr view 218`), no file:line applies.

**PR-S2-02 — NFR-002 ten-run gate record absent from PR #218; must be completed and recorded before ready/merge**
(source: L4 Finding 1, confidence 0.85)
The mission's acceptance contract — issue #205 ("Ten consecutive `pnpm test` runs pass with no
flake; the record goes in the mission PR"), `kitty-specs/stable-test-gate-01M9DSWT/tasks.md:478-485`
(operator step 1: single SHA, heavy wrapper flock + systemd-run, no retries; a branch advance
restarts the count), and the PR body's own execution-order step 5 — requires a ten-run
determinism record. The PR body contains no record (it is still the draft planning body whose
"21 commits, no source/test changes yet" claim is stale at `0ae98b2`), and no record exists
anywhere in the repo (swept PR body + `kitty-specs/`). Marking ready or merging before the gate
would violate the wave-1 release-blocking mission's own evidence standard. Evidence: `gh pr
view 218` body; tasks.md:478-485; issue #205 acceptance criterion 3. Note: L1 rated NFR-002
PASS as a diff property (nothing in the diff blocks the gate); the finding is the missing
*record*, not a code defect.

### Sev3 (5)

**PR-S3-01 — ENOENT-only catches have no re-throw-side guard test**
(source: L3 F1)
`scripts/check-rubric-citations.mjs:89`; also `tests/unit/invariants.test.ts:136` and `:403`.
Both new catches swallow ENOENT and re-throw every other class, but no test pins the re-throw
side: widening either catch to swallow-all would keep the suite green, because the race tests
(`tests/scripts/walk-enoent.test.ts`, invariants FR-004/FR-005) exercise only the ENOENT path.
Already recorded as a non-blocking coverage gap (WP02/WP03 review findings; tasks.md:492-497
follow-up: "ENOENT-only scope … is not test-pinned"). Fix shape if pursued: one test per catch
driving a non-ENOENT failure (e.g. mocked `readdirSync` throwing `EACCES`) and asserting
propagation.

**PR-S3-02 — Vanished-fixture staging has no cleanup safety net beyond the read wrapper (crash-only)**
(source: L3 F2; also noted L1 obs-ii, L2 O-1)
`tests/unit/invariants.test.ts:389-391` stages `vanished-fixture-<uuid8>.txt` at the repo root
at module load; the hoisted mock's read wrapper (`:99-105`) deletes it on the NI-001 scan's
read. If module load dies between `writeFileSync` and that read — the git enumeration invoked
at `:392` (execFileSync literal at `:162`) failing, or a worker kill/timeout — the file persists
under the repo root permanently;
each crashed run adds one new random-named file. Consequence benign: unignored but inert (no
secret-pattern or citation-candidate match; no clean-tree gate to trip; later runs merely scan
it), and the path is crash-only. The artifacts' claim "nothing persists after the scan" holds
only for normal operation. L2 reviewed the staging as intentional + squad-reviewed (OD-003 /
WP03 T012 constraint) and declined to grade it a finding; L3 graded it sev3 informational.
Tension noted for the orchestrator (see report). Fix shape if pursued: module-scope
`try/finally` safety net or an `afterAll` sweep.

**PR-S3-03 — Fingerprint boundary test mirrors the production predicate; production wiring unpinned**
(source: L3 F3)
`tests/report/binding-privacy.test.ts:199-213` (the file is 213 lines). The old e2e assertion proved private-member
fingerprint omission end-to-end through the production `isPrivate` predicate
(`src/cli/index.ts:428`); the replacement boundary test supplies its own test-local predicate
(`value.includes("private-binding-member") ? null : value`) exercising
`withFindingIdentity`/`Projection.protectedId`, so a regression in the production predicate
wiring (private ids no longer nulled) would fail no test in the diff. The redesign was forced
by NFR-004 (the old stability assertion cannot survive digest-keyed external identity),
follows the established `tests/report/finding-identity.test.ts:33` precedent, and the mirror is
documented in the WP05 Activity Log (interpretation 3); the e2e still proves redaction (marker
absent from report bytes). Residual gap is narrow and outside the mission's race target —
informational only.

**PR-S3-04 — Kept cwd staging sites remain a tolerance-protected race surface; ENOENT-only scope not test-pinned**
(source: L4 Finding 3, confidence 0.9; corroborating fact shared with PR-S3-01)
`tests/report/privacy.test.ts:72` (site 5, local-mode `behave` staging — `behave` is not
root-confined so FR-002 does not gate it) and `tests/report/rule-pack-cli.test.ts:31` (site 7 —
`prepareRulePackCheck` requires project-relative inputs and `RunCliOptions` has no cwd seam)
still stage under the repo root, each carrying a KEEP comment added by this diff
(privacy.test.ts:63-71 / rule-pack-cli.test.ts:22-30; OD-002 for site 7). They remain race
surfaces for any repo-root walk (C-004 real-corpus test, invariants NI-001 scan) during the
full suite — protected by the new ENOENT tolerance (FR-001/FR-005) rather than migration, as
the site table states. The ENOENT-only scope of that tolerance is not test-pinned (≡ PR-S3-01).
In declared scope (issue #205 Scope; spec site table; OD-002). Evidence: the two test files
above; `kitty-specs/stable-test-gate-01M9DSWT/acceptance-matrix.json` (FR-001/FR-005 notes);
tasks.md:492-506.

**PR-S3-05 — Unscoped `fix:` title on a non-shipping change: keep it, no change warranted**
(source: L4 Finding 2, confidence 0.85)
The diff is 100% outside the npm `files` whitelist; AGENTS.md documents the `no-release` scope
for non-shipping changes, but the harm that convention prevents — an unscoped `fix:` publishing
an identical version — is structurally impossible for this PR: a `dev` merge publishes nothing
(`.releaserc.json` `branches: ["main"]`); on `main` the 2.0.0 bootstrap is driven by `130fdec`'s
`feat(package)!` + BREAKING CHANGE (`scripts/release-guard.mjs` `decide()`: recognized v1.4.0
history → kind=major → 2.0.0; empty registry requires manual bootstrap with matching
`expected_version`; the automatic path throws instead of publishing). Retitling to
`fix(no-release):` is observably a no-op (the release-notes generator never consults
`releaseRules`); only a `chore:`-type title could suppress the 2.0.0-notes Bug Fixes entry —
and that entry is defensible, because the suite this mission stabilizes is precisely the
`prepublishOnly` gate that publishes 2.0.0, and issue #205's labels are `bug`,
`release-programme`, `release-wave-1` (release-blocking is the programme brief's prose, not a label).
Evidence: `.releaserc.json`; `.github/workflows/release.yml`; `scripts/release-guard.mjs`;
AGENTS.md; repo merge settings (`gh api`); `node_modules/@semantic-release/release-notes-generator/index.js`;
`node_modules/semantic-release/index.js`.

### Hygiene / non-findings recorded for completeness

- L2 item 3 (hygiene) CONDITIONAL is a records-only caveat, pre-existing convention: zero
  hits for home paths / scratch markers / key material in `tests/`, `scripts/`, `src/` (all
  shipped and CI surfaces clean); the only hits are inside `kitty-specs/` mission records
  (clone paths, scratch-path evidence citations, descriptive "token" prose, and one public
  GitHub "Opened by" identity in decision records — standard commit metadata), and
  `origin/dev` already carries the same convention in 5+ pre-existing mission dirs. Not a
  patch-introduced regression; no secrets, no scratch files committed, no generated-file
  drift, no dependency changes.
- L2 items 1/2/4 PASS: every code path in the diff (11: 10 test files + 1 script) matches the
  tasks.md shared-file protocol table (tasks.md:339-355) 1:1; frozen surfaces byte-untouched (src/, package.json, pnpm-lock.yaml,
  vitest/tsconfig, C-004 guard); single script hunk preserves validation/output verbatim;
  packaging whitelist untouched.
- L2 observations O-3/O-4 and L4's base-branch item: soul-input-root diff is exactly the
  FR-002 migration; no retry/serialization/concurrency patterns anywhere in the test diff
  (C-002 holds); PR #218 base = `dev` per the #204 wave-1 rule; merge-commit-only repo
  settings match #203's locked-merge-commit requirement; no branch protection on `dev`/`main`
  (pre-existing repo state, not introduced by this patch — gates are process-enforced).
- R3 observation N2 (P3, confidence 0.95; accept as-is): `tests/scripts/walk-enoent.test.ts:3-4`
  doc comment cites the script's `walk()`/`readdirSync` lines as `:73`/`:75` — accurate at the
  merge base `6ac978a`, stale in the integrated tree (`:83`/`:87` after the WP02 guard shifted
  them). Doc-only, non-blocking; accept-as-is precedent: the WP05 Activity Log records the
  analogous binding-cli baseline-numbering drift as a non-blocking note.

## Operator decisions

**None new in this round.** 0 DECISION items arose from any lens. The design-phase operator
decisions BD-001..BD-005 and the implement-phase ruling set {1–7, 9, 11, 14} stand: rulings
1–7 at `kitty-specs/stable-test-gate-01M9DSWT/tasks.md:424-451`; ruling #9 (WP06 mechanism,
superseded by #11) and ruling #11 (WP06 re-ruling, OPTION 1) at
`tasks/WP06-finding-policy-cli-site-migration.md:76-77`, the spec.md:53 site-table erratum and
the acceptance-matrix FR-002 note; ruling #14 (SC-002 temporal scope) at spec.md:43 and
analysis-report.md:45. OD-002 (site 7 keep), OD-003 (walk tolerance + FR-005) and OD-004
(site 8 migrate + redesign) remain resolved and are not relitigated here. No Decision Moments
opened; no DM ULIDs to record.

## Orchestrator rulings (confirmed by the orchestrator 2026-12-12)

1. **PR-S2-01** (stale remote branch): addressed by the planned wrap-up — fold the mission
   history, operator approval, then push; the fast-forward push suffices absent a fold, and a
   fold makes the staleness moot either way. No interim action required. Orchestrator
   confirmation (R3 N1): "fold" here means the branch-level rebuild (1 planning commit + 11 WP
   commits, byte-identity proof, backup ref), not the literal "squash merge" wording at
   tasks.md:416-417/:492 and spec.md BD-004 — that wording was true when written (PR #189 was a
   squash), but the repo's merge settings are since merge-commit-only (locked for #203), so PR
   #218 merges as a merge commit; the stale wording stands as historical record, superseded by
   this ruling.
2. **PR-S2-02** (ten-run record): addressed by the planned wrap-up — run the NFR-002 ten-run
   gate on the final folded tip (single SHA, heavy wrapper, no retries per tasks.md:478-485),
   record it in the refreshed PR body, and only then mark PR #218 ready. The stale body
   ("21 commits, no source/test changes yet") is refreshed in the same step.
3. **PR-S3-01 / PR-S3-04** (re-throw guard; kept cwd sites): documented post-merge follow-ups —
   already recorded at tasks.md:492-506 (re-throw guard test; SC-002 grep as the authoritative
   staging-regression check; cleanup/unstub hygiene) and acceptance-matrix FR-001/FR-005 notes.
   Accepted as recorded; no pre-merge action.
4. **PR-S3-02** (crash-only fixture leak): orchestrator ruling — accept as-is. The L2-vs-L3
   grading tension (intentional/reviewed vs informational finding) resolves in favor of
   documentation: L2 reviewed the staging as intentional and squad-reviewed (OD-003 / WP03
   T012), the leak is crash-only and inert, and any cleanup safety net would add complexity for
   a file no gate ever trips. No tasks.md follow-up line; this record is the tracking location.
5. **PR-S3-03** (predicate mirror): accepted as-is — already documented in the WP05 Activity
   Log (interpretation 3) and outside the mission's race target; optionally cross-referenced
   in the acceptance-matrix notes.
6. **Title/scope**: keep `fix: [M37] stable-test-gate — deterministic test suite for the
   release gate` as-is, per L4's analysis (PR-S3-05). Do not retitle.

## Carried to next phase

Nothing above sev3 (per procedure). The five sev3s ride as post-merge follow-ups with their
tracking locations:

1. **PR-S3-01 / PR-S3-04** — re-throw guard test for the ENOENT-only tolerances; SC-002 grep
   as the authoritative staging-regression check; kept-site residual race surface:
   tasks.md:492-506 (documented follow-ups) + acceptance-matrix.json FR-001/FR-005 notes.
2. **PR-S3-02** — vanished-fixture crash-only leak: accepted as-is per ruling 4 above (this
   record is the tracking location).
3. **PR-S3-03** — production `isPrivate` wiring unpinned by the diff's tests: WP05 Activity
   Log (interpretation 3); acceptance-matrix cross-reference optional per ruling 5.
4. **PR-S3-05** — title decision: no follow-up; recorded here.

## R6 gate

**PASS — orchestrator-confirmed 2026-12-12.** This record consolidates the four R1 lens reports
(7 findings: 0 sev1 / 2 sev2 / 5 sev3; no FAIL verdict from any lens). The R3 refuter returned
REFUTED-PARTIAL: every verdict, severity, tally, and ruling substance survived re-verification
against the integrated tree; 8 citation/accuracy defects (D1–D8) were found and are applied in
this revision; 2 P3 observations (N1: stale squash-merge wording vs the merge-commit-only repo
settings — ruling 1; N2: stale line cites in the walk-enoent doc comment — hygiene section) are
recorded and neither blocks merge. The two sev2s are operational prerequisites of the wrap-up
(push + ten-run record), not code defects; nothing in the integrated diff at `0ae98b2` blocks
merge once the wrap-up completes.
