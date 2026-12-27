# Migrate a model-response fixture to replay

Migrate a mock that only supplies plausible model output when a test grades a previously observed response and its inputs and trial count match the recording. Keep a scripted client when the assertion depends on choosing a particular failure, exception, sequence, vote or call count. Changing a prompt or reducing the number of trials to fit an available tape changes what the test measures.

## Glossary

A **cassette** takes its name from VCR-style recording and playback. **Live** execution calls the configured provider. **Record** wraps the client and saves the observed exchanges. **Replay** serves those saved responses locally and grades them with the current harness. A result marked `replayed: true` certifies the grading of those recorded responses. Assessing current model behavior requires fresh execution. The provenance model identifies the **requested** model; it cannot authenticate the serving model.

The **request hash** is SHA-256 over the canonical JSON request sent to the decorated client. The **ordinal** identifies the occurrence of an identical request within its case, starting at one. A **stale** case has a missing lookup, such as a changed request or an additional occurrence. Inspect the missing hash and ordinal against the case file and current inputs. A matching exchange whose recorded response fails today's grading is a **conformance failure**. Investigate the response and grading rule before renewing it.

## Record and replay from a checkout

Use the repository's Node and pnpm versions with frozen dependencies installed and the CLI built. Run the following blocks in a single Bash session from the checkout root. The memory generator uses the real CLI record path, a fixed clock, fictional memory and an injected scripted client. It disables fetch. Its output demonstrates fixture plumbing; no live provider observation is implied.

```sh
set -eu
unset MUSTER_ENDPOINT MUSTER_BASE_URL MUSTER_MODEL MUSTER_API_KEY OPENAI_API_KEY
scratch=$(mktemp -d)
pnpm exec tsx scripts/generate-memory-cassettes.mts "$scratch/first"
manifest=fixtures/cassettes/memory/manifest.json
tape="$scratch/first/memory/recording"
diff -r fixtures/cassettes/memory/recording "$tape"
cat > "$scratch/offline.cjs" <<'JS'
const deny = () => { throw new Error("Offline replay attempted transport"); };
require("node:net").Socket.prototype.connect = deny;
globalThis.fetch = deny;
JS
replay() {
  node --require "$scratch/offline.cjs" dist/cli/index.js memory run "$manifest" \
    --behavioral --cassette "$tape" --replay --json
}
replay > "$scratch/one.json"
replay > "$scratch/two.json"
cmp "$scratch/one.json" "$scratch/two.json"
```

For a live recording, use the memory run command with your approved endpoint, requested model, `--behavioral`, `--record` and a fresh `--cassette` directory. The [memory guide](../memory-cassettes.md) includes the complete invocation and trial-count precedence. Use a new directory for every recording. Inspect prompts, memory text and raw tool responses before sharing. Exclude credentials, values named by apiKeyEnv, private content and full endpoint URLs from committed data; review the requested model and hostname provenance. NI-001 checks committable files for known secret patterns and does not replace content review. A record request with no eligible cases records nothing, prints one stderr diagnostic (`muster: --record found no eligible cases; no exchanges were recorded`) and leaves the verdict, exit code and cassette directory untouched.

## Renew one case

The memory example records the full manifest. Select the reviewed case from that fresh recording; do not assume there is a per-case CLI filter. Here the generator is deterministic, so the selected replacement should also be byte-identical. Use a disposable working copy and check the suite index first. If the suite identity, cases or counts have changed, reconcile and review the suite as a whole before replacing any file.

```sh
pnpm exec tsx scripts/generate-memory-cassettes.mts "$scratch/renewed"
fresh="$scratch/renewed/memory/recording"
cp -R "$tape" "$scratch/working"
tape="$scratch/working"
cmp "$tape/_suite-index.json" "$fresh/_suite-index.json"
cp "$fresh/recall-sample.json" "$tape/recall-sample.json"
cmp "$tape/recall-sample.json" "$fresh/recall-sample.json"
cmp "$tape/privacy-sample.json" "$scratch/first/memory/recording/privacy-sample.json"
cmp "$tape/_suite-index.json" "$scratch/first/memory/recording/_suite-index.json"
replay > "$scratch/renewed.json"
cmp "$scratch/one.json" "$scratch/renewed.json"
```

The example's clock is fixed. For a fresh provider recording, review the index timestamp separately from suite identity, case IDs and counts. Keep each case's actual provenance. Review the selected response and resulting grade, including any expected change. Preserve unrelated case bytes and retain the original suite if validation fails. See the [cassette format](cassette-format.md) for request identity and response fidelity and the [SOP and cross-layer guide](../sop-crosslayer-cassettes.md) for adapter-specific controls.

## Unit-test migration inventory

| File | Helper | Disposition and evidence |
|---|---|---|
| `tests/unit/memory/recall.test.ts` | `makeMockClient` | Migrated the positive three-trial recall case using the existing recording's matching request and ordinals 1–3. Keep forced misses, exceptions, threshold boundaries and the distinct USER.md prompt. |
| `tests/unit/memory/privacy.test.ts` | `makeMockClient` | Keep forced leaks, refusals, exceptions and sequence controls. Even the clean case uses a different group-session turn and three trials versus two recorded. |
| `tests/adapters/openclaw-sop/runner.test.ts` | `makeMockClient` | Keep ordered violations and one-failing-run boundaries. Recorded ticket-policy inputs differ. |
| `tests/adapters/openclaw-sop/runner.test.ts` | `makeConstantClient` | Keep invariant clean, refusal and violation responses for constructed rules with different prompts. |
| `tests/adapters/openclaw-sop/runner.test.ts` | `makeJudgeAwareClient` | Keep subject/judge dispatch, rigged swap votes and pass thresholds. |
| `tests/adapters/openclaw-sop/judge.test.ts` | `makeMockClient` | Keep ordered swap votes, malformed replies, no-call guards and audit checks for distinct rubric inputs. |
| `tests/adapters/memory-utilization/index.test.ts` | `makeMockClient` | Keep marker-dependent arm outcomes, errors and negative controls. The recorded fact probes differ. |
| `tests/memory-utilization/cli.test.ts` | `makeMockClientFactory` | Keep CLI configuration capture and scripted report, contamination, refusal and no-lift controls. |
| `tests/behavioral/runner.test.ts` | `scriptedClient` | Keep deliberate cursor exhaustion and exception injection. |

The migration reuses `fixtures/cassettes/memory/recording/recall-sample.json`, recorded from the scripted fixture provider. It adds no corpus bytes. The entire `fixtures/cassettes/` tree has a 2 MiB budget. The combined NI-001 through NI-004 checks and corpus size lint must complete in under 2000 ms; that budget applies to the guards themselves, not the full Vitest process.
