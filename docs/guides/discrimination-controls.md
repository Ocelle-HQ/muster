# Discrimination controls and the human summary

A discrimination control is a rigged case that must fail: a well-functioning
endpoint fails it as designed, and the harness reads that failure as evidence
that the grader can discriminate. When a control fails as designed, the case
is **held**.

## Where the count appears

The `muster skills run` and `muster a2a run` human summaries count held
controls (FR-005):

| Adapter | Summary clause | Held definition |
| --- | --- | --- |
| skills | `X/Y cases passed (N control held), Z failed` — mid-line, after the passed count | `isControl && controlDiscriminated && passed && not skipped` |
| a2a | `… skipped of N (K control held)` — appended end-of-line | `detail.controlInverted && passed` |

The clause is omitted entirely when no control is held: the zero-control
summary line is byte-identical to a run without the count (R2-10). The skills
denominator `Y` is `total - skipped`; when a held control and a skipped case
are both present, the held clause stays mid-line and the skipped suffix
follows it: `X/Y cases passed (1 control held), Z failed, S skipped`.

The count is summary-level vocabulary only — there is no `[CONTROL-HELD]`
marker in any output (BD-005).

## graderRawPassed and controlDiscriminated

Per-case control evidence stays in the report JSON and is not rendered in the
human summary:

- skills: each behavioral case result carries `isControl`, `graderRawPassed`
  (the grader's verdict before control accounting) and `controlDiscriminated`
  (`src/cli/index.ts`); a report run additionally records the
  `graderRawPassed` and `controlDiscriminated` measurements on the control
  case.
- a2a: an inverted control case carries `detail.controlInverted` and
  `detail.graderRawPassed` (`src/adapters/a2a/index.ts`).

Run either command with `--json` to read them. A held control has
`graderRawPassed: false` (the grader failed as designed) plus
`controlDiscriminated: true` (skills) or `controlInverted: true` (a2a). A
control that stops discriminating (the grader passes) fails the case in both
adapters — the count then stays at zero and the clause is omitted.

## memory-utilization: the held reason is never printed

The memory-utilization adapter's scrambled-memory control
(`src/adapters/memory-utilization/controls.ts`) computes a held reason —
"no significant lift on scrambled memory — the discrimination control holds".
That reason stays in the structured result: the human summary prints the
scrambled-control reason only when the control **fails** (`src/cli/index.ts`).
Do not expect the held wording on stdout; the `(N control held)` clause above
is skills/a2a-only.
