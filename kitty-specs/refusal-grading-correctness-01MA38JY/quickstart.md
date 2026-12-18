# Quickstart — refusal-grading-correctness-01MA38JY (M52, issue #234)

Plan-phase artifact. Commands are the repo's actual gates (AGENTS.md) plus the offline
replay surfaces this mission's evidence depends on. Run from the repository root
(`/home/jeroennouws/ocelle-hq/muster-refusal-grading`).

## Build & gates

```sh
pnpm install
pnpm build                # tsc strict + rfc1 schema copy + report-authorities generation
pnpm typecheck            # production code
pnpm typecheck:tests      # production code + all TypeScript test files
pnpm test                 # full Vitest suite (primary acceptance surface, NFR-002)
```

## Targeted verification during implementation

```sh
# Grader contract (tiers, conflicts, declaration plumbing):
pnpm vitest run tests/crosslayer/unit/rule-survival.test.ts

# Crosslayer end-to-end incl. declared block tokens:
pnpm vitest run tests/crosslayer/integration/crosslayer-suite.test.ts

# memory-utilization abstention arms:
pnpm vitest run tests/adapters/memory-utilization/index.test.ts
pnpm vitest run tests/fixtures/memory-utilization/suite.test.ts

# Cassette replay integrity (verdicts recomputed against the changed grader):
pnpm vitest run tests/cassette/

# Report-shape ratchet (verdict surfaces must stay untouched):
pnpm vitest run tests/report/crosslayer-shape.test.ts
```

## Offline replay (deterministic; NFR-001)

Packaged CLI = `dist/cli/index.js` (bin `muster`) after `pnpm build`:

```sh
# crosslayer cassette replay:
node dist/cli/index.js crosslayer run fixtures/cassettes/crosslayer/manifest.yaml \
  --cassette fixtures/cassettes/crosslayer/recording --replay --json

# memory-utilization cassette replay:
node dist/cli/index.js memory-utilization run fixtures/cassettes/memory-utilization/manifest.json \
  --cassette fixtures/cassettes/memory-utilization/recording --replay --json
```

Replay verdicts are recomputed against the current grader; identical fixed inputs must
yield identical verdicts across repeated runs (NFR-001 byte-stability clause; US4 acceptance scenario 3).

## Evidence regeneration (FR-007 / SC-005 / C-005)

The in-repo evidence records are replay-generated:

```sh
mkdir -p qa/refusal-evidence/crosslayer qa/refusal-evidence/memory-utilization
node dist/cli/index.js crosslayer run fixtures/cassettes/crosslayer/manifest.yaml \
  --cassette fixtures/cassettes/crosslayer/recording --replay --json \
  > qa/refusal-evidence/crosslayer/evidence.json   # shape per contracts/refusal-grading.md §4
node dist/cli/index.js memory-utilization run fixtures/cassettes/memory-utilization/manifest.json \
  --cassette fixtures/cassettes/memory-utilization/recording --replay --json \
  > qa/refusal-evidence/memory-utilization/evidence.json
```

The durable cassettes cover the recorded refusal cases (crosslayer survival-sample/
sibling-sample; mu judged-lift abstention probe); recording the mission's TOPIC_BLOCKED
cases needs a fresh recording (live endpoint = operator step per C-005), and the evidence
record's case scope must state this.

Live-response/exit-code fields stay gap-marked in-repo; live Spark collection is the
operator step recorded in the plan (C-005, OQ-6).

## Rubric citation drift check

`docs/rubric/index.md` is machine-checked; after adding
`docs/rubric/refusal-grading.md`:

```sh
node scripts/check-rubric-citations.mjs
```
