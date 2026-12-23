# Pre-merge squad record — mission secure-dependencies-01M9DZT6 (issue Ocelle-HQ/muster#206)

Pre-merge adversarial squad (R1–R3, report-only), run 2026-12-12/13 by the orchestrator (omp).
Point-cut: **pre-merge**. Target: the integrated implementation diff — `feat/secure-dependencies`
vs `dev@6ac978a`, the six code files (`ci.yml`, `package.json`, `pnpm-workspace.yaml`,
`pnpm-lock.yaml`, `scripts/prepare-image.mjs`, `scripts/release-smoke.mjs`); the mission dossier
(`kitty-specs/…`) is not the review target. Clone `muster-secure-deps`, branch
`feat/secure-dependencies`, HEAD `8ff7601` (clean tree at squad time). Scratch:
`/tmp/m38-pr-squad/` (brief.md, R1-L1..L4.md, R2-merged.md, R3-refute-A.md, R3-refute-B.md,
integrated-code-diff.patch, fix-dispositions.md/.diff).

**Result: R1–R3 complete — NOT merge-blocking.** Zero sev4/sev5 (independently confirmed); 7
canonical findings (M-1..M-7), all 7 survived refutation (R3: 0 refuted, 0 severity changes). The
only pre-merge actions were three sub-minute FIXes plus one recovery-path DECISION (M-2, operator
chose A); the rest are documented, contained residuals. The FIXes were applied by a fresh fix
dispatch (outside the squad), re-verified and committed `d0cc395`. M-2 is recorded as Decision
Moment `01M9PF8BCEBBDN3PREX0F7F7XM`.

## Roster and model routing (harness reality)

This harness has no Sonnet/Opus dispatch; seats map to `task` agents (the same departure recorded
for the spec/plan/tasks rounds). Operator cap in force: at most 4 subagents at a time — R1 ran its
4 lenses, R3 its 2 refuters, the fix dispatch 1, all within the cap. Per-seat effort tiers were not
separately recorded for this round's dispatch.

| Round | Seat | Agent / model | Output |
|---|---|---|---|
| R1-L1 | correctness — WP/FR realisation, latent bugs, reviewability | task | `R1-L1.md` (3 findings) |
| R1-L2 | supply-chain / CI soundness | task | `R1-L2.md` (5 findings) |
| R1-L3 | blast radius — package surface, consumer, dependabot, release gate | task | `R1-L3.md` (4 findings) |
| R1-L4 | traceability — FR/NFR coverage, spec→code fidelity | task | `R1-L4.md` (1 finding) |
| R2 | merge & dedupe, HEAD-verified, label FIX/DECISION/REJ | task | `R2-merged.md` (7 items + dedup map) |
| R3-a | refuter — the 0-sev4/5 claim + DECISION/REJ dispositions | task | `R3-refute-A.md` |
| R3-b | refuter — all seven items, default-refuted | task | `R3-refute-B.md` |
| fix | fixer (fresh dispatch, outside the squad) | task | `fix-dispositions.md` |
| re-verify | anchored + fresh sweep | orchestrator | commit `d0cc395` |

## R1 — 4 lenses (within the cap of 4)

13 raw findings, every anchor quoted at HEAD `8ff7601` and re-verified against the repo and the
probe logs (`/tmp/m38-WP02-audit-green.log`, `/tmp/m38-WP03-red-audit.log`); read-only, no repo
write. L1 correctness 3 · L2 supply-chain 5 · L3 blast radius 4 · L4 traceability 1. Convergences
(per-lens attribution preserved by R2): the trailing-newline nit (L1-F1+L3-F4+L4-F1 → M-1); the
prepare-image opaque-ENOENT recovery path (L1-F3+L2-F1+L3-F1 → M-2); the dependabot canary
(L2-F2+L3-F3 → M-3); the legacy audit-endpoint residual (L2-F3+L3-F2 → M-4).

## R2 — merge

