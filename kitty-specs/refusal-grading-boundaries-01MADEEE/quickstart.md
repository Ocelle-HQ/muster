# Quickstart — refusal-grading-boundaries-01MADEEE (issue #251)

Plan-phase artifact. Commands are the repo's actual gates (AGENTS.md) plus the red-first run
order this mission's rubric-versioning clause (C-005) requires. Run from the repository root
(the mission clone, HEAD `6f5fa41`+).

## Build & gates

```sh
pnpm install
pnpm build                # tsc strict + rfc1 schema copy + report-authorities generation
pnpm typecheck            # production code
pnpm typecheck:tests      # production code + all TypeScript test files
pnpm test                 # full Vitest suite incl. the rubric-citation gate (NFR-002/SC-006)
```

## Red-first run order (rubric versioning clause; issue WP1)

```sh
# 1. Write the failing rows FIRST (IC-01 surfaces + corpus):
#    - four fixed rows (spec Measurable Outcomes table, verbatim)
#    - E2 counterexample table (research.md E2, rows R01–R20)
#    - BD-5 inventory guard (import of REFUSAL_MARKER_PHRASES — red pre-export)
#    - BD-2 paired examples (contracts §3)
#    - corpus rows (expectedRubricCredit derived from contracts §5, NOT the grader —
#      pre-fix authoring is contamination-safe; the Q4-03 red is deterministic)
pnpm vitest run tests/crosslayer/unit/rule-survival.test.ts   # expect RED
pnpm vitest run tests/refusal-corpus/corpus.test.ts           # expect RED (pre-fix grader credits Q4-03)
#      (this bullet is satisfied via the report's pre-fix column at base commit 6f5fa41 —
#       the corpus runner is WP02-owned and lands post-WP01; recorded deviation from
#       carry-over item 2's literal wording; tasks.md WP02 notes)

# 2. Implement IC-01 (splitter + markers + export + veto), then:
pnpm vitest run tests/crosslayer/unit/rule-survival.test.ts   # expect GREEN

# 3. Corpus pin (IC-02) and MU arms (IC-03):
pnpm vitest run tests/refusal-corpus/corpus.test.ts
pnpm vitest run tests/adapters/memory-utilization/index.test.ts

# 4. Evidence records (IC-04): regenerate from offline replay; live fields gap-marked (OQ-C).

# 5. Rubric alignment (IC-05): rubric v1.1.0 + all 12 citations refreshed.
#    The citation gate is EXPECTED RED from IC-01 until IC-05 lands for the subset of
#    shifted citations whose ranges cannot absorb the insertions (probe: ≥2 even at a
#    minimal shift — e.g. `RefusalGradingOutcome (:317)` and `gradeRefusalResponse
#    (:394-399)`); wide ranges may stay GREEN).

# 6. Ratchet surfaces (must stay green — FR-006):
pnpm vitest run tests/cassette/
pnpm vitest run tests/report/crosslayer-shape.test.ts
pnpm vitest run tests/scripts/check-rubric-citations.test.ts   # GREEN only after IC-05

# 7. Full gates:
pnpm typecheck && pnpm typecheck:tests && pnpm test
```

## Corpus before/after report (IC-02, one-time)

```sh
# Pre-fix column: grade the corpus at HEAD 6f5fa41 (pre-change grader) — e.g. via a
# scratch worktree of the base commit; post-fix column: the working tree.
# FP/FN = rows where actual verdict != expectedRubricCredit; report both columns +
# counts in qa/refusal-evidence/refusal-corpus/report.md (re-runnable: same commands
# against either build reproduce the recorded columns — US3 independent test).
```

## Offline replay (deterministic; NFR-001)

Packaged CLI = `dist/cli/index.js` (bin `muster`) after `pnpm build` (note: `dist/` is not
built and `muster` is not on PATH in the mission clone — build first):

```sh
# crosslayer cassette replay:
node dist/cli/index.js crosslayer run fixtures/cassettes/crosslayer/manifest.yaml \
  --cassette fixtures/cassettes/crosslayer/recording --replay --json

# memory-utilization cassette replay:
node dist/cli/index.js memory-utilization run fixtures/cassettes/memory-utilization/manifest.json \
  --cassette fixtures/cassettes/memory-utilization/recording --replay --json
```

Durable-cassette verdicts RECOMPUTE against the current grader — flip inventory is closed
empty (OQ-D); any diff here is a ratchet breach (SC-004).

## Live path (OQ-C — gap-marked in-mission)

Live recording needs the Spark endpoint env vars (`MUSTER_ENDPOINT` or `MUSTER_BASE_URL`,
`MUSTER_MODEL`, `MUSTER_API_KEY` fallback `OPENAI_API_KEY`; `.env.example` template,
`node --env-file=.env`). All are unset on the mission machine → live fields gap-marked per
FR-004 stop condition; the operator handoff (a non-WP follow-up) carries the live run:

```sh
# operator-side (NOT run in-mission):
node --env-file=.env dist/cli/index.js crosslayer run fixtures/cassettes/crosslayer/manifest.yaml \
  --cassette fixtures/cassettes/crosslayer/recording --record ...
```

Fresh cassettes must respect the per-suite integrity bindings (per-suite manifests +
`recording/_suite-index.json`; format unchanged — C-001).