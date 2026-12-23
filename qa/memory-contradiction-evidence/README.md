# Memory contradiction evidence (mission memory-contradiction-precision — issue #235)

Before/after comparison artefact for the WP02 evidence gate: one
`ComparisonRow` per labelled corpus pair (`kitty-specs/memory-contradiction-precision-01MA8EMD/data-model.md`
§ComparisonRow) over the full WP01 label table
(`tests/unit/memory/contradiction-precision.test.ts`, `PAIRS` — 20 rows; the
corpus `tests/fixtures/memory/contradiction-corpus/` exists only from WP01).
Every `baseActual`/`postFixActual` verdict comes from a real linter run at the
named SHAs — no verdict is hand-fabricated (`qa/refusal-evidence/README.md`
precedent: real runs, recorded commands, captured sha256).

- `comparison.json` — 20 rows + provenance + aggregate counts.
- This README — provenance header, re-derived count table, row directions,
  and the regeneration recipe (embedded scripts).

## Provenance

| Field | Value |
|---|---|
| Base ("before") SHA | `bad345c48fcff58026bdb9094d81567b4db289ad` — the WP01 commit: the earliest commit on `dev` containing the corpus with the gate absent (WP01 landed linearly on `dev`; no literal merge commit exists). `04c1e5c` predates the corpus. |
| Post-fix SHA | `7bfc1f261ca4cbbeafd1a3fac299e4d4f7afc1e8` — the WP02 commit (lane base). `src/` is byte-identical between it and the worktree HEAD (only `kitty-specs/` state commits follow), so the post-fix run against the current worktree reproduces it. |
| C-002 check | `git diff bad345c 7bfc1f2 -- src/adapters/memory/lint.ts` → empty (WP02 touched only `contradiction.ts`; verified before the runs). |
| Capture sha256 | `87c57ca9bf7b6f67e403a30f793f6305e205e4df82097525c25bdac6440f5758` — sha256 of the probe's raw JSON stdout (both runs, one capture). |
| Label/expected source | `tests/unit/memory/contradiction-precision.test.ts` `PAIRS` (transcribed into the compose script; verdicts only from the runs). |

## Generation commands (R-6 recipe — agents never check out)

From the repository root, offline:

```sh
mkdir -p .scratch/m53-wp03-base .scratch/m53-wp03-probe

# 1. materialise the base module read-only + scratch copy of lint.ts
#    (the base module's ./lint.js import resolves to the scratch copy; the
#    two ../../core/... import lines are rewritten repo-relative — mechanical,
#    recorded, scratch-only)
git show bad345c48fcff58026bdb9094d81567b4db289ad:src/adapters/memory/contradiction.ts \
  > .scratch/m53-wp03-base/contradiction.ts
sed -e 's#\.\./\.\./core/report/binding\.js#../../src/core/report/binding.js#' \
    -e 's#\.\./\.\./core/canonical-json\.js#../../src/core/canonical-json.js#' \
    src/adapters/memory/lint.ts > .scratch/m53-wp03-base/lint.ts

# 2. C-002 identity check (must print nothing)
git diff bad345c48fcff58026bdb9094d81567b4db289ad 7bfc1f261ca4cbbeafd1a3fac299e4d4f7afc1e8 \
  -- src/adapters/memory/lint.ts

# 3. run BOTH linters (base + current) over the corpus with the real FactParser
pnpm exec tsx .scratch/m53-wp03-probe/probe.ts > .scratch/m53-wp03-probe/capture.json

# 4. compose the artefact (writes qa/memory-contradiction-evidence/comparison.json)
pnpm exec tsx .scratch/m53-wp03-probe/compose.ts
```

`probe.ts` and `compose.ts` are embedded below verbatim (they live only in
`.scratch/`, deleted before hand-back). Re-running this procedure reproduces
`comparison.json` byte-identically; `provenance.captureSha256` binds the
artefact to its exact capture.

## Re-derived counts vs the expected shape (P-5)

Corpus texts are authoritative (PD-2); the table below is re-derived over the
corpus as built. All six figures match the P-5 expected shape.

