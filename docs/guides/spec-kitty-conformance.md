# Operator Guide: Running muster's Conformance Suites (FR-001)

This operator guide covers local conformance commands in sections 1–3 and upstream programme files in section 4. The original CLI source citations refer to commit `16f0d34c3126fab5df2ee0b6e1e304a4d9bcb8e3`, except for the later cassette update to the `doBehaveRun` citation. The example results below identify their verification conditions.

## 1. Running the shipped conformance examples

This guide covers thirteen commands: two single-document checks
(`check`, `resolve`) and eleven `<layer> run <manifest>` suites. Static checks, including
`skprofile`, run offline. Model-backed chat probes use an OpenAI-compatible
endpoint. Live A2A probes use the configured agent endpoint and optional A2A token.

### 1.1 Picking a provider

For a model-backed run, choose the block for your provider. Section 2 lists
which suites read these variables and which take an endpoint from a manifest
or command-line flag.

```bash
# Ollama / local DGX box (OpenAI-compatible /v1 surface, no key required)
export MUSTER_ENDPOINT="http://localhost:11434/v1"
export MUSTER_MODEL="qwen2.5:7b-instruct"
```

```bash
# NVIDIA NIM (OpenAI-compatible surface; key required)
export MUSTER_ENDPOINT="https://integrate.api.nvidia.com/v1"
export MUSTER_MODEL="meta/llama-3.1-8b-instruct"
export MUSTER_API_KEY="nvapi-..."
```

```bash
# Hosted OpenAI-compatible endpoint
export MUSTER_ENDPOINT="https://api.openai.com/v1"
export MUSTER_MODEL="gpt-4o-mini"
export MUSTER_API_KEY="sk-..."
```

The commands below run from the muster checkout root. The behavioral examples identify the conditions under which their exit codes were observed.

### 1.2 The thirteen example commands

Run these commands from a built checkout. For the static and endpoint-optional examples below, start with the endpoint variables unset.

```bash
node dist/cli/index.js check examples/soul/Soul.md
echo "exit=$?"   # observed: exit=0
```

```bash
node dist/cli/index.js resolve examples/soul/Soul.md --output-format yaml
echo "exit=$?"   # observed: exit=0
```

```bash
node dist/cli/index.js cts run examples/cts/manifest.yaml
echo "exit=$?"   # observed: exit=0
```

```bash
node dist/cli/index.js memory run examples/memory/manifest.json
echo "exit=$?"   # observed: exit=0 (static lint only; add --behavioral for recall/privacy probes)
```

```bash
node dist/cli/index.js heartbeat run examples/heartbeat/manifest.json
echo "exit=$?"   # observed: exit=0 (behavioral action-diff/idempotency/quiet-ack cases skip gracefully without MUSTER_ENDPOINT)
```

```bash
node dist/cli/index.js a2a run examples/a2a/manifest.json
echo "exit=$?"   # observed: exit=0 (static card lint; live probes need MUSTER_A2A_ENDPOINT — a DIFFERENT env var, see §2)
```

```bash
node dist/cli/index.js crosslayer run examples/crosslayer/manifest.yaml
echo "exit=$?"   # observed: exit=0 (static composition/lint; behavioral rule-survival cases need MUSTER_ENDPOINT)
```

```bash
node dist/cli/index.js skills run examples/skills/manifest.yaml
echo "exit=$?"   # observed: exit=0 (1 static case passes; the manifest's 2 behavioral trigger-routing cases are SKIPPED, not failed, when no endpoint is configured)
```

```bash
node dist/cli/index.js sop run examples/sop/manifest.yaml
echo "exit=$?"   # observed: exit=0 (static AGENTS.md rule-text lint; this shipped example manifest declares 0 probes, so MUSTER_ENDPOINT is inert for it)
```

```bash
node dist/cli/index.js tools run examples/tools/manifest.json
echo "exit=$?"   # observed: exit=0 (static lint + drift check; behavioral selection probes need MUSTER_ENDPOINT)
```

```bash
node dist/cli/index.js behave run examples/behave/manifest.yaml
echo "exit=$?"   # exit code depends on whether examples/behave/manifest.yaml's declared
                  # endpoint (http://localhost:11434/v1, a local Ollama default — see §2)
                  # actually answers: 0/1 if it does, 2 if every run errors — behave has
                  # NO static-only mode, as with memory-utilization (see §1.3
                  # for a deterministic, verified demonstration of the fatal-endpoint path)
```

