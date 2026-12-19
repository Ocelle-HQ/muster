# Decision Moment `01M9RVA5SCEW9KAHYJFAKPFM6F`

- **Mission:** `recording-policy-consistency-01M9PG3K`
- **Origin flow:** `tasks`
- **Slot key:** `td-001`
- **Input key:** `td-001`
- **Status:** `resolved`
- **Created:** `2026-12-13T23:20:23.000000+00:00`
- **Resolved:** `2026-12-13T23:20:23.000000+00:00`
- **Resolved by:** `operator (Jeroen) via orchestrator ask`
- **Opened by:** `cli`
- **Other answer:** `false`

## Question

R2-12 (tasks-squad R2): WP02 and WP03 both edit `src/cli/index.ts` and `tests/cassette/crosslayer.test.ts`; `scopecheck.py` enforces regions only at file level, so either lane could stage any region of those files without a scope-check failure. Accept reviewer-level region enforcement, or strengthen the protocol?

## Options

- (a) reviewer-level region enforcement — reviewer brief diffs the two shared files against the region table; any edit outside the declared region = reject (lens rec)
- (b) strengthen the protocol — add mechanical region support to scopecheck.py (outside this mission's scope)

## Final answer

(a) reviewer-level region enforcement

## Rationale

`scopecheck.py` has no mechanical region support today (whole-path fnmatch over `owned_files` + `OC_ALLOW`); strict WP02-before-WP03 ordering already prevents concurrent clobbering; the inventory, not the ordering, is where region gaps appear. Recorded in tasks.md's shared-file protocol with an explicit "file-level only" disclaimer; no claim of mechanical support.

## Change log

- `2026-12-13T23:20:23.000000+00:00` — opened
- `2026-12-13T23:20:23.000000+00:00` — resolved (final_answer="(a) reviewer-level region enforcement")