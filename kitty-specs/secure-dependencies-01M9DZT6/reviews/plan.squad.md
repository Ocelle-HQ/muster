# Plan squad record — mission secure-dependencies-01M9DZT6 (issue Ocelle-HQ/muster#206)

Post-plan adversarial squad (R1–R6), run 2026-12-10 by the orchestrator (omp).
Targets: `kitty-specs/secure-dependencies-01M9DZT6/plan.md` (commit `3f28508`) +
`research.md` (commit `ad7307e`), against `spec.md` (commit `2c93ec5`, post-spec-squad
revised) and the issue #206 body; clone `muster-secure-deps`, branch
`feat/secure-dependencies`, HEAD `ad7307e`, cut from dev@6ac978a. **Result: R6 PASS.**
Spec + plan + research revised in place (errata below); no new operator decisions.
Scratch working dir: `/tmp/m38-plan-squad/` (brief.md, R1-L1..L3.md, R2-merged.md,
R3-A.md, R3-B.md); plan-round probe artifacts in `/tmp/r1l1/` (full-tree drift +
manual-edit probes) and `/tmp/l1-probe/` (the s4 miniature tree).

## Roster and model routing (harness reality)

This harness has no Sonnet/Opus dispatch; seats map to `task` agents as recorded.
Operator constraint in force during this round: at most 2 subagents at a time (R1 ran
as batches of 2 + 1); the operator raised the cap to 4 after this round (the tasks round
may run up to 4 in parallel). Models as observed in the dispatch results: R2 synthesizer
`spark/Qwen4-35B-A3B:low`, R3 refuters `spark/Qwen4-35B-A3B:high`; the R1 lens models were
not separately recorded at dispatch (harness task default — the spec round's R1 ran `:low`).

| Round | Seat | Agent / model | Output |
|---|---|---|---|
| R1-L1 | feasibility & implementation realism (reviewer-renata seat) | task | `R1-L1.md` (L1-1..L1-5) |
| R1-L2 | CI / supply chain + release-path blast radius (architect-alphonso seat) | task | `R1-L2.md` (L2-1..L2-7) |
| R1-L3 | traceability & plan structure (lexical-larry seat) | task | `R1-L3.md` (L3-1..L3-5) |
| R2 | merge & label, HEAD-verified (synthesizer-sam seat) | task, spark/Qwen4-35B-A3B:low | `R2-merged.md` (12 items, 17-row dedupe map) |
| R3-a | refuter — the sev4 item + all REJ rows | task, spark/Qwen4-35B-A3B:high | `R3-A.md` |
| R3-b | refuter — remaining FIX rows (sev≤3) | task, spark/Qwen4-35B-A3B:high | `R3-B.md` |
| R4 | fixer (errata) | orchestrator | spec.md + plan.md + research.md revised |
| R5 | verification (anchored sweep) | orchestrator | results below |
| R6 | gate | orchestrator | **PASS** |

## R1 — 3 lenses (2+1 under the cap)

17 raw findings: L1 feasibility (sev4×1, sev1×4) — **FINDINGS**; L2 CI/supply chain
(sev2×3, sev1×4) — **PASS**; L3 traceability (sev2×2, sev1×3) — **PASS**. All probes ran on
the pinned pnpm 10.27.0 in synthetic trees; no repo write.

Headline (L1-1, sev4): the refresh command the plan + spec recorded as probe-verified
(`pnpm update fast-uri`) was probed on an **ajv-only miniature tree**; on the full tree it
re-resolves the entire graph and drifts **264 lockfile lines** (dev-side toolchain
transitives — rollup + 26 platform pkgs, nanoid, picomatch, postcss, source-map-js drop,
@types/estree add), violating NFR-004 (minimality) and NFR-002 (dev tree untouched). The
orchestrator independently pre-verified before R2: the edited integrity byte-matches
`pnpm view fast-uri@3.1.9 dist.integrity`; the fix is a surgical three-hunk lockfile edit
(8 changed lines); audit clean; frozen install green. Convergence: three lenses independently
caught the typecheck-enumeration error (L1-3/L2-1/L3-1) and the dangling evidence citation
(L1-2/L2-2/L3-2) — strong signal on the bookkeeping defects.

## R2 — merge

12 items after dedupe (17 findings, 17-row dedupe map, nothing lost): **FIX 8** (R2-1..R2-5,
R2-10..R2-12: sev4×1, sev2×3, sev1×4) · **REJ 4** (R2-6..R2-9, all sev1 verification records)
· DECISION 0. Every load-bearing citation re-verified at `ad7307e` this round (git state,
artifact anchors, lockfile :949-950/:2671/:2984, ci.yml:36, `pnpm view` integrity byte-match,
re-diff of the `/tmp/r1l1/` probe artifacts). R2-1's fix shape: the surgical three-hunk edit
replaces `pnpm update fast-uri`; the spec erratum must **not** rewrite the verbatim issue WP2
quote (:101) — the correction goes in an erratum note in the established `:93` blockquote
pattern, anchored at FR-003, covering both the :45 record and the quoted :101 text. No binding
decision (BD-001..BD-006) or post-spec adjudication is touched by any item.

## R3 — refuters (default-refuted)

- **Refuter A** (R2-1 + the 4 REJ rows R2-6..R2-9): R2-1 **CONFIRMED** — drift re-derived
  (264 lines, f1≡f2 byte-identical, versioned variant 256, plain install unchanged); the
  three-hunk edit is **complete** (lockfile grep: exactly three fast-uri references — nothing
  missed); integrity byte-matches a fresh `pnpm view`; ajv's `^3.0.1` admits 3.1.9; audit
  clean; frozen + plain installs green and stable on the manual tree; no violation of
  FR-002/FR-003/NFR-004/C-004/BD-003/BD-005. All 4 REJ rejections **upheld** (citations
  line-exact at HEAD); 0 revived. One non-fatal citation correction: the manual tree's
  frozen-install proof is `m2-install.log` (M2), **not** `pf-install.log` — the PF log belongs
  to the post-e drift-tree probe (its first line: "Recreating /tmp/r1l1/post-e/node_modules").
- **Refuter B** (the 7 sev≤3 FIX rows): **CONFIRMED 4** (R2-3, R2-4, R2-10, R2-12) +
  **CONFIRMED-with-amendment 3** (R2-2, R2-5, R2-11); **REFUTED 0**. Amendments: R2-2's
  transcription must include `executeCandidateScenarios` (exercised via `cucumberControl`,
  release-smoke.test.ts:150-172), not just settings/graded/evidence; R2-5's store note needs
  the same-store fill requirement + the exact probe invocation + the accurate "don't trust
  `--offline` *before* the fill" rule (surface 6 records outcomes, not flags); R2-11's
  attribution fix must also correct the parallel misattribution at research.md:108 (that
  heading attributes all five carried items to the four-bullet section).
- Evidence notes (verdict-neutral): R2-4's "IC-04 (:147-151)" citation overshoots by one line
  and mis-attributes the "copy pnpm-workspace.yaml into the closure" phrase (it lives at
  spec.md:48 + plan.md:23-24/:105) — the finding and fix target (IC-04) are unaffected.

## R4 — errata (orchestrator)

All 8 FIX items applied across the three artifacts:

1. **R2-1 (sev4)** — spec FR-003's command record replaced with the surgical three-hunk
   lockfile-edit mechanism (anchors :949-950/:2671/:2984, integrity registry-verified,
   machine-verified by `pnpm install --frozen-lockfile` + `pnpm audit --prod`) + a new
   post-plan erratum blockquote note (the verbatim WP2 quote at :101 kept, covered by the
   note); plan Summary step 2 + IC-02 Purpose/Risks rewritten; research surface 4 rewritten
   (the s4 miniature-tree probe is transfer-invalid; the full-tree 264-line deterministic
   drift; the manual-edit verification cites m2/m3-install.log + manual-audit.log, PF logs
   attached to the drift tree). plan.md:45's "only resolution change" sentence + surface-4
   citation left as-is (surface 4 rewritten in place — the citation stays valid).
2. **R2-2 (sev2)** — new research surface 10 (test-surface audit: no test pins the install
   array; `prepare` is private; the test exercises the settings/graded/emitEvidence +
   executeCandidateScenarios exports; the spawn test exits 2 before `prepare()`); plan :52 +
   :66 re-anchored to surface 10.
3. **R2-3 (sev2)** — plan :47's CI-gate enumeration corrected to `typecheck:tests / build /
   test / CLI smoke plus the new audit step` (no workflow runs bare `typecheck`; ci.yml:36 is
   the only type-check step).
4. **R2-4 (sev1)** — plan IC-04 Affected surfaces: the closure-yaml source named
   (`dirname(resolve(lockfile))`, alongside the manifest read at prepare-image.mjs:37; the
   release-source checkout carries the migrated yaml) + a record that `:50`'s removal list
   already covers `.pnpm-workspace-state-v1.json` (no double-edit).
5. **R2-5 (sev2)** — new research surface 11 (in-lane re-derivation store mechanics:
   cwd-dependent default store; the warm store lacks buffer-from@1.1.2 content; a one-time
   non-offline fill that must target the **same store**; the exact probe invocation =
   release-smoke.mjs:74's array; "don't trust `--offline` before the fill").
6. **R2-10 (sev1)** — plan IC-01 Relevant requirements += C-001 (the only unmapped constraint
   id; its substance is carried by NFR-003).
7. **R2-11 (sev1)** — plan :29-30 + research :108 carried-item attribution corrected (item 5 —
   the audit-table capture — derives from the FR-005 red-first wording added by erratum
   `2c93ec5`, not from the four-bullet carried section).
8. **R2-12 (sev1)** — spec's OQ passage restored **verbatim** from issue #206 :30-31 (R3-B
   supplied the exact text; verified byte-identical by diff); the Mission source section is now
   uniformly verbatim.

Also: the research.md "Probe artifacts" section now names the plan-round scratch
(`/tmp/r1l1/`, `/tmp/l1-probe/s4/`, `/tmp/m38-plan-squad/`) so surface 4's log references are
locatable. REJ rows R2-6..R2-9: no artifact change; rejections upheld with evidence (R3-A).

## R5 — verification

Anchored sweep at the revised HEAD: plan.md's 9 surface citations all resolve (research.md
numbers surfaces 1–11 contiguously); all 12 `pnpm update` mentions across the three artifacts
sit in disqualification / verbatim-quote / erratum contexts — no stray sanctioned
`pnpm update fast-uri` command survives; the OQ restoration is byte-identical to issue :30-31
(diff clean); the spec.md:103 verbatim WP2 quote is intact beneath the erratum note. The
applied edit regions were reviewed in the edit responses; structure intact.

## R6 — gate

**PASS.** No sev4+ item unaddressed (the one sev4, R2-1, confirmed by R3-A and errata'd);
all 8 FIX items applied and verified; all 4 REJ rejections upheld with evidence; R3's
amendments folded into the errata; nothing above sev3 carried forward.

## Operator decisions

No new operator decisions arose from the plan squad (R2: DECISION=0). BD-001..BD-006 and the
post-spec adjudications are unchanged.

## Orchestrator rulings (recorded here, not operator decisions)

- **R2-1's fix (surgical edit vs accepting the drift vs `pnpm update`)**: not an operator
  decision — a forced consequence of keeping the spec's own NFR-004 (minimality) / NFR-002
  (dev tree untouched); accepting the 264-line drift violates binding constraints, and the
  surgical edit is probe-verified. Recorded as spec + plan + research amendment; no new ask.
- **R2-12's OQ fix**: verbatim restoration chosen over summary-marking (R3-B supplied the exact
  text; the section becomes uniformly verbatim — strongest fidelity). Within the fixer's remit
  (both options were sanctioned by R2/R3).
- **plan.md:45's surface-4 citation**: no text change — surface 4 is rewritten in place, so the
  citation stays valid ("the only resolution change is `fast-uri` 3.1.2→3.1.9" is true under the
  manual edit).
- **Subagent cap**: the operator raised the cap from 2 to 4 after this round; the tasks round
  may run up to 4 lenses in parallel.

## Carried to next phase (tasks) — nothing above sev3

- **Tasks — R2-4**: the IC-04 clarifying lines (closure-yaml source + `:50` coverage) into the
  WP record so the implementer does not double-edit.
- **Tasks — R2-5**: surface 11's probe procedure (store handling) into the evidence WP;
  in-lane re-derivation must pass `--store-dir` (or run from `/home`) and use a same-store fill
  before the offline A/B leg.
- **Tasks — R2-7**: the `release-smoke.mjs:74` edit must keep the install array **shared** — the
  consumer install at :96 intentionally loses the flag too (safe: the synthesized manifest
  carries `pnpm:{overrides:lock.overrides}` and has no workspace file).
- **Tasks/landing — R2-8**: controlled-smoke mechanics — `MUSTER_SMOKE_ENABLED` must be exactly
  `"true"` (release-smoke.mjs:28) or the run fails **after** `prepare()` (reddening the
  release); the first 2.0.0 release additionally requires the `MUSTER_SMOKE_ENDPOINT` /
  `MUSTER_SMOKE_APPROVED_ORIGIN` / `MUSTER_SMOKE_MODEL` vars and the `MUSTER_SMOKE_KEY` secret.
  Operational prerequisites of SC-006 that bite at release time, not at mission-PR time.
- The four items carried from the spec squad remain in force (fork-PR placement; the
  consumer-manifest `pnpm:{overrides:lock.overrides}` is load-bearing; the dependabot canary;
  the env-gated controlled smoke) — already in the plan Summary.

## Non-finding observations (L3, for awareness)

- `meta.json` `purpose_context` still carries the corrected premise (a CLI-owned state file —
  not hand-edited per the ground rules; the correction lives in spec.md + this record).
- `site/pnpm-workspace.yaml:2-4` holds placeholder strings as `allowBuilds` values — no
  traceability impact (the plan cites surface 1's shape as precedent only; out of scope).
- The M37-precedent claims (plan.md :78/:95) are not verifiable from this clone (no M37 mission
  dir); the brief states the precedent, so the merge relied on the brief, not the clone.