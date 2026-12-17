# Replay skills and heartbeat cassettes

Replay uses recorded exchanges and does not require an endpoint or API key. From a repository checkout, try the scripted suites with the existing CLI.

```sh
muster skills run fixtures/cassettes/skills/manifest.yaml \
  --cassette fixtures/cassettes/skills/recording --replay --json

muster heartbeat run fixtures/cassettes/heartbeat/manifest.json \
  --cassette fixtures/cassettes/heartbeat/recording --replay --json
```

The `--replay` flag marks behavioral replay in human and JSON output. Static and interval checks still run normally. A missing exchange fails the attempt and its case as stale. Later cases still run. An absent cassette therefore fails a behavioral replay instead of skipping its cases. Missing exchanges produce exit 1. Invalid flags, malformed cassette data and explicit run counts that conflict with an indexed case count produce exit 2. A recorded count specifies attempts per skills query or per heartbeat case. A replay verdict describes the captured exchanges.

## Record your own suite

Use the usual `MUSTER_ENDPOINT` configuration, set credentials through the environment if your endpoint needs them, and supply `--cassette <new-directory> --record` instead of replay. To select a different run count, also supply `--runs <n>` with a positive safe integer. Recording refuses existing targets: if a target case file or the suite index is already present, the command exits 2 with `Cassette target already exists: <target>` unless you pass `--force`, which overwrites existing cassette targets and is meaningful only with `--record`. Returned tool payloads are recorded in full. Record only suites whose prompts and provider responses you intend to retain. A record request with no eligible cases records nothing: one stderr diagnostic (`muster: --record found no eligible cases; no exchanges were recorded`), the static verdict and exit code unchanged, and no cassette file created — even with `--force`.

## Regenerate the scripted fixtures

Run this from the checkout root with Node 22 and the project's installed development dependencies.

```sh
pnpm exec tsx scripts/generate-skills-heartbeat-cassettes.mts ./regenerated-cassettes
diff -r fixtures/cassettes/skills/recording regenerated-cassettes/skills/recording
diff -r fixtures/cassettes/heartbeat/recording regenerated-cassettes/heartbeat/recording
```

Supply a new output directory each time. The generator starts a provider bound to loopback, uses synthetic credentials and fixtures, and invokes the real CLI in record mode with a fixed clock. The resulting trees include a fixed suite timestamp and zero exchange durations. No external service is contacted. The skills fixture includes complete tool-call and no-call responses and uses the same queries with two tool definitions. The heartbeat fixture exercises action-diff, idempotency, quiet-ack, static-lint and interval config. The fixture inputs and recordings are part of the checkout.
