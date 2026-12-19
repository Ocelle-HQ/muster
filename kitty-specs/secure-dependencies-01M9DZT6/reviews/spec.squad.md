# Spec squad record — mission secure-dependencies-01M9DZT6 (issue Ocelle-HQ/muster#206)

Post-spec adversarial squad (R1–R6), run 2026-12-09/10 by the orchestrator (omp).
Target: `kitty-specs/secure-dependencies-01M9DZT6/spec.md` at the pre-errata revision
(commit `ef2ac4a`, clone `muster-secure-deps`, branch `feat/secure-dependencies`,
cut from dev@6ac978a). **Result: R6 PASS.** Spec revised in place (errata below);
operator decisions BD-001..BD-003 were recorded as Decision Moments before specify.
Scratch working dir: `/tmp/m38-spec-squad/` (brief.md, adjudication.md, R1-L1..L4.md,
R2-merged.md, R3-A.md, R3-B.md, probe logs).

## Roster and model routing (harness reality)

This harness has no Sonnet/Opus dispatch; seats map to agent types as recorded.
Operator constraint in force: at most 2 subagents at a time (R1 ran as 2 batches of 2).

| Round | Seat | Agent type / model | Output |
|---|---|---|---|
| R1-L1 | feasibility (reviewer-renata seat) | task, spark/Qwen4-35B-A3B:low | `R1-L1.md` (L1-1..L1-3) |
| R1-L2 | CI / supply chain (architect-alphonso seat) | task, spark/Qwen4-35B-A3B:low | `R1-L2.md` (L2-1..L2-7) |
| R1-L3 | blast radius (paula-patterns seat) | task, spark/Qwen4-35B-A3B:low | `R1-L3.md` (L3-1..L3-5) |
| R1-L4 | traceability (lexical-larry seat) | task, spark/Qwen4-35B-A3B:low | `R1-L4.md` (L4-1..L4-5) |
| R2 | merge & label, HEAD-verified (synthesizer-sam seat) | task, spark/Qwen4-35B-A3B:high | `R2-merged.md` (19 items, 20-row dedupe map) |
| R3-a | refuter — sev5 + all REJ rows | task, spark/Qwen4-35B-A3B:high | `R3-A.md` |
| R3-b | refuter — remaining FIX rows (sev≤3) | task, spark/Qwen4-35B-A3B:high | `R3-B.md` |
| R4 | fixer (spec errata) | orchestrator (phase author) | spec.md revised + `checklists/requirements.md` |
| R5 | verification (anchored + fresh sweep) | orchestrator | results below |
| R6 | gate | orchestrator | **PASS** |

## R1 — 4 lenses (2 batches of 2)

20 raw findings: L1 feasibility (sev2×1, sev1×2), L2 CI/supply-chain (sev4×1, sev3×2,
sev2×1, sev1×3), L3 blast radius (sev5×1, sev2×1, sev1×3), L4 traceability (sev2×3,
sev1×2). All probes ran on the pinned pnpm 10.27.0 in synthetic trees; no repo write.

Headline conflict: L1 read the frozen-lockfile check as "inspection-verified, not
machine-enforced" while L2/L3 probes showed it enforcing. The orchestrator adjudicated
from source before R2 (`adjudication.md`): the "pnpm field … ignored" warning string
exists only in the pnpm 11.18.0 bundle (grep: 1 hit vs 0 in stock 10.27.0); the dev-machine
warning is the 11.x auto-switch shim reading the manifest before delegating to the pin;
stock 10.27.0 run directly emits no warning, honours the field, and enforces the recorded
match (wrong-target probe → `ERR_PNPM_LOCKFILE_CONFIG_MISMATCH`). L1-2's interpretation
REJ; the migration's value restated as pnpm 11 readiness (11.18 fails frozen install on
the repo's current state) + dev-machine hygiene + the settings-file convention.

Second adjudication: the audit-endpoint outage claim (L2-2) partially refuted by a live
stock-10.27 `pnpm audit --prod` run (exit 1, 11 real GHSAs — the endpoint works today;
npm's 2026-04 retirement, pnpm/pnpm#11265, was intermittent and reverted "for now"; the
pnpm fix shipped only in v11). Residual = document the retirement history + the operational
response; the guard stays per BD-002.

