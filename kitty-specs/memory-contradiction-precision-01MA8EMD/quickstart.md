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

# the new corpus + CLI-surface tests (red on QA3-001 assertions until WP-2 lands)
pnpm vitest run tests/unit/memory/contradiction-precision.test.ts
```

Red window (after WP-1, before WP-2): `contradiction-precision.test.ts` fails with the
QA3-001 pair `memory-backup-0 ↔ user-backup-0` present (2 base findings vs expected 0);
`contradiction.test.ts` stays green.

## Corpus lint probe (research.md P-5 pattern)

Run the shipped linter over the corpus fixture directly (scratch tsx script importing
`FactParser`/`ContradictionLinter` from `src/adapters/memory/`), or via the packaged CLI
with a static-only `AdapterManifest` (one `StaticLintCase`, `src/adapters/memory/index.ts:35-45`;
no endpoint needed — `src/cli/index.ts:1066-1076`):

```bash
node dist/cli/index.js memory run <adapter-manifest.json> --json
```

## Determinism check (NFR-001)

Run the corpus lint twice on identical inputs and diff the outputs — byte-identical
required (no clock/random/locale in the changed path).

## Comparison artefact regeneration (WP-3, FR-003)

1. Check out the base commit (`04c1e5c` code base) and run the corpus lint; record
   findings + supersession notes.
2. Check out the post-WP-2 commit and repeat.
3. Write one ComparisonRow per surfaced pair (`data-model.md`) into
   `qa/memory-contradiction-evidence/comparison.json` with the provenance header (SHAs,
   commands) in `README.md`. Expected shape: 18 base findings → 3 post-fix; 15
   false-alarm-removed rows; 0 missed-conflict rows; 1 supersession row.