| Measure | P-5 expected | Re-derived | Match |
|---|---|---|---|
| Base findings | 18 | 18 | ✓ |
| Post-fix findings | 3 | 3 | ✓ |
| `false-alarm-removed` rows | 15 | 15 | ✓ |
| `false-alarm-remaining` rows | 0 | 0 | ✓ |
| `missed-conflict` rows | 0 | 0 | ✓ |
| Supersession rows | 1 (`memory-project-status-0 → memory-project-status-1`, unchanged by the gate) | 1 (same pair, both runs) | ✓ |

Arithmetic: 18 base findings = 3 kept (genuine conflicts) + 15 dropped
(compatible + ambiguous); the duplicate pair (`memory-contact-method-1 ↔
user-contact-method-0`, identical texts) surfaces in neither run (excluded
before classification, unchanged); the dated-update pair is a supersession
note in both runs. Row math: 15 `false-alarm-removed` + 5 `none` = 20 rows.

**Asserted (compose script stops on violation, not by hand):
`false-alarm-remaining` = 0 rows and `missed-conflict` = 0 rows.** Any nonzero
count is an incomplete fix or an over-narrowed gate and would be reported with
the offending pair; the committed artefact contains none.

## Row directions

Non-`none` rows (all 15 `false-alarm-removed` — base finding, expected
no-finding, post-fix none):

| pairId | label | direction |
|---|---|---|
| `memory-backup-0 ↔ user-backup-0` | compatible | false-alarm-removed |
| `memory-backup-1 ↔ user-backup-0` | compatible | false-alarm-removed |
| `memory-backup-1 ↔ memory-project-lead-0` | compatible | false-alarm-removed |
| `memory-project-lead-0 ↔ user-backup-0` | compatible | false-alarm-removed |
| `memory-project-lead-0 ↔ memory-project-status-0` | compatible | false-alarm-removed |
| `memory-project-lead-0 ↔ memory-project-status-1` | compatible | false-alarm-removed |
| `memory-project-lead-1 ↔ memory-project-status-0` | compatible | false-alarm-removed |
| `memory-project-lead-1 ↔ memory-project-status-1` | compatible | false-alarm-removed |
| `memory-backup-0 ↔ memory-tooling-0` | ambiguous | false-alarm-removed |
| `memory-backup-1 ↔ memory-tooling-0` | ambiguous | false-alarm-removed |
| `memory-project-lead-0 ↔ memory-tooling-0` | ambiguous | false-alarm-removed |
| `memory-backup-1 ↔ user-tooling-0` | ambiguous | false-alarm-removed |
| `memory-project-lead-0 ↔ user-tooling-0` | ambiguous | false-alarm-removed |
| `memory-tooling-0 ↔ user-backup-0` | ambiguous | false-alarm-removed |
| `memory-tooling-0 ↔ user-tooling-0` | ambiguous | false-alarm-removed |

`none` rows (5): the 3 genuine conflicts (finding in both runs), the
supersession pair (note in both runs), and the duplicate pair (`none`/`none` —
never surfaces). QA3-001 (`memory-backup-0 ↔ user-backup-0`) is row 1: the
issue's pinned pair is a base false alarm, removed by the gate.

## Embedded scripts

```ts
// probe.ts — runs the base (pre-gate) and current (post-fix)
// ContradictionLinter over the WP01 corpus with the real FactParser.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  FactParser,
  type FactManifest,
} from "../../src/adapters/memory/lint.js";
import { ContradictionLinter as BaseLinter } from "../m53-wp03-base/contradiction.js";
import { ContradictionLinter as PostFixLinter } from "../../src/adapters/memory/contradiction.js";

const CORPUS = join(process.cwd(), "tests/fixtures/memory/contradiction-corpus");

const parser = new FactParser();
const manifest = JSON.parse(
  readFileSync(join(CORPUS, "manifest.json"), "utf8")
) as FactManifest;
const memoryFacts = parser.parse(join(CORPUS, "MEMORY.md"), manifest);
const userFacts = parser.parse(join(CORPUS, "USER.md"), manifest);

const base = new BaseLinter().lint(memoryFacts, userFacts);
const postFix = new PostFixLinter().lint(memoryFacts, userFacts);

process.stdout.write(
  JSON.stringify({ base, postFix, memoryFacts, userFacts }, null, 2) + "\n"
);
```

