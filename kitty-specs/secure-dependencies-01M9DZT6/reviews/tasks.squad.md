# Tasks squad record — mission secure-dependencies-01M9DZT6 (issue Ocelle-HQ/muster#206)

Post-tasks adversarial squad (R1–R6), run 2026-12-10 by the orchestrator (omp).
Targets: `kitty-specs/secure-dependencies-01M9DZT6/tasks.md` (commit `ea9e8c5`) + the three
WP prompt cards (`tasks/WP01-overrides-migration.md`, `tasks/WP02-lockfile-refresh.md`,
`tasks/WP03-ci-audit-guard.md`), against spec.md + plan.md + the issue #206 body; clone
`muster-secure-deps`, branch `feat/secure-dependencies` (cut from dev@6ac978a), HEAD `ea9e8c5`.
**Result: R6 PASS** (after one R4 → R5 loop). tasks.md + the three WP cards revised in place
(errata below); no new operator decisions. Scratch working dir: `/tmp/m38-tasks-squad/`
(brief.md, R1-L1..L4.md, R2-merged.md, R3-refute-A.md, R3-refute-B.md, R4-dispositions.md,
R5-r1.md, R5-r2.md).

## Roster and model routing (harness reality)

This harness has no Sonnet/Opus dispatch; seats map to `task` agents. Operator constraint in
force during this round: at most 4 subagents at a time (the operator raised the cap from 2
after the plan round) — R1 ran its 4 lenses and R3 its 2 refuters, all within the cap. The
verification seat (R5) ran the `reviewer-renata` profile; per-seat effort tiers were not
separately recorded for this round's dispatch (harness task default — the plan round's
merge/refute/verify seats observed `:low`/`:high`/`:high`).

| Round | Seat | Agent / model | Output |
|---|---|---|---|
| R1-L1 | feasibility & reviewability | task | `R1-L1.md` (13 findings) |
| R1-L2 | CI / supply-chain soundness | task | `R1-L2.md` (6 findings) |
| R1-L3 | blast radius & dependency graph | task | `R1-L3.md` (5 findings) |
| R1-L4 | traceability | task | `R1-L4.md` (9 findings) |
| R2 | merge & label, HEAD-verified | task | `R2-merged.md` (23 items, dedupe map) |
| R3-a | refuter — sev4-5 FIX + REJ slice | task | `R3-refute-A.md` (17 items) |
| R3-b | refuter — sev≤3 FIX slice | task | `R3-refute-B.md` (6 items) |
| R4 | fixer (errata) | orchestrator | tasks.md + WP01/02/03 revised |
| R5 | verification (anchored sweep) | task, reviewer-renata | `R5-r1.md`, `R5-r2.md` |
| R6 | gate | orchestrator | **PASS** |

## R1 — 4 lenses (within the cap of 4)

33 raw findings: L1 feasibility & reviewability (sev2×1, sev3×5, sev4×5, sev5×2) — 13;
L2 CI/supply chain (sev3×2, sev5×4) — 6; L3 blast radius (sev2×2, sev1×3) — 5;
L4 traceability (sev3×3, sev4×3, sev5×3) — 9. Every anchor re-verified against the repo at
`ea9e8c5` and the pinned pnpm 10.27.0 bundle; read-only, no repo write.

Verdicts: L3 — the WP dependency graph, lane model, merge order, shared-file protocol and fold
rules are **SAFE as written**; L2 — the plan clears the advisories end-to-end and prevents
regression; L1 — all three WPs implementable and reviewable, top cluster the WP prompt files are
not self-contained (subtask definitions live only in tasks.md, absent from every Read-first).
Convergences (R2-preserved per-lens attribution): WP03/T015 timing (L1-F4+L2-F1+L3-F2+L4-F6),
requirement_refs incomplete (L1-F6+L4-F3+L4-F5), container-release gap (L3-F1+L4-F1), offline
A/B attribution (L1-F8+L2-F2).

## R2 — merge

