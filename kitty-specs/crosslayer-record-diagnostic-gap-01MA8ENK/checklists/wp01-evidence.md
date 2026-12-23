# WP01 evidence — red-first signature, plants, suite counts

Mission `crosslayer-record-diagnostic-gap-01MA8ENK`, WP01 (issue #232), code commit `bfe3985`. Process evidence recorded per the pre-merge squad fix; the committed tree carries only the restored, green proofs.

## Red-first signature (T001→T002 red window)

Pre-fix capture: `crosslayer run <manifest> --static-only --cassette <dir> --record` printed the summary on stdout, exit 0, and empty stderr. The failing pin's signature:

    expected '' to contain 'muster: --record found no eligible cases; no exchanges were recorded'

The red window was scoped to `tests/cassette/crosslayer.test.ts`; any other failure mode was a stop (analysis-report.md R6 table, T232Rigour).

## Plant reds (SC-003, plan red-first evidence plan §2)

Three temporary plants, each reddening its named assertion, then restored:

| Plant | Mutation | Reddened assertion |
|---|---|---|
| a | reworded the `--record` help promise (`src/cli/memory-cassette.ts:30`) | consistency test's help-promise `toContain` |
| b | removed the static-only gate | consistency test's static-only stderr assertion |
| c | removed the behavioral seam call (`src/cli/index.ts:1659`) | consistency test's behavioral-leg full-string assertion |

Disposition: the plant reds are process evidence in the implement dispatch and are never committed, per plan T004 ("restore all three; the red captures are WP evidence, never committed").

## Suite counts (T005 green gate)

After `pnpm build`: 198 test files; 3513 passed / 4 skipped / 0 failed (`pnpm test`, offline vitest).