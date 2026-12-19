# Replay the memory examples offline

Run these commands from the repository root after `pnpm install --frozen-lockfile` and `pnpm build`. The recordings use fictional user profiles and a scripted subject and judge. Each exchange contains the actual request and response seen by the recorder. The hostname `fixture.invalid` and model `synthetic-sample` identify that source.

```sh
unset MUSTER_ENDPOINT MUSTER_BASE_URL MUSTER_MODEL MUSTER_API_KEY OPENAI_API_KEY
memory=fixtures/cassettes/memory
lift=fixtures/cassettes/memory-utilization
node dist/cli/index.js memory run "$memory/manifest.json" --behavioral --cassette "$memory/recording" --replay
node dist/cli/index.js memory-utilization run "$lift/manifest.json" --cassette "$lift/recording" --replay
```

Memory exits 0. The three recall samples and two privacy samples pass. Utilization exits 1 by design. The judged case confirms lift, while all three arms of the cap-of-zero case score zero. The control reports `capOfZeroFailedAsDesigned: true`. Add `--json` for the measured values or `--report DIR` for the v1 report.

The outer manifest IDs identify the case files and index entries. Keep these IDs stable when reusing recordings. Recall and privacy probe filenames resolve relative to the memory manifest. The paths *inside* those probe files refer to the repository's `tests/fixtures/memory/consistent` directory relative to the working directory. Utilization resolves its fixture paths relative to its manifest. Both examples depend on source-checkout test data.

To record your own recall and privacy run from a local OpenAI-compatible endpoint, choose a separate output directory and your provider's model. Recording refuses existing cassette targets — the case files and `_suite-index.json` — with exit 2 and `Cassette target already exists: <target>` unless you pass `--force`, which overwrites existing cassette targets and is meaningful only with `--record`. Adding a case to an existing suite directory therefore also needs `--force`. A record request with no eligible cases records nothing and prints one stderr diagnostic (`muster: --record found no eligible cases; no exchanges were recorded`); the verdict and exit code are unchanged and no cassette file is created, even with `--force`.

```sh
node dist/cli/index.js memory run "$memory/manifest.json" --behavioral \
  --base-url http://localhost:11434/v1 --model llama3.2 --cassette ./memory-tape --record
```

A zero-eligible manifest takes the same path: nothing is recorded, the diagnostic goes to stderr and no file is created.

Actual records may contain prompts, replies and private memory text. Review recordings before sharing them. The index retains the count per case. Recall uses `runsN`, privacy uses `runsK`, and utilization uses `runsN`. An explicit `--runs N` overrides the declared count when recording. During replay the indexed count takes precedence, and a conflicting explicit count is a configuration error (exit 2). A missing indexed count falls back to the explicit or declared count.

An invalid privacy probe aborts the run before any model request, replay exchange or recording. A probe whose `runsK` is not a positive safe integer, or whose `privateFactIds` is not a non-empty array of resolvable declared fact ids, makes the CLI exit 2 with `muster: invalid privacy probe "<probeId>": <field>: <reason>` on stderr and writes no report; `field` is `runsK` or `privateFactIds` and `reason` is one of `runs-k`, `non-array-fact-ids`, `empty-fact-ids` or `unresolvable-fact-ids`. An invalid evaluation is an input error, not a measurement — distinct from a cassette miss, which remains a *measured* stale failure inside a completed run. A completed run exits 0 (conform) or 1 (measured fail) and writes a report.

## Reproduce the checked-in recordings

The generator exercises the public CLI with an injected synthetic client and a fixed clock. Give it a new destination.

```sh
scratch=$(mktemp -d)
pnpm exec tsx scripts/generate-memory-cassettes.mts "$scratch/generated"
diff -r fixtures/cassettes/memory "$scratch/generated/memory"
diff -r fixtures/cassettes/memory-utilization "$scratch/generated/memory-utilization"
```

## Inspect a stale judge exchange

Using the scratch directory above, remove one recorded judge reply from the generated copy and replay against the original manifest.

```sh
tape="$scratch/generated/memory-utilization/recording"
node --input-type=module - "$tape/judged-lift.json" <<'JS'
import { readFileSync, writeFileSync } from "node:fs";
const file = process.argv[2];
const data = JSON.parse(readFileSync(file, "utf8"));
const index = data.exchanges.findIndex(exchange =>
  exchange.kind === "chat" && exchange.request.messages[0].content.startsWith("You are an impartial"));
if (index < 0) throw new Error("Missing fixture judge");
data.exchanges.splice(index, 1);
writeFileSync(file, JSON.stringify(data));
JS
node dist/cli/index.js memory-utilization run "$lift/manifest.json" --cassette "$tape" --replay --json
```

The affected case now has `stale: true`, a missing lookup identity, and an effective failure even though its raw measurement still confirms lift. The cap case completes with its original result. The clean control and the stale suite both exit 1. Their case evidence distinguishes them. Malformed stored metadata exits 2.
