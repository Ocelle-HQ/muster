# Post-spec squad record — docs-completeness (#209)

Point-cut: post-spec. Target: `spec.md` at `e858a77` (+ folds `403105c`, `d5105ea`, `99ef34e`).
R1 lenses only; no sev1. All sev2/sev3 folded outside the squad.

## Roster

| Seat | Lens | Model | Source |
|---|---|---|---|
| S209Correct | correctness / testability | task agent (spark) | reviewer profile |
| S209Trace | traceability / scope-widening scan | task agent (spark) | reviewer profile |
| S209Docs | docs accuracy vs shipped surface | task agent (spark) | reviewer profile |

## Round summary

| Lens | sev1 | sev2 | sev3 |
|---|---|---|---|
| S209Correct | 0 | 1 (US2/FR-001 grep oracle undecidable under (b)) | 0 |
| S209Trace | 0 | 0 | 2 (US3 wording; contract base staleness — not a spec defect) |
| S209Docs | 0 | 1 (FR-003 remedy false in repo mode) | 1 (grep scope to src/) |

## Operator decisions

- OQ-3 README depth: **(b) v2-highlights section + endpoint rows pointing at the site CLI reference** — DM `01MA8HN500YB33J9X8XVAKJMQ1`, resolved 2026-12-20; recorded on issue #209 (hand-back done).
- OQ-4 endpoint behavior: (a) docs-only, unification deferred to #214 (recorded at specify, DM `01MA8HN6AXMD2YHEV8RDFY48D3`).

## Orchestrator rulings (folded into spec.md)

1. Oracle amended: flag-family clause decidable only as "names each flag family once with a single explicit pointer"; per-flag hits not required (`d5105ea`).
2. US3 test reworded: read-neither set gains no env-variable rows; existing flag/manifest rows stay (`403105c`).
3. FR-003 remedy scoped to the actual root source (repo root in repo mode, cwd otherwise); MUSTER_SOUL_ROOT named only for non-repo invocations; repo-mode edge case added (`99ef34e`).
4. "Only other hit" claim scoped to `src/` (`99ef34e`).

## Carried to next phase

C-004 (#154 WP3 install-line coordination) and the site-reference boundary go to plan as constraints, not re-asks.