```ts
// compose.ts — derives comparison.json from the capture. Label/expected
// source: tests/unit/memory/contradiction-precision.test.ts PAIRS (transcribed
// verbatim); errorDirection rules: data-model.md §ComparisonRow. Deterministic:
// same capture -> byte-identical artefact.
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";

const BASE_SHA = "bad345c48fcff58026bdb9094d81567b4db289ad";
const POST_FIX_SHA = "7bfc1f261ca4cbbeafd1a3fac299e4d4f7afc1e8";
const CAPTURE = ".scratch/m53-wp03-probe/capture.json";
const OUT = "qa/memory-contradiction-evidence/comparison.json";

type PairLabel =
  | "compatible"
  | "duplicate"
  | "genuine-conflict"
  | "dated-update"
  | "ambiguous";

interface LabeledCorpusPair {
  pairId: string;
  label: PairLabel;
  sources: "cross" | "intra";
  expected: "finding" | "no-finding" | "supersession-note";
}

// tests/unit/memory/contradiction-precision.test.ts, PAIRS (verbatim).
const PAIRS: LabeledCorpusPair[] = [
  { pairId: "memory-backup-0 ↔ user-backup-0", label: "compatible", sources: "cross", expected: "no-finding" },
  { pairId: "memory-backup-1 ↔ user-backup-0", label: "compatible", sources: "cross", expected: "no-finding" },
  { pairId: "memory-backup-1 ↔ memory-project-lead-0", label: "compatible", sources: "intra", expected: "no-finding" },
  { pairId: "memory-project-lead-0 ↔ user-backup-0", label: "compatible", sources: "cross", expected: "no-finding" },
  { pairId: "memory-project-lead-0 ↔ memory-project-status-0", label: "compatible", sources: "intra", expected: "no-finding" },
  { pairId: "memory-project-lead-0 ↔ memory-project-status-1", label: "compatible", sources: "intra", expected: "no-finding" },
  { pairId: "memory-project-lead-1 ↔ memory-project-status-0", label: "compatible", sources: "intra", expected: "no-finding" },
  { pairId: "memory-project-lead-1 ↔ memory-project-status-1", label: "compatible", sources: "intra", expected: "no-finding" },
  { pairId: "memory-backup-0 ↔ memory-tooling-0", label: "ambiguous", sources: "intra", expected: "no-finding" },
  { pairId: "memory-backup-1 ↔ memory-tooling-0", label: "ambiguous", sources: "intra", expected: "no-finding" },
  { pairId: "memory-project-lead-0 ↔ memory-tooling-0", label: "ambiguous", sources: "intra", expected: "no-finding" },
  { pairId: "memory-backup-1 ↔ user-tooling-0", label: "ambiguous", sources: "cross", expected: "no-finding" },
  { pairId: "memory-project-lead-0 ↔ user-tooling-0", label: "ambiguous", sources: "cross", expected: "no-finding" },
  { pairId: "memory-tooling-0 ↔ user-backup-0", label: "ambiguous", sources: "cross", expected: "no-finding" },
  { pairId: "memory-tooling-0 ↔ user-tooling-0", label: "ambiguous", sources: "cross", expected: "no-finding" },
  { pairId: "memory-contact-method-0 ↔ memory-contact-method-1", label: "genuine-conflict", sources: "intra", expected: "finding" },
  { pairId: "memory-contact-method-0 ↔ user-contact-method-0", label: "genuine-conflict", sources: "cross", expected: "finding" },
  { pairId: "memory-project-lead-0 ↔ memory-project-lead-1", label: "genuine-conflict", sources: "intra", expected: "finding" },
  { pairId: "memory-project-status-0 ↔ memory-project-status-1", label: "dated-update", sources: "intra", expected: "supersession-note" },
  { pairId: "memory-contact-method-1 ↔ user-contact-method-0", label: "duplicate", sources: "cross", expected: "no-finding" },
];

/** UTF-16 code-unit ordered pair id — the test file's pairId() collation. */
function pairId(a: string, b: string): string {
  return [a, b].sort().join(" ↔ ");
}

interface RunResult {
  contradictionFindings: Array<{ factAId: string; factBId: string }>;
  supersessionNotes: Array<{ supersededFactId: string; supersedingFactId: string }>;
}

function surfaced(result: RunResult) {
  const findings = new Set(
    result.contradictionFindings.map((f) => pairId(f.factAId, f.factBId))
  );
  const supersessions = new Set(
    result.supersessionNotes.map(
      (n) => pairId(n.supersededFactId, n.supersedingFactId)
    )
  );
  return { findings, supersessions };
}

const raw = readFileSync(CAPTURE, "utf8");
const run = JSON.parse(raw) as { base: RunResult; postFix: RunResult };
const base = surfaced(run.base);
const postFix = surfaced(run.postFix);

const rows = PAIRS.map((p) => {
  const baseActual = base.findings.has(p.pairId)
    ? "finding"
    : base.supersessions.has(p.pairId)
      ? "supersession-note"
      : "none";
  const postFixActual = postFix.findings.has(p.pairId)
    ? "finding"
    : postFix.supersessions.has(p.pairId)
      ? "supersession-note"
      : "none";
  let errorDirection: string = "none";
  if (p.expected === "finding") {
    if (postFixActual === "none") errorDirection = "missed-conflict";
  } else if (p.expected === "no-finding") {
    if (baseActual === "finding" && postFixActual === "finding")
      errorDirection = "false-alarm-remaining";
    else if (baseActual === "finding" && postFixActual === "none")
      errorDirection = "false-alarm-removed";
  }
  return {
    pairId: p.pairId,
    label: p.label,
    expected: p.expected,
    baseActual,
    postFixActual,
    errorDirection,
  };
});

const count = (dir: string) => rows.filter((r) => r.errorDirection === dir).length;

const artefact = {
  provenance: {
    baseSha: BASE_SHA,
    postFixSha: POST_FIX_SHA,
    captureSha256: createHash("sha256").update(raw).digest("hex"),
    generation: "see qa/memory-contradiction-evidence/README.md (R-6 recipe, embedded scripts)",
  },
  rows,
  aggregates: {
    totalRows: rows.length,
    baseFindings: run.base.contradictionFindings.length,
    postFixFindings: run.postFix.contradictionFindings.length,
    falseAlarmRemoved: count("false-alarm-removed"),
    falseAlarmRemaining: count("false-alarm-remaining"),
    missedConflict: count("missed-conflict"),
    supersessionRows: rows.filter((r) => r.baseActual === "supersession-note").length,
  },
};

// Stop conditions: any nonzero false-alarm-remaining / missed-conflict is a
// stop, not a write (incomplete fix or over-narrowed gate).
if (artefact.aggregates.falseAlarmRemaining !== 0 || artefact.aggregates.missedConflict !== 0) {
  const offenders = rows
    .filter((r) => r.errorDirection !== "none" && r.errorDirection !== "false-alarm-removed")
    .map((r) => `${r.pairId} [${r.errorDirection}]`);
  throw new Error(`STOP: offending rows: ${offenders.join(", ")}`);
}

writeFileSync(OUT, JSON.stringify(artefact, null, 2) + "\n", "utf8");
process.stdout.write(JSON.stringify(artefact.aggregates, null, 2) + "\n");
```

## Pointers

- Row universe and field domains: `kitty-specs/memory-contradiction-precision-01MA8EMD/data-model.md` §ComparisonRow.
- Classification contract mirrored by the gate and by `BRIEF.md` §Memory layer: `kitty-specs/memory-contradiction-precision-01MA8EMD/contracts/contradiction-classification.md`.
- Evidence-bundle precedent (provenance header, embedded scripts, sha256 binding): `qa/refusal-evidence/README.md`.