# Quickstart: A2A card parse validation (M51)

Reviewer reproduction steps for mission `a2a-card-parse-validation-01MA38JW` (issue #233, QA3-003). Run from the repository root (`~/ocelle-hq/muster-a2a-card-parse`, branch `kitty/mission-a2a-card-parse-validation-01MA38JW`). All commands are offline; no agent endpoint is required (NFR-002, SC-005).

## 0. Environment

```sh
pnpm install
pnpm build          # tsc strict; CLI at dist/cli/index.js (bin name: muster)
```

## 1. Reproduce the defect (pre-change baseline)

A truncated card passes static lint today (QA3-003). With the mission branch at its pre-implementation state:

```sh
# the hole at HEAD, demonstrated with a throwaway truncated card (no invalid fixture exists yet):
printf '{"name": "trunc' > /tmp/m51-truncated-card.json
node dist/cli/index.js check /tmp/m51-truncated-card.json --adapter a2a >/dev/null; echo "truncated: $?"   # 0 today (QA3-003); 1 after the change
# ratchet baseline: the valid card also exits 0, before and after the change
node dist/cli/index.js check tests/fixtures/a2a/cards/valid.json --adapter a2a >/dev/null; echo "valid: $?"        # 0
```

After the change, replace `cards/valid.json` with the new invalid fixtures (step 3) and the same command must exit 1 with a diagnostic naming the failure class.

## 2. Build and type-check gates

```sh
pnpm typecheck
pnpm typecheck:tests
pnpm test           # full Vitest suite, offline; must be 100% green (SC-002)
```

## 3. New regression fixtures (after implementation)

New files under `tests/fixtures/a2a/`: card fixtures for the three failure classes (empty, truncated/malformed JSON, non-object top level `null`/array/scalar) and two manifests:

- `manifest.invalid-card.json` — invalid-input cases only (standalone aggregation target).
- `manifest.mixed-invalid.json` — one invalid-input case + a valid sibling (`cards/valid.json`).

Existing `tests/fixtures/a2a/manifest.json` and `manifest.controls.json` are untouched (their pins in `tests/a2a/manifest.test.ts` and `tests/a2a/control-errored.test.ts` stay green).

## 4. Packaged-CLI agreement checks (FR-004, SC-001, SC-003)

```sh
# standalone invalid-input manifest: every case failed (never passed/skipped), exit 1
node dist/cli/index.js a2a run tests/fixtures/a2a/manifest.invalid-card.json; echo "standalone: $?"
node dist/cli/index.js a2a run tests/fixtures/a2a/manifest.invalid-card.json --json | jq '{failed, skipped, results: [.results[] | {id, passed, skipped, errored, error: .detail.error}]}'

# mixed manifest: invalid case failed, valid sibling keeps its verdict, exit 1
node dist/cli/index.js a2a run tests/fixtures/a2a/manifest.mixed-invalid.json; echo "mixed: $?"
```

Checks: human output shows `FAIL <invalid-id>: … — <diagnostic>` and `PASS` for the sibling; `--json` carries the same `detail.error`; exit codes are 1; no case is `skipped` or `passed`.

## 5. Single-file check (US-1 scenario 3)

```sh
# each invalid fixture: nonzero exit + diagnostic
node dist/cli/index.js check tests/fixtures/a2a/cards/empty.json --adapter a2a; echo "empty: $?"
node dist/cli/index.js check tests/fixtures/a2a/cards/truncated.json --adapter a2a; echo "truncated: $?"
```

Expected: diagnostic naming the failure class (per `docs/rubric/a2a-card-input.md`) and exit 1. Before the change these exit 0.

## 6. Ratchet (FR-003, SC-004)

```sh
node dist/cli/index.js check tests/fixtures/a2a/cards/valid.json --adapter a2a; echo "valid: $?"   # still 0
node dist/cli/index.js a2a run tests/fixtures/a2a/manifest.json; echo "existing: $?"               # still exit 0 offline
```

Well-formed cards keep structural, discovery, and applicable signature checks; existing manifests keep their pre-change verdicts.

## 7. Rubric (FR-005)

```sh
node scripts/check-rubric-citations.mjs   # must pass with the new a2a-card-input.md row
```

The published rubric `docs/rubric/a2a-card-input.md` documents the failure classes, the diagnostic, and the exit-code mapping; `docs/rubric/index.md` lists it. This is a new gap closure — RG-006 is not closed (a2a is not among its four adapters).

## 8. Zero-endpoint guarantee (SC-005)

All commands above run with `MUSTER_A2A_ENDPOINT` unset; the new tests assert no endpoint configuration is read on the static path. The full static fixture suite stays within the charter budget (< 10 s).