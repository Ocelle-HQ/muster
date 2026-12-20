# Quickstart: memory-contradiction-precision (M53, issue #235)

## Setup and gates

```bash
pnpm install
pnpm build
pnpm typecheck && pnpm typecheck:tests
pnpm test            # full offline suite (NFR-002/SC-005)
```

## Targeted runs (per-WP ACs)

```bash
# the nine existing tests — must stay green unmodified (SC-005)
pnpm vitest run tests/unit/memory/contradiction.test.ts

# the new corpus + CLI-surface tests (red on the false-alarm assertions until WP-2 lands)
pnpm vitest run tests/unit/memory/contradiction-precision.test.ts
```

Red window (after WP-1, before WP-2): `contradiction-precision.test.ts` fails on the 15
false-alarm assertions P-5 enumerates (the 2 QA3-001 pairs — including
`memory-backup-0 ↔ user-backup-0` — plus 13 cross-talk compatible/ambiguous pairs; a
finding where none is expected); `contradiction.test.ts` stays green.

## Corpus lint probe (research.md P-5 pattern)

Run the shipped linter over the corpus fixture directly (scratch tsx script importing
`FactParser`/`ContradictionLinter` from `src/adapters/memory/`), or via the packaged CLI
with a static-only `AdapterManifest` (one `StaticLintCase`, `src/adapters/memory/index.ts:35-49`;
no endpoint needed — `src/cli/index.ts:1066-1076`):

```bash
node dist/cli/index.js memory run <adapter-manifest.json> --json
```

## Determinism check (NFR-001)

Run the corpus lint twice on identical inputs and diff the outputs — byte-identical
required (no clock/random/locale in the changed path).

## Comparison artefact regeneration (WP-3, FR-003)

1. Run the corpus lint at the post-WP-1 / pre-WP-2 commit on `dev` (WP-1's merge
   commit — the earliest commit that contains the corpus with the gate still absent;
   `04c1e5c` itself predates the corpus); record findings + supersession notes.
2. Run against the post-WP-2 lane base (current worktree) and repeat.
3. Write one ComparisonRow per surfaced pair (`data-model.md`) into
   `qa/memory-contradiction-evidence/comparison.json` with the provenance header (SHAs,
   commands) in `README.md`. Expected shape (P-5 probe; counts re-derived over the
   corpus as built — the corpus texts are authoritative): 18 base findings → 3
   post-fix; 15 false-alarm-removed rows; 0 false-alarm-remaining rows; 0
   missed-conflict rows; 1 supersession row.