## R2 — merge

19 items after dedupe (L2-1 + L3-1 merged at sev5): **FIX 10** (R2-1..R2-10: sev5×1,
sev3×1, sev2×7, sev1×1) · **REJ 9** (R2-11..R2-19, all sev1) · DECISION 0. Every
load-bearing citation re-verified at `ef2ac4a` this round; no departures from the
adjudication. DECISION=0 is deliberate: the Scope ruling forecloses new operator asks —
the script fixes are a forced consequence recorded as spec amendment; the audit-endpoint
and unfixable-advisory responses are documented in-spec with residual risk carried in the
PR body.

## R3 — refuters (default-refuted)

- **Refuter A** (R2-1 + 9 REJ rows): R2-1 **CONFIRMED** — every leg re-verified (flag
  lines exact; rehearsal gate fires unconditionally on this PR→dev; probe logs exist; the
  frozen check is real code in the stock 10.27.0 bundle, `pnpm.cjs:158883-158889`,
  compare+throw `:159066-159082`); no avertor survives — every alternative contradicts
  FR-002/FR-001/BD-006 or needs the same edits. All 9 REJ rejections **upheld**; 0
  revived. Nuance recorded: the controlled release smoke is env-gated (`MUSTER_SMOKE_ENABLED`).
- **Refuter B** (R2-2..R2-10): 8 **CONFIRMED** + R2-2 **CONFIRMED-with-amendment**
  (extend the premise fix to baseline rows spec.md:19/:21); 0 REFUTED. Both R2 judgement
  calls (ADR-count reword; sev3→sev2 downgrade) consistent with the adjudication.
- Evidence notes (verdict-neutral): R2-15's `POSTMIG_LOCKFILE_UNCHANGED` marker exists in
  no log on disk — the claim is independently settled by frozen-install semantics + the
  `files` whitelist; R2-5's probe artifacts are siblings of `/tmp/l1-probe/s4/`, all facts
  corroborated by direct read; R2-8's "19 rows" is an inherited slip from L4-2 (14
  requirement rows + 5 SC = 19 IDs); R2-9's M37-provenance corrected (M37 was count-less
  from its original specify commit — strengthens the consistency argument).

## R4 — errata (orchestrator)

All 10 FIX items applied to spec.md:

1. **R2-1 (sev5)** — new FR-006: post-migration the release-gate scripts keep passing
   (drop `--ignore-workspace` at `scripts/release-smoke.mjs:74`; in
   `scripts/prepare-image.mjs` drop the flag and copy `pnpm-workspace.yaml` into the
   closure); new SC-006 (rehearsal gate + controlled smoke + container build green);
   C-003 amended; touched-files list grows the two scripts. Fix shape probe-verified on
   10.27.0; the consumer manifest's `pnpm:{overrides:lock.overrides}` is recorded as
   load-bearing (plan-phase forward note).
2. **R2-2 (sev3, with amendment)** — premise misattribution corrected at spec.md:3/:18/
   :19/:21 and BD-005's rationale annotated (the ordering decision itself stands);
   FR-001/SC-001 pass condition re-anchored to the frozen config check + recorded
   `overrides:` match; warning absence demoted to an ≥11 hygiene note; Done-when line 1
   kept verbatim with a correction note.
3. **R2-3 + R2-4 (sev2)** — FR-005 pins the exact command (`pnpm audit --prod`, default
   audit-level low, fail-closed), documents the #11265 legacy-endpoint history, the
   `ERR_PNPM_AUDIT_BAD_RESPONSE` failure mode (distinguishable from advisory findings),
   the operational levers (`--ignore-registry-errors`, `--ignore <CVE>` with a tracked
   issue, `--ignore-unfixable`) and the unfixable-advisory response as a recorded future
   operator decision; residual endpoint risk carried in the PR body.
4. **R2-5 (sev2)** — FR-003 records the verified probe outcome (`pnpm update fast-uri`:
   lockfile-only diff, overrides preserved, audit-clean; `pnpm update ajv` disqualified —
   silent re-range) and requires capturing lockfile **and** package.json diffs.