23 items after dedupe (33 raw findings, per-lens attribution preserved, nothing lost):
**FIX 21** (sev2×1 · sev3×5 · sev4×8 · sev5×7) · **REJ 2** (M-consumer-pm, M-matrix-external —
both sev5) · DECISION 0. Plus 3 informational CONFIRMED rows (L3's sev1 dependabot /
consumer-install / WP02-revert residuals — verified-safe, not counted as FIX). Every
load-bearing citation re-verified at `ea9e8c5` this round. No binding decision (BD-001..BD-006)
relitigated; the two either/or variants (M-timing pin-vs-fallback, M-agent blank-vs-set) each
carried an unambiguous recommendation, so neither was escalated to a DECISION.

## R3 — refuters (default-refuted)

- **Refuter A** (sev4-5 FIX + REJ slice, 17 items): **15 SURVIVE · 0 REFUTED**; both REJ
  rejections **upheld** with evidence — M-consumer-pm (pre-existing out-of-scope edge: consumer
  manifest lacks `packageManager`; CI-unaffected, action-setup stock 10.27.0; covered by carried
  item 2 / C-006) and M-matrix-external (benign repo-scoped convention; an external upstream
  issue, pnpm/pnpm#11265, cannot take a repo-scoped matrix verdict).
- **Refuter B** (sev≤3 FIX slice, 6 items): **5 SURVIVE · 1 REFUTED**. The refuted item,
  M-t005-source, fails because plan.md:148 (IC-04) states the closure-yaml source expression
  verbatim (`dirname(resolve(lockfile))`, alongside the manifest read at prepare-image.mjs:37),
  mandated by WP01's Read-first — the "unstated guess for a task:low agent" gap does not exist
  at HEAD.

Surviving FIX set = **20** (15 from R3-A + 5 from R3-B).

## R4 — errata (orchestrator)

All 20 surviving FIXes applied to tasks.md + the three WP cards (working tree): WP03 claim-order
+ merge-order pins (M-timing), completed `requirement_refs` on all three cards (M-refs), the
SC-006 container-leg closure — Operator-steps line + WP01 synthetic-closure dry run
(M-container), `agent: ""` per the README template with `model:` as the effective routing
(M-agent), self-sufficient Read-first lists citing tasks.md (+ research surfaces 6/11 for WP01)
(M-selfcontained), the T016 PR-body split to a lane-report hand-back (M-t016), the store-rule
rephrase — fill before T010's frozen install fetches fast-uri@3.1.9 (M-ab-store), verbatim A/B
commands + the green-leg byte-identity check (M-t006-verbatim), the diff tightened to the three
fast-uri hunks `:949-950`/`:2671`/`:2984` (M-t012), the two CLI-smoke commands cited at
ci.yml:46-49 (M-t011-commands), audit-step placement in build-test after the CLI smoke step,
named `Audit prod dependencies` (M-t013-position), the issue-matrix fill rule before the first
`approved` transition (M-matrix-gate), `tracker_refs: ['#206']` on all three cards
(M-tracker-refs), and the sev5 wording/contingency errata (M-yaml-shape, M-revert-wording,
M-noflags-wording, M-t011-contingency, M-bd005-paraphrase, M-smoke-enabled, M-nfr003-anchor).
**No erratum was required against spec.md, plan.md or research.md** — every surviving FIX is
tasks.md / WP-card-local (M-noflags-wording explicitly preserves the committed spec.md:47 FR-005
wording; M-bd005-paraphrase aligns WP02 *to* spec.md:11).

## R5 — verification

Anchored sweep (reviewer-renata, R5-r1): all 20 dispositions independently re-derived from the
files — R4-dispositions.md used only as a checklist, never as evidence. Result: **19 VERIFIED ·
1 PARTIAL (M-yaml-shape, sev5) · 0 REGRESSED**. The fresh sweep surfaced 2 sev2 findings:
N-1 (WP02's Read-first spec-id list did not mirror its frontmatter `requirement_refs`) and
N-2 (issue-matrix.md + tasks-phase runtime state untracked). Renata's gate lines read PASS — she
treated the mitigated, machine-verified sev5 PARTIAL as non-gating — but the literal R6 condition,
"any anchored item partial or regressed at sev4+", is met by a sev5 PARTIAL.

R6 loop, round 2: the orchestrator resolved rather than waved it through — (1) **M-yaml-shape
(completed)**: WP01's yaml-shape hard rule now carries the verbatim target `pnpm-workspace.yaml`
(fenced yaml block, byte-identical to pnpm-lock.yaml:7-10), removing the last derivation step;
(2) **N-1 (fixed)**: WP02's Read-first list completed to mirror `requirement_refs`; (3) **N-2
(commit-scope, no artifact edit)**: the untracked files join the mission commits. R5-r2 (focused
re-verify of the two fixups + regression on WP01/WP02): both **VERIFIED** — M-yaml-shape's block
is byte-identical (dedented of the list indent) and semantically equal as YAML; N-1 an exact
mirror of the frontmatter refs. Regression clean (frontmatters parse; previously-VERIFIED rows
content-unchanged); fresh sweep (WP01+WP02): None.

## R6 — gate

**PASS** (round 2). Residual above sev3: none. Anchored items partial or regressed at sev4+:
none. The tasks squad (R1–R6) is complete; tasks.md + the three WP cards are implementation-ready.

## Operator decisions

No new operator decisions arose from the tasks squad (R2: DECISION items 0). The mission's
binding decisions BD-001..BD-006 (spec.md) are unchanged; its three recorded Decision Moments
(specify flow) are DM-01M9DZTNZZB7G58QH1E1DGTBE8 (bd-001), DM-01M9DZTYW9JJMGE4XX2QF904N1
(bd-002), DM-01M9DZVB2WPNKYSPSZHP6RPMBX (bd-003).

## Orchestrator rulings (recorded here, not operator decisions)

- **R6 gate, round 1 → loop**: Renata's R5-r1 gate lines read PASS, but the literal R6 condition
  ("any anchored item partial or regressed at sev4+") is triggered by the sev5 M-yaml-shape
  PARTIAL. Ruling: resolve rather than wave it through. The orchestrator ran a tight R4 → R5 loop
  (complete the verbatim block + fix N-1) and re-verified, instead of accepting the mitigated
  -PARTIAL read.
- **N-2 commit scope**: issue-matrix.md (a planning artifact) joins the errata commit; the
  tasks-phase runtime state (status.events.jsonl, status.json) is committed separately, mirroring
  the `e5ba25e` "track runtime state" precedent, so the errata commit stays one logical change.
- **Sev5 optionality**: several sev5 FIXes were marked optional/self-correcting at R4; the
  orchestrator applied all of them — the verbatim-block completion (M-yaml-shape) was required to
  clear the R6 gate, and the rest are cheap errata that hold at HEAD.
- **Subagent cap**: the operator's cap of 4 was in force and honored (R1 4 lenses, R3 2 refuters).

## Carried to next phase (implementation) — nothing above sev3

- **M-matrix-gate (Gate-4)**: issue-matrix.md verdicts must be filled before the first WP
  `approved` transition; the CLI hard-blocks on `unknown` rows. The matrix ships with the errata
  commit (placeholder rows); the implement phase fills it.
- **M-t016 (PR-body split)**: the PR-body risk note is a `gh` write forbidden in-lane; the lane
  records it in its report and the orchestrator carries it to the PR body at landing.
- **R5-r2 observation (not a finding)**: the verbatim yaml block's base indent is the standard
  nested-fence artifact; a mis-copied form would fail T003's frozen-lockfile check (self-correcting).
- The items carried from the plan squad remain in force for the landing pass (fork-PR placement;
  the consumer-manifest `pnpm:{overrides:lock.overrides}` is load-bearing; the dependabot canary;
  the env-gated controlled smoke).

## Non-finding observations (L3, for awareness)

- L1's "build-test has six steps" was a minor miscount (there are eight, ci.yml:20-49); the
  underlying finding (M-t013-position) is unaffected.
- The `agent:` frontmatter field is activity-log provenance per spec-kitty's
  `task_metadata_validation.py`, not a dispatch target — which resolved M-agent in favor of
  "blank it; `model:` is authoritative."