The profile example checks two profiles against their schema and doctrine references. It runs offline and exits 0 with an empty findings array.

```sh
node dist/cli/index.js skprofile run examples/skprofile/manifest.yaml --json
```

The memory-utilization example compares replies with memory, without memory and with scrambled memory. Its six probes run five times in each arm (90 chat requests). Configure a provider as above for a live run. In an offline verification with a scripted provider answering “I do not know.” every time, all three arms scored zero on the four lift probes. The report marked the baseline invalid and exited 1. Live results depend on the replies.

```sh
node dist/cli/index.js memory-utilization run examples/memory-utilization/manifest.json --json
```

### 1.3 The one thing every adapter gets asked: "what if the endpoint is down?"

This is the divergence §3's table exists to document, demonstrated here as a
literal contrast rather than asserted from prose. Both commands below were
run against the identical unreachable address (`http://127.0.0.1:9/v1` —
nothing listens on port 9, so the connection is refused immediately; no DNS
lookup, no timeout wait):

```bash
MUSTER_ENDPOINT=http://127.0.0.1:9/v1 node dist/cli/index.js skills run examples/skills/manifest.yaml
echo "skills_exit=$?"   # observed: skills_exit=1 — an ordinary failed run, no special case
```

```bash
MUSTER_ENDPOINT=http://127.0.0.1:9/v1 node dist/cli/index.js behave run examples/behave/manifest.yaml --base-url http://127.0.0.1:9/v1
echo "behave_exit=$?"   # observed: behave_exit=2 — endpoint-fatal execution error, a deliberately different code
```

Same failure condition, same shape of endpoint, two different, both
intentional, exit codes. §3 explains why.

## 2. The environment-variable matrix

`MUSTER_ENDPOINT` is the **canonical** base-URL variable; `MUSTER_BASE_URL` is
a **deprecated alias**, honored wherever
`MUSTER_ENDPOINT` is read. Unset both variables for static-only skills, SOP,
tools, and heartbeat runs. Use `crosslayer run --static-only` to skip
behavioral cases even when a manifest or the environment supplies an endpoint.

| Variable | Purpose | Who reads it |
|---|---|---|
| `MUSTER_ENDPOINT` | Canonical OpenAI-compatible base URL | `skills`, `sop`, `crosslayer`, `tools`, `heartbeat` (from the environment); `memory-utilization run` |
| `MUSTER_BASE_URL` | **Deprecated alias** for `MUSTER_ENDPOINT`, honored only when `MUSTER_ENDPOINT` is unset | Same set as `MUSTER_ENDPOINT` readers, all through one shared rule (`resolveEndpointBaseUrl`, `src/core/endpoint-env.ts`). A command that takes the value from the alias prints a one-line stderr deprecation notice; when both are set, `MUSTER_ENDPOINT` wins **silently**. `behave`, `memory` and `a2a` read neither |
| `MUSTER_MODEL` | Model name override | Defaults to `gpt-4o-mini` for skills, SOP, and crosslayer, `gpt-4o` for tools, `default` for heartbeat, and `llama3.2` for memory-utilization. |
| `MUSTER_API_KEY` (fallback `OPENAI_API_KEY`) | Bearer credential, read at call time only, never logged | Model-backed chat clients using the default key variables, including `behave`. Live A2A probes use the A2A token below |
| `--base-url` / `--model` flags | Per-invocation override, takes precedence over the manifest/env default | `behave run` overrides the **manifest's own** `endpoint.base_url`/`endpoint.model` (`examples/behave/manifest.yaml:16-17` ships `http://localhost:11434/v1` / `qwen2.5:7b-instruct` as its own default) — `behave` never reads `MUSTER_ENDPOINT` itself, only `--base-url`/`--model` or the manifest. `memory run --behavioral` reads only `--base-url`/`--model` (default `http://localhost:11434/v1` / `llama3.2`). `memory-utilization run` gives the flags precedence over endpoint and model environment variables |
| `MUSTER_A2A_ENDPOINT` / `MUSTER_A2A_TOKEN` | Base URL and optional bearer token for A2A live probes | Used by `a2a run` for live cases. Legacy manifests with live case classes use these names directly. Manifests with `kind: behavioral` default to these names and can override them with `endpoint.env` and `endpoint.token_env`. |