5. **R2-6 (sev2)** — new C-006 names the lockfile consumers (release-smoke consumer build,
   prepare-image closure/manifest comparison, dependabot root job) with verified-unchanged
   status and the dependabot-core canary residual.
6. **R2-7 + R2-8 (sev2)** — requirements split into Functional / Non-Functional /
   Constraints tables with Status (+ Threshold) columns per the spec-kitty 3.2.5 template
   and house precedent; Success Criteria tabulated; `checklists/requirements.md` generated.
   The 4.x-only `Delivery` / `No-op passable?` columns are **not** applied: the governing
   pack for this project's 3.2.5 pin does not mandate them (recorded in the checklist Notes).
7. **R2-9 (sev2)** — ADR claim reworded to the M37 precedent (external count dropped;
   not re-checkable from the repo).
8. **R2-10 (sev1)** — BD-004 precedent reworded: merged PR #189 vs in-flight M37 (#205).

Also added: the template-mandatory `User Scenarios & Testing` section (missing from the
original spec; 4 scenarios mapped to existing FRs/SCs). REJ rows R2-11..R2-19: no spec
change; rejections upheld with evidence (R3-A).

## R5 — verification

Anchored sweep at the revised HEAD: IDs unique (FR-001..006, NFR-001..004, C-001..006,
SC-001..006); table shapes correct (12 rows × 3 cols, 6 × 2 cols, 4 × 4 cols); no empty
Status cells; no stray edit artifacts; stale premise phrases survive only inside the
verbatim issue quotes ("Mission source"). Fresh sweep: full re-read — structure intact;
Done-when acceptance lines diff-identical to issue #206 (verbatim OK).

## R6 — gate

**PASS.** No sev4+ item unaddressed; all 10 FIX items applied and verified; all 9 REJ
rejections upheld with evidence; nothing above sev3 carried forward.

## Operator decisions

BD-001 (OQ-A defer dev-side criticals) DM `01M9DZTNZZB7G58QH1E1DGTBE8`; BD-002 (OQ-B add
the CI audit guard) DM `01M9DZTYW9JJMGE4XX2QF904N1`; BD-003 (skip the fast-uri override
floor) DM `01M9DZVB2WPNKYSPSZHP6RPMBX` — all resolved 2026-12-09 via orchestrator ask,
recorded in issue #206 (comment 7561043703, 18:08:16Z) before the spec commit (18:26:53Z),
satisfying the issue's "recorded before the corresponding changes" acceptance line.
BD-004..BD-006 are issue-derived. No new operator decisions arose from the squad.

## Orchestrator rulings (recorded here, not operator decisions)

- **Premise conflict**: adjudicated from source evidence (bundle greps, direct stock-10.27
  runs, synthetic probes) — `adjudication.md`; R2 and both refuters were consistent with
  every ruling, no counter-evidence found.
- **Scope ruling**: the FR-006 script edits are a forced consequence of the issue's own
  WP1, not scope expansion — `release-smoke-rehearsal.yml` runs on every PR targeting dev
  (including this mission's) and its verify gate fails the job when the healthy leg fails;
  the mission cannot land with a red gate. Recorded as spec amendment; no new ask.
- **Audit-endpoint residual risk**: documented in FR-005 and carried in the PR body for
  operator visibility; the guard stays per BD-002. If npm re-retires the legacy endpoint on
  10.x, the operational response and the BD revisit are a future operator decision.

## Carried to next phase (nothing above sev3)

- **Plan** — FR-005 placement must run on fork PRs: the sonarcloud job carries an `if:`
  (ci.yml:58-60) restricting it to same-repo PRs; build-test has no `if:` and runs on
  every `pull_request` event.
- **Plan** — the consumer manifest's `pnpm:{overrides:lock.overrides}`
  (release-smoke.mjs:94-95) is load-bearing while BD-006 pins 10.27; do not "clean it up".
  Any future pnpm 11 move needs consumer-side overrides reconciled.
- **Plan/ops** — dependabot-core's handling of a packages-less workspace yaml is unverified
  read-only; the first post-merge dependabot PR is the canary.
- **Ops** — the controlled release smoke is env-gated (`MUSTER_SMOKE_ENABLED`,
  release.yml); the rehearsal gate is unconditional on PRs to dev.