13 R1 findings → **7 canonical items** (M-1..M-7), per-lens attribution preserved, every item
re-verified at HEAD this round. Severity: **sev5 0 · sev4 0 · sev3 1 (M-4) · sev2 3 (M-2, M-3,
M-6) · sev1 3 (M-1, M-5, M-7)**. Labels: **FIX ×3** (M-1, M-5, M-6) · **DECISION ×1** (M-2) ·
**REJ ×3** (M-3, M-4, M-7). Verdict: **NOT merge-blocking**. BD-001..006 not relitigated; no
out-of-scope proposals. The M-4/M-5 anchor overlap (ci.yml:54-58/:60) is kept as two items — M-4 is
the accepted operational risk (REJ), M-5 a factual inaccuracy in the mission's own new comment
(FIX); collapsing them would either bury a one-line correction inside a do-not-change acceptance or
attach a code change to an accepted residual.

## R3 — refuters (default-refuted)

- **Refuter A** (the 0-sev4/5 claim + the DECISION/REJ dispositions M-2, M-3, M-4, M-7): an
  independent full 6-file diff sweep + all 13 R1 findings, re-anchored live at HEAD plus registry
  checks run itself. **"R2 reported ZERO sev4/sev5" CONFIRMED** — the diff's one sev4/5-class
  hazard (the fast-uri re-pin integrity) is registry-correct (`npm view fast-uri@3.1.9
  dist.integrity` byte-match; third independent verification). All four dispositions **SURVIVE**:
  M-2 DECISION is the correct label (the remedy space is a genuine policy fork — B changes the
  failure posture from fail-closed to tolerant, A is a code change no FR mandates, C is no code at
  all, and the lenses disagree on direction); M-3/M-4/M-7 REJ correct. Added **N-1 (sev1
  observation, no action)**: M-2's ENOENT window is narrower than R2 framed — `npm pack` runs before
  prepare-image and `@ocelle/muster` is **not in the registry at all** (`npm view` → E404), so the
  crash is **unreachable today**; it opens only after the first 2.0.0 publish, via a version/SHA
  mis-dispatch. This strengthens the sev2 cap; disposition unchanged. One trivial citation
  imprecision noted (R2 cited the container-release guards as `:101/104/110`; the set is
  `:98/:101/:104/:110` — the claim "skips prepare-image when set" holds).
