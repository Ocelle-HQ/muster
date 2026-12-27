# Pre-merge squad record — tool-selection-abstention-01M9ZMJB (PR-bound)

Target: integrated diff origin/dev...feat/tool-selection-abstention. Report-only rounds;
findings fixed outside the squad (M48PreFix), re-verified anchored + fresh sweep.
Severity scale: canonical ocelle playbook (sev1=nit … sev5=merge-blocking; R6 halts above
sev3). R1-R3 reports used inverted numbering; Ruling R-7 reconciles (canonical governs).

## Lens roster (R1)

| Lens | Seat | Model | Source |
|---|---|---|---|
| blast radius | M48PreR1Blast (paula-patterns) | task/high | R1-L3-blast-radius.md |
| traceability | M48PreR1Trace (lexical-larry) | task/high | R1-L4-traceability.md |
| CI / supply chain | M48PreR1CI (architect-alphonso) | task/high | R1-L2-ci-supply-chain.md |

R2 merge seat: M48PreR2 (reviewer agent, high). R3 refuter: M48PreR3 (task/high).

## Round summary (canonical severity after R-7 reconciliation)

- Merge-blocking (sev4/5): 1 — axis-blind abstain gate (F-1/R2-1/R3-confirmed): key-absent
  text-only replies passed the abstain gate unconditionally on proven capability; violated
  FR-002 / charter C-005 / SC-002. Fixed outside the squad (commit e18bf93) + deterministic
  pins; probe re-run confirms control and required-selection no-call runs now fail.
- sev2-3: F-2/R2-2 mock missing type:"function" (fixed); T-1 dangling FR-003 evidence
  citation; T-2 matrix placeholder descriptions/proof_type; T-3 FR-006..010 rows vs Ruling
  R-1; T-4 analysis-report FR table + frontmatter verdict; T-5 tasks.md Owned line
  (all fixed in 6f0cc64; R3 corrections applied: 9 matrix rows, Owned line at tasks.md:10).
- sev1 notes: R2-3 load-sensitive CLI-test timeout (pre-existing, #170); N-2 R1-L2 wording;
  N-3 home paths in runtime status files (informational, no credentials); R3 N-1 refuted
  sub-claim (live trigger unobserved — defect stands on spec violation + deterministic repro).

## Operator decisions

None new at this point-cut; design-phase DMs carry (see decisions/). Pre-merge severity
reconciliation is an orchestrator ruling (R-7), not an operator decision.

## Orchestrator rulings

- R-6: pre-merge fix (axis-scoped gate + pins + mock + artifact corrections) lands with the
  fix commit (e18bf93 fix, 6f0cc64 docs).
- R-7: canonical severity scale governs; reports' inverted numbering reconciled.

## Carried to next phase

Nothing above sev3 after the fix commit. Residual: N-3 informational (runtime status files
carry home paths; not sanitized by design).
