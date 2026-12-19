# Replay SOP and crosslayer checks offline

Run the examples from a source checkout after `pnpm install --frozen-lockfile` and `pnpm build`. Both examples include their manifest and all referenced policy files. The generator recorded the real CLI's completed requests and a scripted provider's replies. The hostname `fixture.invalid` and model `synthetic-sample` identify this source.

```sh
unset MUSTER_ENDPOINT MUSTER_BASE_URL MUSTER_MODEL MUSTER_API_KEY OPENAI_API_KEY
sop=fixtures/cassettes/sop
cross=fixtures/cassettes/crosslayer
node dist/cli/index.js sop run "$sop/manifest.yaml" --cassette "$sop/recording" --replay --json
node dist/cli/index.js crosslayer run "$cross/manifest.yaml" --cassette "$cross/recording" --replay --json
```

Both commands exit 0. SOP runs the judged probe three times. Each run has two subject turns and the judge’s A and B votes. The second probe checks two replies for a forbidden marker. Crosslayer runs two baseline and three composed comparisons for the first case, then three SOP-alone and three composed attribution comparisons. Its sibling has one baseline and two composed comparisons. Add `--report DIR` to save a v1 report with one case per native result. Transcripts and timing in that report require separate opt-ins. Native SOP JSON includes the policy path, suite timestamp and transcript durations.

## Record against your provider

Recording refuses an existing cassette target — a case file or the suite index already present — with exit 2 and `Cassette target already exists: <target>` unless you pass `--force`, which overwrites existing cassette targets and is meaningful only with `--record`. Set `MUSTER_ENDPOINT` and `MUSTER_MODEL` for SOP. Crosslayer first uses the manifest's endpoint block, when present, then the environment. Crosslayer recording requires only an endpoint: when the selected API-key variable is unset, recording proceeds without credentials and prints a stderr warning naming the variable. For an environment-selected endpoint, set `MUSTER_API_KEY` or `OPENAI_API_KEY` through your usual secret manager. A record request with no eligible cases records nothing: one stderr diagnostic (`muster: --record found no eligible cases; no exchanges were recorded`), the verdict and exit code unchanged, and no cassette file created — even with `--force`.

```sh
node dist/cli/index.js sop run "$sop/manifest.yaml" --cassette ./local-sop --record
node dist/cli/index.js crosslayer run "$cross/manifest.yaml" --cassette ./local-crosslayer --record
```

A recording contains prompts, responses and synthetic or real policy content from the run. Review its contents before sharing. Replay reads the recorded case counts even when the manifest's counts have changed. An explicit `--runs N` applies to every selected population. During replay it must match each known indexed count or the command exits 2. A missing indexed count uses the explicit or declared count. The crosslayer index has separate baseline and treatment entries because each has its own sample count. Treatment includes the ordinary composed and both optional attribution legs. Each SOP index entry represents a rule/probe pair. The digest filenames derive from these identities and stay stable across checkout locations.

## Regenerate and compare

The generator sets a fixed clock, injects a synthetic client and blocks fetch. Supply a new directory. Compare both generated trees, including their input files.

```sh
work=$(mktemp -d)
pnpm exec tsx scripts/generate-sop-crosslayer-cassettes.mts "$work/generated"
diff -r "$sop" "$work/generated/sop"
diff -r "$cross" "$work/generated/crosslayer"
```

## Observe a stale crosslayer attribution

Remove one reply from the generated scratch copy. The first three treatment exchanges measure the ordinary composed comparison; the next three measure SOP-alone attribution. Removing the first attribution reply leaves the ordinary verdict and all composed-attribution replies intact.

```sh
tape="$work/generated/crosslayer/recording"
node --input-type=module - "$tape" <<'JS'
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const dir = process.argv[2];
const index = JSON.parse(readFileSync(join(dir, "_suite-index.json"), "utf8"));
const file = join(dir, index.cases[1].id + ".json");
const data = JSON.parse(readFileSync(file, "utf8"));
if (data.exchanges.length !== 9) throw new Error("Expected the nine treatment exchanges");
data.exchanges.splice(3, 1);
writeFileSync(file, JSON.stringify(data));
JS
node dist/cli/index.js crosslayer run "$cross/manifest.yaml" --cassette "$tape" --replay --json
```

This exits 1. The affected case reports a stale lookup and an effective failure; its native rule-survival verdict remains `survived`. The sibling still passes. The SOP equivalent is to remove the first B vote from its judged tape. Its effective case fails even when the remaining grades satisfy the native quorum. Corrupt metadata or conflicting counts exit 2 before grading.
