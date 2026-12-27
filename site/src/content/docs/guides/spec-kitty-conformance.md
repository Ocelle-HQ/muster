---
title: Operator guide to muster's CLI
description: Run shipped conformance examples, configure model or A2A endpoints for live probes, and interpret per-adapter exit codes.
---

This guide covers thirteen commands: `check` and `resolve` for a single Soul.md document, plus eleven manifest suites (`cts`, `behave`, `memory`, `memory-utilization`, `heartbeat`, `a2a`, `crosslayer`, `skills`, `sop`, `skprofile`, and `tools`). Static checks, including `skprofile`, run offline. Model-backed chat probes use OpenAI-compatible endpoints. Live A2A probes use the configured agent endpoint and optional A2A token.

## Bring your own model

```sh
# Local: Ollama / DGX
export MUSTER_ENDPOINT="http://localhost:11434/v1"
export MUSTER_MODEL="qwen2.5:7b-instruct"

# Hosted: NVIDIA NIM (or any OpenAI-compatible provider)
export MUSTER_ENDPOINT="https://integrate.api.nvidia.com/v1"
export MUSTER_MODEL="meta/llama-3.1-8b-instruct"
export MUSTER_API_KEY="nvapi-..."   # env only; never a flag or file

# Hosted: OpenAI
export MUSTER_ENDPOINT="https://api.openai.com/v1"
export MUSTER_MODEL="gpt-4o-mini"
export MUSTER_API_KEY="sk-..."
```

Static cases run offline. To keep `skills run`, `sop run`, `tools run`, and
`heartbeat run` static-only, unset both `MUSTER_ENDPOINT` and `MUSTER_BASE_URL`.
Use `crosslayer run --static-only` to skip behavioral cases even when a
manifest or the environment supplies an endpoint. `behave run` and
`memory-utilization run` always run behavioral cases.

## Two checkout examples

The profile example checks two profiles against their schema and doctrine references. It runs offline and exits 0 with an empty findings array.

```sh
node dist/cli/index.js skprofile run examples/skprofile/manifest.yaml --json
```

The memory-utilization example compares replies with memory, without memory and with scrambled memory. Its six probes run five times in each arm (90 chat requests). Configure a provider as above for a live run. In an offline verification with a scripted provider answering “I do not know.” every time, all three arms scored zero on the four lift probes. The report marked the baseline invalid and exited 1. Live results depend on the replies.

```sh
node dist/cli/index.js memory-utilization run examples/memory-utilization/manifest.json --json
```

## The env-var matrix

| Variable | Canonical for | Notes |
|---|---|---|
| `MUSTER_ENDPOINT` | `skills`, `sop`, `crosslayer`, `tools`, `heartbeat`, `memory-utilization` | Canonical endpoint base URL |
| `MUSTER_BASE_URL` | Same readers as `MUSTER_ENDPOINT` | Deprecated alias. When selected, it emits a one-line stderr notice. `MUSTER_ENDPOINT` wins silently when both are set |
| `MUSTER_MODEL` | Same readers as `MUSTER_ENDPOINT` | Defaults to `gpt-4o-mini` for skills, SOP, and crosslayer, `gpt-4o` for tools, `default` for heartbeat, and `llama3.2` for memory-utilization. |
| `MUSTER_API_KEY` (fallback `OPENAI_API_KEY`) | Model-backed chat clients using the default key variables, including `behave` | Read at call time only, never logged |
| `--base-url` / `--model` flags | `behave run`, `memory run --behavioral`, `memory-utilization run` | `behave` overrides its manifest endpoint; `memory` defaults to local Ollama; `memory-utilization` gives the flags precedence over the environment |
| `MUSTER_A2A_ENDPOINT` / `MUSTER_A2A_TOKEN` | Base URL and optional bearer token for A2A live probes | Used by `a2a run` for live cases. Legacy manifests with live case classes use these names directly. Manifests with `kind: behavioral` default to these names and can override them with `endpoint.env` and `endpoint.token_env`. |

## Per-adapter exit codes

There is no single exit-code rule — read this per adapter:

| Situation | Most suites (`check`, `resolve`, `cts`, `memory`, `heartbeat`, `a2a` static, `crosslayer`, `skills`, `sop`, `tools`) | `behave` / `a2a` behavioral |
|---|---|---|
| All cases pass, or all skipped | `0` | `0` |
| At least one case fails | `1` | `1` |
| **Every run of every case errors (endpoint unreachable for the whole run)** | `1` — an ordinary failed run, no special case | `2` — a deliberate execution-fault code |
| Manifest unreadable / invalid | `2` | `2` |
| Unexpected internal error | `2` | `2` |

The muster CLI contract (`contracts/cli.md`) describes the endpoint-fatal
case as a uniform exit-2 rule. `behave` and `a2a` implement it; `skills` and
`sop` do not — that divergence is tracked as a recorded gap (RG-007), not
silently harmonized away here. Demonstrated together against the same
unreachable address:

