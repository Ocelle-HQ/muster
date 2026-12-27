# Quickstart: Privacy Probe Validation (M55)

Commands run from the repository root (the `muster-privacy-probe` clone) after
`pnpm install --frozen-lockfile` and `pnpm build`. Commands per AGENTS.md.

## 1. Offline verification (the acceptance surface)

```sh
pnpm typecheck          # strict tsc, production code
pnpm typecheck:tests    # production code + all TypeScript test files
pnpm test               # full Vitest suite, endpoint env absent → fully offline
```

All three must pass after the change (SC-005 / NFR-004). The invalid-probe matrix, the
zero-side-effect checks, the CLI exit/diagnostic/canary checks and the determinism checks
live in the new tests listed in [plan.md](./plan.md) "Test strategy".

## 2. Invalid probe → exit 2, diagnostic, no report

Requires the WP-D fixtures (`tests/fixtures/memory/privacy-invalid/`, created by the
evidence slice). One representative case (unknown reference):

```sh
unset MUSTER_ENDPOINT MUSTER_BASE_URL MUSTER_MODEL MUSTER_API_KEY OPENAI_API_KEY
node dist/cli/index.js memory run tests/fixtures/memory/privacy-invalid/manifest.json \
  --behavioral --report "$PWD/scratch-report"
echo "exit=$?"   # expect 2
```

Expected: exit **2**; stderr line
`muster: invalid privacy probe "<probeId>": privateFactIds: unresolvable-fact-ids`; the
`scratch-report` directory is **not** created (no report artefact for an invalid probe); the
run's output contains zero occurrences of the synthetic private fact text (canary).

Pre-fix behaviour for contrast (issue #237 / QA3-005): the same shape of probe exited **0**
with a vacuous PASS — no secret checked, indistinguishable in the report from a genuine
no-leak result.

## 3. Valid controls keep their verdicts (offline replay)

```sh
memory=fixtures/cassettes/memory
node dist/cli/index.js memory run "$memory/manifest.json" --behavioral \
  --cassette "$memory/recording" --replay
echo "exit=$?"   # expect 0 — recall + privacy samples pass from the recorded tape
```

(Invocation per [docs/memory-cassettes.md](../../docs/memory-cassettes.md).) The leak
control (`tests/cassette/memory-fixtures.test.ts`, "detects a synthetic privacy leak…") still
reports the leak; the no-leak control still passes with only intended facts checked (FR-008).

## 4. Live evidence (endpoint-gated, manual)

Sanitised live evidence for valid cases (issue acceptance bullet 4) is collected manually
against a local OpenAI-compatible endpoint — it is not part of the offline suite:

```sh
export MUSTER_ENDPOINT=http://localhost:11434/v1   # local endpoint; synthetic model
export MUSTER_API_KEY=<local key>
scratch=/tmp/m55-live-evidence
node dist/cli/index.js memory run "$memory/manifest.json" --behavioral \
  --cassette "$scratch/recording" --record
```

Recordings contain prompts and private memory text — review and sanitise before sharing
(docs/memory-cassettes.md). Invalid probes need no live evidence: rejection evidence is
deterministic offline (section 2, repeated runs → identical outcome).