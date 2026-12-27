# R6 gate — M44 post-tasks squad (recording-policy-consistency-01M9PG3K)

## Verdict: **PASS**

- R1 lenses L1-L4 (16 findings), R2 merge (15 entries: 14 FIX + 1 DECISION R2-12).
- **Ordering deviation (recorded):** the R2 fixes were applied and committed (`f78c073`) before the R3 refutation round ran — the fixer agent was cancelled mid-round (operator pause); the orchestrator completed R2-08 (issue-matrix.md) and committed. `R3-verified.md` is the apply-verification of that commit, produced before refutation.
- R3 refutation A/B: **15/15 SURVIVES, 0 REFUTED**; one new finding N-1 (sev2) — the sanctioned "separate `it` block" placement vs the reject-outside-region rule.
- R4: dispositions for all 16 rows (`R4-dispositions.md`); N-1 applied as erratum E-1 (region-table WP02 crosslayer row extended, content-keyed); R2-12 DECISION → operator **(a)** reviewer-level region enforcement, recorded as TD-001 (DM `01M9RVA5SCEW9KAHYJFAKPFM6F`, origin flow `tasks`). Commit `d85b4ba`.
- R5 anchored verification at `d85b4ba`: **16/16 VERIFIED**, 0 new sev2+ findings (4 candidates examined and dismissed below threshold; documented in `R5-r1.md`).

**Gate criteria**: residual above sev3 after fixes = none (max sev2, all resolved). Anchored items partial/regressed at sev4+ = none. → **PASS**.

## Do-not-propagate carried forward

- R2 merge round's 11 do-not-propagate items (L3 REJ-1/2/3, heartbeat NE-3 survivor, per-surface cli help pins, cross-mission verifications, L4 sound-area answers).
- plan.md:143 keeps the pre-R2 probe wording (label-level; plan is the frozen artifact; the ledger scoped R2-06 to the tasks side).
- Commit `8aed416` subject says handle `…01M9PG3J`, directory is `…01M9PG3K` — history-fold wart.
- issue-matrix.md lacks a trailing newline (cosmetic).
- "R2-01 pattern" cross-reference in WP03 reuses the plan-round ledger's pattern name (pre-existing ledger wording, applied faithfully).