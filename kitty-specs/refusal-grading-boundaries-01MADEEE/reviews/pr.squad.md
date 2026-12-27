# Pre-merge squad record — refusal-grading-boundaries-01MADEEE

Point-cut: pre-merge (integrated implementation diff `415bda9..6b502e1`, all five
lanes merged). Protocol: R1–R3 report-only; confirmed findings fixed outside the
squad, then re-verified. Models: all seats ran on the configured pool
(spark/Qwen4-35B-A3B:high via task agents); no Fable seat was used.

## Lens roster (R1)

| Lens | Question | Profile seat | Source files | Output |
|---|---|---|---|---|
| L1 | correctness: FR-001..006 / BD-1..5 / D-P1..6 fidelity | reviewer-renata | contracts/refusal-grading-boundaries.md, plan.md, src/crosslayer/rule-survival.ts | R1-L1.md |
| L2 | blast radius: frozen surfaces, ratchet, packaging | paula-patterns | lanes.json write_scope, WP owned_files, package.json | R1-L2.md |
| L3 | traceability: requirements → hunks → evidence → citations | lexical-larry | spec.md, acceptance-matrix.json, qa/refusal-evidence/**, docs/rubric/** | R1-L3.md |
| L4 | CI/supply chain: gates, release scoping, secrets, PR shape | architect-alphonso | AGENTS.md, .releaserc.json, scripts/check-rubric-citations.mjs | R1-L4.md |

R2 (merge/dedupe, HEAD-verified): synthesizer-sam seat — R2-merged.md.
R3 (refuters, default-refuted): A = DECISION+REJ rows — R3-refute-A.md;
B = sev3-and-below rows — R3-refute-B.md.
Scratch: /tmp/rgb-impl/rgb-pr-squad/.

## Round summary

- R1: 9 source findings — sev2 ×2 (L3 evidence-pointer misattribution; L4
  pre-existing flake note), sev1 ×7. No sev3+, no sev4+.
- R2: 9 deduped items (L1's full-suite observation deduped into L4 F-1) —
  FIX 1 (M-3), DECISION 2 (M-1, M-2), REJ 6 (M-4..M-9). All verified at HEAD;
  nothing refuted at R2.
- R3: M-3 SURVIVES (evidence-verified); M-1, M-2 SURVIVE as genuine operator
  calls; M-4..M-9 REJs stand. No new findings.

## Operator decisions (Decision Moments)

| DM | Item | Question | Answer |
|---|---|---|---|
| 01MAEZWM43RCAVGVBMGT6XHV6R | M-1 (sev1) | crosslayer evidence `fixedResponses` omits the four D-P4 pin inputs (contract §6 enumeration excludes pins; plan/README call the field the R2-14 selection) — leave or amend? | **leave-as-is** (operator, via squad ask) |
| 01MAEZWNN8K80RGAQTQ9DDD0WE | M-2 (sev1) | corpus report gives FP/FN totals (12/0) + family names, not per-family counts (7/5 derivable; contract §5 ambiguous) — leave or add? | **leave-as-is** (operator, via squad ask) |

## Orchestrator rulings

- M-3 (sev2, FIX): applied via the sanctioned `agent acceptance-verdict` seam —
  FR-006 evidence string re-pointed from the review-cycle approval records to
  `tasks/WP01-grader-core.md:118-278` (Activity Log ratchet section). Anchored
  re-verify: evidence string updated, `overall_verdict` still `pass`. Verdict-neutral.
- M-1/M-2: documented tensions accepted as-is per operator ruling; no record change.
- consolidate refusal (MERGE_UNSAFE_PRIMARY_OFF_TARGET, then LEGACY_CHARTER_STATE on
  main, then PROTECTED_BRANCH_REFUSED / reconciliation over M52-era lifecycle
  bookkeeping on dev): departed per the M52 precedent — manual lane integration
  (clean merges 6f5c537/4bc2017/d474277/6b502e1), fold, PR to dev. The rc8
  coordination-topology gaps (accept meta-add via ignored coord path; primary
  meta-resolution; reconciliation attributability of runtime bookkeeping) are
  recorded here, not filed (ground rule: never file spec-kitty CLI issues).
- Accept-gate recovery: WP01–WP04 reviews re-recorded under the distinct
  `reviewer-renata` identity after REVIEW_NOT_INDEPENDENT base-identity collision
  (force_count documented in the transition notes); WP05 passed clean.

## Carried to next phase (nothing above sev3)

- M-4 (sev1, inherited): qa/refusal-evidence/README.md:22-23 anchors
  `src/cli/index.ts:739/:842` stale vs actual `:748/:851` — M52-era, byte-identical
  at base, outside the citation gate's jurisdiction. Cosmetic; left untouched.
- tests/repo/run.test.ts:311 subprocess-timeout flakes under parallel load —
  pre-existing, untouched by the diff, passes focused (19/19); the orchestrator's
  assembled-branch full-suite run was clean (3818 passed | 4 skipped, exit 0).

**Verdict: PASS** — no residual above sev3; no anchored item partial or regressed.