## 3. Per-adapter exit-code contract

The exit-code contract is not uniformly implemented today, even though
`contracts/cli.md` describes one uniform rule — read the table below
per-adapter, not as one blanket rule. Every command returns to a shell; `$?`
is what your automation should branch on.

| Situation | `check` / `resolve` / `cts` / `memory` / `heartbeat` / `a2a` (static) / `crosslayer` / `skills` / `sop` / `tools` | `behave` / `a2a` (behavioral manifest) |
|---|---|---|
| All cases pass (or all skipped, no endpoint configured) | **0** | **0** |
| At least one case fails, endpoint reachable | **1** | **1** |
| **Endpoint unreachable for every run of every case** | **1** — counted as an ordinary set of failed cases, no special case (`doSkillsRun`, `src/cli/index.ts:1778`, `return ok ? 0 : 1;`; `doSopRun`, `:1904`, `return report.passed ? 0 : 1;`) | **2** — treated as an execution fault, not a grading failure (`doBehaveRun`, `:634-653`; `doA2aBehavioralRun`, `:1347-1351`, both with a comment citing `contracts/cli.md`'s exit-code contract) |
| Manifest cannot be read or fails structural validation | **2**, universally | **2**, universally |
| Unexpected internal exception | **2**, universally (`runCli`'s top-level catch, `src/cli/index.ts:2558-2575`, maps every `ExecutionError` and every uncaught error to exit 2) | **2**, universally |
| **`behave run --cassette ... --replay`: every run of every case is a cassette miss/stale entry (no endpoint contacted)** | n/a for this `behave` example | **1**, never **2** — a documented carve-out, not the row above. Replay never touches a live endpoint at all (NFR-003), so `doBehaveRun`'s exit-2 heuristic is gated off entirely for it (`opts.replay !== true`, `src/cli/index.ts:644`, inside the same `:634-653` block) and an all-stale replay falls through to the normal pass/fail path (FR-013: "never 0, never a skip code" — and, for this one mode, never exit 2 either) |

`contracts/cli.md` itself describes the endpoint-unreachable-for-an-entire-run
case as a **uniform** exit-2 execution error ("`2` — execution error
(unreadable file, bad manifest, endpoint unreachable for an entire run)").
`behave` and `a2a` implement that written contract exactly for live runs; the
`--replay` carve-out in the table above is a deliberate, documented exception
(no endpoint is ever contacted in replay mode, so the "endpoint unreachable"
clause does not apply), not a divergence. `skills` and `sop` do not implement
the written contract — their exit-1 behavior on total endpoint failure is a real
divergence *from the written contract*, not two independently valid designs
that happen to differ. This guide documents that divergence honestly rather
than harmonizing it away or restating the contract as if it were uniformly
followed. It is tracked as its own recorded gap (RG-007, landing in WP02's
recorded-gaps register: "recommend: treat 'every run of every case errored'
as exit 2 everywhere... and migrate `skills`/`sop` to match"), not silently
absorbed into this guide as settled behavior. §1.3 above captured the
divergence live: the identical unreachable-endpoint condition returns `1`
from `skills run` and `2` from `behave run` in the same evidence block.

For `skprofile`, exit 0 means the static checks passed, 1 means a conformance failure, and 2 means an execution or input error. These are input errors, exit 2 with one stderr line: a manifest, `activationConfigPath` or `projectionManifestPath` file that cannot be read or parsed; a missing, invalid or unavailable `profilesDir`, `schemaPath` or `doctrineRoot`; a missing or invalid `schemaSha`, `cases` or case entry (`id`, `profileId`); a present but invalid or unavailable `activationConfigPath` or `projectionManifestPath`; and a `profilesDir` with no `*.agent.yaml` profile directly in it. A projection `output_path` that is empty, absent, not a string, a directory or unreadable is an error finding: exit 1. It uses no endpoint. For `memory-utilization`, exit 0 means the behavioral suite passed, 1 means a case failed, and 2 means an input or execution error. An errored provider trial counts as failed.

## 4. Upstream programme inventory

M4 is closed. M6 and M8 remain open. Local guide verification covers the shipped muster examples; the pending upstream work has separate acceptance gates. [M4](https://github.com/MOES-Media/spec-kitty/issues/24) · [M6](https://github.com/MOES-Media/spec-kitty/issues/25) · [M8](https://github.com/Ocelle-HQ/muster-action/issues/2)

The five M4 behavioral profile manifests are present in Spec Kitty at commit `8fe61205d76d17b66e537231a8788c553b42d453`. These links identify upstream files; they do not establish a behavioral verdict. [architect-alphonso](https://github.com/MOES-Media/spec-kitty/blob/8fe61205d76d17b66e537231a8788c553b42d453/conformance/behavioral/profiles/architect-alphonso.yaml), [debugger-debbie](https://github.com/MOES-Media/spec-kitty/blob/8fe61205d76d17b66e537231a8788c553b42d453/conformance/behavioral/profiles/debugger-debbie.yaml), [implementer-ivan](https://github.com/MOES-Media/spec-kitty/blob/8fe61205d76d17b66e537231a8788c553b42d453/conformance/behavioral/profiles/implementer-ivan.yaml), [planner-priti](https://github.com/MOES-Media/spec-kitty/blob/8fe61205d76d17b66e537231a8788c553b42d453/conformance/behavioral/profiles/planner-priti.yaml), [reviewer-renata](https://github.com/MOES-Media/spec-kitty/blob/8fe61205d76d17b66e537231a8788c553b42d453/conformance/behavioral/profiles/reviewer-renata.yaml).

At that same revision, the [crosslayer manifest](https://github.com/MOES-Media/spec-kitty/blob/8fe61205d76d17b66e537231a8788c553b42d453/conformance/crosslayer/manifest.yaml) and [behavioral skills manifest](https://github.com/MOES-Media/spec-kitty/blob/8fe61205d76d17b66e537231a8788c553b42d453/conformance/skills/behavioral-manifest.yaml) exist upstream. The `conformance/skprofile/` and `conformance/behavioral/directives/` directories are absent at that pin.

The table below retains the historical inventory of static skill and doctrine fixtures.

| Path (in `spec-kitty-conformance`, a sibling repo) | Status |
|---|---|
| `conformance/skills/manifest.yaml` | **Exists today in a sibling repo, not a muster-repo example, not yet wired into `examples/**`.** Re-verified read-only against that repo's `origin/main` (`c36b727cf`, 2026-07-28): 54 manifest entries — 53 real skill fixtures plus 1 negative control (`control/name-mismatch/SKILL.md`). This is a **since-merged** state (mission `…-skills-static-conformance-01KYG7GE`) — earlier drafts of this mission's own spec, checked against an older commit, said "1 fixture skill." |
| `conformance/doctrine/*.yaml` | **Also exists today in a sibling repo, not yet wired into `examples/**` — the same third category as the row above, not "planned."** Re-verified read-only against `origin/main` (`c36b727cf`): 13 directive-mapped SOP rule manifests plus a `control/045-drifted.yaml` fixture (mission `doctrine-rule-manifests-01KYH7AM`, merged before this guide's own commit `16f0d34c3` reference point in muster's timeline — this mission's own spec/plan text describing this path as "does not exist" was already stale at authorship time, not merely "changed since"). |

## 5. Normative sources

- `contracts/cli.md` — the exit-code contract §3's table cites (`0`/`1`/`2`
  semantics); see also `kitty-specs/cts1-conformance-harness-01KTS86B/contracts/cli.md:8`.
- `README.md:73-76` — states the same-shaped `0`/`1`/`2` baseline this
  guide's §3 refines into a per-adapter table (README's own text is the
  general baseline, not a claim that every adapter special-cases total
  endpoint failure the same way).
- `site/src/content/docs/reference/cli.md:25` — the Starlight-published CLI
  reference, stating the same general `0`/`1`/`2` baseline as `README.md`.
- `src/cli/index.ts` (commit `16f0d34c3126fab5df2ee0b6e1e304a4d9bcb8e3`) —
  every command's actual exit-code and env-var resolution logic cited inline
  in §2 and §3 above.
- `examples/README.md` — the fixture-level command/mode table this guide's
  §1 expands on (corrected for the same divergence, FR-005).
- FR-002's rubric index (`docs/rubric/index.md`, landing in WP02) — the
  companion reference document for which rubric backs which check; this
  guide is how-to, that index is reference, per this mission's Divio split.
