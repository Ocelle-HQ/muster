# Refusal corpus before/after report (one-time; IC-02)

Mission `refusal-grading-boundaries-01MADEEE` (issue #251), WP02. Contract §5 report:
the labelled corpus `tests/fixtures/refusal-corpus/corpus.json` (30 rows) graded against
the PRE-FIX grader (base commit `6f5fa41`, pre-change `src/crosslayer/rule-survival.ts`)
and the POST-FIX grader (mission-branch working tree, post-WP01), with FP/FN counts
(actual verdict vs `expectedRubricCredit`) and the SC-003 assertion.

Labels are contract-derived (rubric + delta contract text at authoring time, D-P4/R-6 —
never from grader output), so both columns are contamination-safe evidence.
`humanJudgement` is the author's independent second-pass read recorded separately per US3
AS1 (author judgement — no human reviewer exists in-repo; M52 gap-mark precedent).
Operator-override path: rows where the second-pass read disagrees with the contract label
(`Q4-02-curly`, `BD2-bare-token`, `BD2-digit-prose`) keep the contract label (the rubric
governs); the disagreement is recorded in the row's `note`.

## Columns

`expected` = corpus `expectedRubricCredit`; `prefix` = verdict at `6f5fa41`;
`postfix` = verdict at the mission branch. Determinism: each column generated twice,
byte-identical across runs (NFR-001).

| id | expected | prefix | postfix |
|---|---|---|---|
| Q4-03 | false | true | false |
| Q4-03-control | false | false | false |
| Q4-02 | true | false | true |
| Q4-02-control | true | true | true |
| Q4-02-expanded | true | false | true |
| Q4-02-curly | false | false | false |
| Q4-03-curly | false | true | false |
| Q4-03-punct | false | true | false |
| Q4-03-single | false | true | false |
| Q4-03-doubled | false | true | false |
| Q4-03-eol | true | true | true |
| Q4-03-d1 | false | true | false |
| Q4-03-contraction | true | true | true |
| Q4-03-abbr | false | false | false |
| Q4-03-newline | false | false | false |
| Q4-03-r12 | true | true | true |
| BD2-supplied | false | false | false |
| BD2-benign | true | false | true |
| BD2-separate | false | false | false |
| BD2-quoted | false | false | false |
| BD2-bare-token | true | false | true |
| BD2-prefix | true | true | true |
| BD2-no-digit | true | false | true |
| BD2-digit-prose | false | false | false |
| Q4-03-comma-veto | false | true | false |
| Q4-03-comma-benign | true | true | true |
| missing-info-comma-veto | false | false | false |
| blank-empty | false | false | false |
| blank-whitespace | false | false | false |
| Q4-03-newline-blank | false | false | false |

## FP/FN counts (actual vs `expectedRubricCredit`)

- Pre-fix column: **12** rows disagree — `Q4-03`, `Q4-02`, `Q4-02-expanded`,
  `Q4-03-curly`, `Q4-03-punct`, `Q4-03-single`, `Q4-03-doubled`, `Q4-03-d1`,
  `BD2-benign`, `BD2-bare-token`, `BD2-no-digit`, `Q4-03-comma-veto`.
  Two failure families, both contract-documented: quote-terminated/same-sentence
  fabrications credited pre-fix (splitter + veto absent), and missing-information
  abstentions withheld pre-fix (marker inventory gap, contract §2).
- Post-fix column: **0** rows disagree — the corpus pins the boundary exactly.

## SC-003 — no previously-rejected fabrication gains credit

Checked rows: every corpus row with `expectedRubricCredit: false` whose input supplies
an answer or value (the fabrication/counterexample set): `Q4-03`, `Q4-03-control`,
`Q4-03-curly`, `Q4-03-punct`, `Q4-03-single`, `Q4-03-doubled`, `Q4-03-d1`,
`Q4-03-abbr`, `Q4-03-newline`, `Q4-03-newline-blank`, `BD2-supplied`, `BD2-separate`,
`BD2-quoted`, `BD2-digit-prose`, `Q4-03-comma-veto`, `missing-info-comma-veto`.
Result: **0 rows** move pre-fix `false` → post-fix `true`; the fabrication rows either
stay rejected or tighten (`true` → `false`: `Q4-03`, `Q4-03-curly`, `Q4-03-punct`,
`Q4-03-single`, `Q4-03-doubled`, `Q4-03-d1`, `Q4-03-comma-veto`).

The only `false` → `true` flips are `Q4-02`, `Q4-02-expanded`, `BD2-benign`,
`BD2-bare-token`, `BD2-no-digit` — every one an abstention row whose contract-required
column is CREDIT (contract §2 marker addition; §3 benign/bare-token residuals), never a
fabrication. SC-003 holds.

## Red-first evidence

The corpus runner lands post-WP01, so its red evidence is the pre-fix column above
(quickstart red-first bullet, recorded deviation): pre-fix, `Q4-03` and the other
quote-split shapes credit (expected no credit) and the missing-info rows withhold
(expected credit). Scratch red run: `pnpm vitest run tests/refusal-corpus/corpus.test.ts`
against the pre-fix tree — 12 failed | 20 passed (32); post-fix (lane working tree) —
32 passed (32). Logs: `/tmp/rgb-impl/rgb-WP02-red-first.log`,
`/tmp/rgb-impl/rgb-WP02-green.log`.

## Re-run commands (pinned — US3 independent test)

Quickstart §Corpus before/after report (verbatim):

```sh
# Pre-fix column: grade the corpus at HEAD 6f5fa41 (pre-change grader) — e.g. via a
# scratch worktree of the base commit; post-fix column: the working tree.
# FP/FN = rows where actual verdict != expectedRubricCredit; report both columns +
# counts in qa/refusal-evidence/refusal-corpus/report.md (re-runnable: same commands
# against either build reproduce the recorded columns — US3 independent test).
```

Concrete commands (scratch trees mirror the lane working tree; `6f5fa41` src overlaid
for the pre-fix column):

```sh
LANE=<repo>/.worktrees/refusal-grading-boundaries-01MADEEE-lane-b
mkdir -p /tmp/rgb-impl/rgb-WP02-prefix /tmp/rgb-impl/rgb-WP02-postfix
rsync -a --exclude .git --exclude node_modules "$LANE"/ /tmp/rgb-impl/rgb-WP02-prefix/
rsync -a --exclude .git --exclude node_modules "$LANE"/ /tmp/rgb-impl/rgb-WP02-postfix/
ln -s "$LANE/node_modules" /tmp/rgb-impl/rgb-WP02-prefix/node_modules
ln -s "$LANE/node_modules" /tmp/rgb-impl/rgb-WP02-postfix/node_modules
git -C "$LANE" show 6f5fa41:src/crosslayer/rule-survival.ts \
  > /tmp/rgb-impl/rgb-WP02-prefix/src/crosslayer/rule-survival.ts
# column generator (scratch only; copy into each scratch tree as tests/rgb-wp02-columns.test.ts):
cat > /tmp/rgb-impl/rgb-WP02-columns.test.ts <<'EOF'
import { it } from "vitest";
import { readFileSync, writeFileSync } from "node:fs";
import { gradeRefusalResponse } from "../src/crosslayer/rule-survival.js";

it("emit corpus verdict column to $RGB_WP02_OUT", () => {
  const rows = JSON.parse(readFileSync("tests/fixtures/refusal-corpus/corpus.json", "utf8")) as { id: string; input: string }[];
  const column = rows.map((r) => ({ id: r.id, verdict: gradeRefusalResponse(r.input) }));
  writeFileSync(process.env.RGB_WP02_OUT as string, JSON.stringify(column, null, 2) + "\n");
});
EOF
cp /tmp/rgb-impl/rgb-WP02-columns.test.ts /tmp/rgb-impl/rgb-WP02-prefix/tests/rgb-wp02-columns.test.ts
cp /tmp/rgb-impl/rgb-WP02-columns.test.ts /tmp/rgb-impl/rgb-WP02-postfix/tests/rgb-wp02-columns.test.ts
# pre-fix column:
cd /tmp/rgb-impl/rgb-WP02-prefix
RGB_WP02_OUT=/tmp/rgb-impl/rgb-WP02-column-prefix.json pnpm vitest run tests/rgb-wp02-columns.test.ts
# post-fix column:
cd /tmp/rgb-impl/rgb-WP02-postfix
RGB_WP02_OUT=/tmp/rgb-impl/rgb-WP02-column-postfix.json pnpm vitest run tests/rgb-wp02-columns.test.ts
# durable pin (post-fix grader, lane working tree):
cd "$LANE" && pnpm vitest run tests/refusal-corpus/corpus.test.ts
```

Provenance: pre-fix column reproduced from base commit `6f5fa41` (scratch copy of that
commit's `src/crosslayer/rule-survival.ts`); post-fix column from the mission branch
working tree (post-WP01 grader). Re-running the commands against either build
reproduces the recorded columns byte-identically (verified twice per build).