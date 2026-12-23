# Phase 0 probes — red-first evidence (WP01, T001)

Mission `tool-selection-abstention-01M9ZMJB`, WP01. Lane worktree
`.worktrees/tool-selection-abstention-01M9ZMJB-lane-a`, lane branch
`kitty/mission-tool-selection-abstention-01M9ZMJB-lane-a` (base `4fa1f8a`,
mission branch state; selection.ts error string at `:455` and
`BODY_EXCERPT_CHARS` at `:227` present as the spec's D1 describes — stop
condition not tripped).

## P1 — red-first defect proof (deterministic tests WITHOUT the fix)

Command (new pins appended to `tests/tools/unit/selection.test.ts`, no
production edit yet):

```
pnpm vitest run tests/tools/unit/selection.test.ts
```

Result: **22 failed | 35 passed (57)** — full output
`/tmp/ocelle-scratch/m48-wp01-p1-red.txt`. Failure signatures, per the plan's
Phase 0 list:

- (i) valid text-only abstention (no `tool_calls` key, nonblank content) on the
  abstain axis: `AssertionError: expected false to be true` — the run errored
  today with `"endpoint does not support tool-calling: tool_calls key absent
  in response"` (QA-006 conflation; stop condition checked: the test DOES
  error today, branch has not moved under D1).
- (ii) malformed present-key shapes (`tool_calls:[null]`, `[{function:null}]`,
  non-object entry, `type:"custom"`, non-string `function.name`, non-array
  `tool_calls`): `expected true to be false` — they passed abstention silently
  today (E-1, X-01). Envelope shapes carried today's retired reason string
  (`expected 'endpoint does not support tool-callin…' to be 'tool-selection
  reply is malformed: en…'`). Blank-content shapes: silent pass or retired
  reason, as expected.
- (iii) `finish_reason:"stop"` on a selection / `finish_reason:"tool_calls"` on
  an abstention: `expected true to be false` — no finish check exists today.
- Probe-path pins: fetch-count and reason assertions failed as designed
  (`expected "vi.fn()" to be called 2 times, but got 1 times`;
  `expected 'endpoint does not support tool-callin…' to be 'tool-calling
  capability unproven'`; budget-error test `promise resolved … instead of
  rejecting` — no probe existed).

The 35 passing include all 33 pre-existing tests (unchanged behavior pinned)
plus 2 new green-green pins for preserved behavior (`tool_calls:null` +
nonblank content grades as valid abstention today and after; a matching
supplied `finish_reason` passes today and after).

## P2 — allowance pin mechanics (only the `request-plan.ts` bounds change)

Command (after `request-plan.ts:237` → `bounds(runs, runs + scenarioCount)`,
pin not yet updated):

```
pnpm vitest run tests/integration/request-plan.test.ts
```

Result: **1 failed | 20 passed (21)** — full output
`/tmp/ocelle-scratch/m48-wp01-p2-red.txt`. Exactly the `:247` pin failed:

```
AssertionError: expected { min: 6, max: 8 } to deeply equal { min: 6, max: 6 }
  at tests/integration/request-plan.test.ts:247
```

No other pin failed — stop condition not tripped; the allowance shape stands.

## Post-fix confirmation (green phase)

- `pnpm vitest run tests/tools/unit/selection.test.ts` → 57/57 after the
  fix plus a test-side fetch-arithmetic correction (2-run no-re-probe cases
  consume runs + 1 fetches: run 1 + probe + run 2; the plan's "fetch count 2"
  unproven-path pin is the 1-run case).
- WP Verification suite (7 files incl. re-verify-only
  `request-budget.test.ts` and `client-tools.test.ts`, both unedited):
  **7 files, 145 tests passed** (`/tmp/ocelle-scratch/m48-wp01-verification.txt`).
- `pnpm build` (tsc strict — catches the removed `BODY_EXCERPT_CHARS`) and
  `pnpm typecheck:tests`: clean.