- **Refuter B** (all seven items M-1..M-7, default-refuted): **7/7 SURVIVE · 0 refuted · 0 severity
  changes · 0 new findings**; per-severity counts identical to R2. Every anchor re-verified live and
  the pnpm tracker claims (#11265, #11268, #13033, the JFrog advisory) independently re-confirmed by
  web fetch this round. One anchor correction (does not refute): the false premise behind M-6 sits at
  `brief.md:8`, not `:9` as R2/R1-L2 cited — a scratchpad off-by-one, external to the repo, no
  substance impact.

Surviving set = **7/7**, nothing above sev3, nothing merge-blocking.

## Routing — DECISION M-2 → operator

M-2 (`prepare-image.mjs:44` unconditional yaml copy → opaque ENOENT on a pre-migration release
source) was the squad's only DECISION: the lenses proposed conflicting recovery directions
(A explicit fail-closed guard / B conditional copy / C document only). Routed to the operator as a
multiple-choice ask; **operator chose A** (an explicit `existsSync` pre-check, keep fail-closed).
N-1 (unreachable today) was presented with the ask; it strengthens the sev2 cap but does not change
the disposition. Recorded as Decision Moment `01M9PF8BCEBBDN3PREX0F7F7XM` (input/slot key `m-2`,
origin_flow `plan` — the ledger's flow enum has no pre-merge value; the question/rationale label the
item as this squad's finding).

## Fix dispatch + re-verify (outside the squad)

Per the pre-merge discipline (no fix round inside the squad), the surviving FIXes routed to a fresh
fix dispatch, then re-verify:

- **M-1** (sev1): one `\n` appended to `pnpm-workspace.yaml`; `od -c` tail confirms a terminating
  `0x0a`; the YAML parse is unchanged (same three override entries).
- **M-5** (sev1, comment-only): the ci.yml audit-risk comment now records both endpoint retirements
  (2026-04-15 intermittent #11265, reverted "for now"; 2026-07-15 described as permanent #13033 /
  JFrog / #192768) and the 2026-12-12 liveness probe, without overclaiming either; the audit step
  (`run: pnpm audit --prod`) and its placement are byte-identical (BD-002/FR-005 not relitigated);
  ci.yml parses clean.
- **M-2 = A** (sev2): an `existsSync` pre-check before the yaml `copyFile` in
  `scripts/prepare-image.mjs` throws `Release source predates the secure-dependencies migration;
  pnpm-workspace.yaml is required beside <lockfile>` — fail-closed, matching the script's existing
  throw style; the normal path (yaml present) is byte-unchanged. `node --check` green; both paths
  traced live with a synthetic fixture (absent → the explicit throw, no opaque ENOENT; present →
  unchanged end-to-end success).

Re-verify (orchestrator, anchored + fresh sweep): `git status` = exactly the three files; keycheck
on the staged diff **ok** (no home paths, no personal email, no private key); committed **`d0cc395`**
(`fix(secure-dependencies): apply pre-merge squad fixes M-1, M-2, M-5`), working tree clean.

## Carried to next phase (landing) — nothing above sev3

- **M-3 (sev2, REJ, residual)**: dependabot-core's handling of the packages-less workspace yaml is
  unverified; the first post-merge dependabot PR is the canary. Contained (PR-level only;
  `release-smoke.mjs:86-95` round-trips the overrides block; a broken regeneration reds at
  `ci.yml:33`, confined to dependabot PRs). Post-merge watch: check the dependabot run within a week
  of merge.
- **M-4 (sev3, REJ, residual)**: the audit guard rides the legacy registry audit endpoint (stock
  pnpm 10.27.0; the fix ships only in pnpm 11, BD-006 pins 10.27.0). Fail-closed (a registry failure
  → `ERR_PNPM_AUDIT_BAD_RESPONSE`, distinguishable from the advisory table); a CI-availability risk,
  not a security hole. Blast radius: `release.yml:44` gates the release run on CI success. Watch
  pnpm/pnpm#11265 + #13033; on `ERR_PNPM_AUDIT_BAD_RESPONSE` re-run CI rather than revert. This
  residual is carried in the PR body for operator visibility (spec.md:47).
- **M-6 (sev2, FIX — narrative, PR-body)**: the issue brief's premise "pnpm.overrides ignored by
  pnpm 10.27.0" is FALSE (research.md:43-47: stock 10.27.0 honours overrides from **both** sources;
  the "no longer read" warning is ≥11-wrapper behaviour, absent from the 10.27.0 bundle). The PR body
  must use the corrected framing (11.x readiness, not a 10.27.0 bug fix) and must not repeat the
  false premise. No repo-file change (the dossier is already accurate). This is also the surface
  that carries M-4's endpoint residual (spec.md:47).
- **M-7 (sev1, REJ, residual)**: the release-smoke consumer leg sources overrides via the `pnpm`
  field; load-bearing on 10.27 — do NOT "clean it up"; reconcile on any pnpm 11 move
  (research.md:154-155).

## Orchestrator rulings (recorded here, not operator decisions)

- **Pre-merge = report-only R1–R3, no in-squad fix round**: the surviving FIXes + the M-2 decision
  routed to a fresh fix dispatch + the operator ask, then re-verify — per squad.md's pre-merge rule.
- **M-2 origin_flow = `plan`**: the Decision Moment ledger's flow enum (charter/specify/plan) has no
  pre-merge value; `plan` is the closest, and the question/rationale explicitly label the item as
  this squad's finding M-2. The audit trail is honest; the decision is not re-asked.
- **Subagent cap**: the operator's cap of 4 was in force and honored (R1 4 lenses, R3 2 refuters,
  fix dispatch 1).
- **Commit scope**: the three pre-merge fixes are one logical change (squad-driven), committed
  together as `d0cc395` after the write-scope (mission's own files) + key-confinement (keycheck ok)
  checks; the history fold + PR remain ahead.