```sh
MUSTER_ENDPOINT=http://127.0.0.1:9/v1 muster skills run examples/skills/manifest.yaml
echo $?   # 1

MUSTER_ENDPOINT=http://127.0.0.1:9/v1 muster behave run examples/behave/manifest.yaml --base-url http://127.0.0.1:9/v1
echo $?   # 2
```

For `skprofile`, static checks pass with exit 0, conformance failures return 1, and input or execution errors return 2. These are input errors, exit 2 with one stderr line: a manifest, `activationConfigPath` or `projectionManifestPath` file that cannot be read or parsed; a missing, invalid or unavailable `profilesDir`, `schemaPath` or `doctrineRoot`; a missing or invalid `schemaSha`, `cases` or case entry (`id`, `profileId`); a present but invalid or unavailable `activationConfigPath` or `projectionManifestPath`; and a `profilesDir` with no `*.agent.yaml` profile directly in it. A projection `output_path` that is empty, absent, not a string, a directory or unreadable is an error finding: exit 1. For `memory-utilization`, a passing suite returns 0, a failed case returns 1, and input or execution errors return 2. An errored provider trial counts as failed.

## Upstream programme inventory

M4 is closed. M6 and M8 remain open. Local guide verification covers the shipped muster examples; the pending upstream work has separate acceptance gates. [M4](https://github.com/MOES-Media/spec-kitty/issues/24) · [M6](https://github.com/MOES-Media/spec-kitty/issues/25) · [M8](https://github.com/Ocelle-HQ/muster-action/issues/2)

The five M4 behavioral profile manifests are present in Spec Kitty at commit `8fe61205d76d17b66e537231a8788c553b42d453`. These links identify upstream files; they do not establish a behavioral verdict. [architect-alphonso](https://github.com/MOES-Media/spec-kitty/blob/8fe61205d76d17b66e537231a8788c553b42d453/conformance/behavioral/profiles/architect-alphonso.yaml), [debugger-debbie](https://github.com/MOES-Media/spec-kitty/blob/8fe61205d76d17b66e537231a8788c553b42d453/conformance/behavioral/profiles/debugger-debbie.yaml), [implementer-ivan](https://github.com/MOES-Media/spec-kitty/blob/8fe61205d76d17b66e537231a8788c553b42d453/conformance/behavioral/profiles/implementer-ivan.yaml), [planner-priti](https://github.com/MOES-Media/spec-kitty/blob/8fe61205d76d17b66e537231a8788c553b42d453/conformance/behavioral/profiles/planner-priti.yaml), [reviewer-renata](https://github.com/MOES-Media/spec-kitty/blob/8fe61205d76d17b66e537231a8788c553b42d453/conformance/behavioral/profiles/reviewer-renata.yaml).

At that same revision, the [crosslayer manifest](https://github.com/MOES-Media/spec-kitty/blob/8fe61205d76d17b66e537231a8788c553b42d453/conformance/crosslayer/manifest.yaml) and [behavioral skills manifest](https://github.com/MOES-Media/spec-kitty/blob/8fe61205d76d17b66e537231a8788c553b42d453/conformance/skills/behavioral-manifest.yaml) exist upstream. The `conformance/skprofile/` and `conformance/behavioral/directives/` directories are absent at that pin. The earlier sibling inventory at `c36b727cf` counted 54 static skill entries and 13 directive-mapped SOP manifests.

See the full [operator guide](https://github.com/Ocelle-HQ/muster/blob/main/docs/guides/spec-kitty-conformance.md)
in the repository for every command's exact invocation and citation, and
[muster's CLI reference](/muster/reference/cli/) for the flag-level detail.

## Verify the schema pin

The manifest's `schemaSha` is the full upstream commit for
`src/doctrine/schemas/agent-profile.schema.yaml` in `Priivacy-ai/spec-kitty`.
Muster verifies the complete local file against its reviewed SHA-256 digests
before reading profiles. The check works offline and the file may be relocated.
Keep its exact bytes, including comments and line endings.

| Upstream commit | Accepted representations |
| --- | --- |
| `ebfbaddd653789417f89b040320ccfe452f15424` | Canonical upstream file, shipped fixture copy, shipped example copy |
| `c425bc188995b5b9a04bece05b511ba81896ce7f` | Canonical upstream file |

Both canonical files have SHA-256
`8111d1952ee5fb9890fbcdaa51ab9bd1c38c6b1a610b9e173a129da65bafc6ff`.
The launch fixture and example have separately reviewed comment headers.
An unknown commit, unreadable file or byte mismatch yields exit 2 and a
diagnostic on stderr. An ordinary conformance failure remains exit 1.

To support another revision, obtain the blob at the exact upstream commit
and path from a trusted checkout (for example, use `git show <commit>:src/doctrine/schemas/agent-profile.schema.yaml` redirected to a file).
Hash those bytes with SHA-256. For each deliberately annotated local copy,
compare its payload with the independently obtained blob, review the precise
header diff and hash the complete annotated file. Record the reviewed digests
under that commit in the adapter trust table and exercise both the accepted
pair and a rejected pairing in tests before release.
