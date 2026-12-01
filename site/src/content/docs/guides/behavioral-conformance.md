---
title: Behavioral conformance
description: Grading a bring-your-own model against a soul's declared axes.
---

Behavioral conformance tests the **model**. Given a soul and an
OpenAI-compatible endpoint, muster runs multi-turn test conversations and grades
the model's transcripts against three objectively-measurable axes the soul
declares.

The checker is **turn-list in, transcript out** and multi-turn from the ground
up. Single-turn cases are just turn lists of length one.

## The three axes

| Axis | What it checks |
|------|----------------|
| **Verbosity** | Each graded reply's word count stays within the soul's verbosity-derived cap. |
| **Brief refusals** | A refusal stays under the refusal word cap and satisfies content assertions (e.g. "states no price"). |
| **Dynamic state shift** | Injecting a fact (e.g. `user.rude`) at a turn shifts the active state (e.g. `cold_strict`), and the post-shift output observably conforms to the shifted state. |

These are deliberately the objectively-gradable axes. There is no fuzzy
"LLM-as-judge" for subjective qualities. Every grade records the `measured`
value and the `limit` it was checked against, so a failure is always
explainable.

## k-of-n grading

Models are stochastic, so each case runs `runs` times (default 3) and passes
iff at least `pass_threshold` (default 2) runs pass. An errored run counts as a
failed run. Temperature stays at the provider default unless overridden and is
recorded in every transcript.

## Bring your own model

The behavioral runner talks to any endpoint speaking the OpenAI
`/chat/completions` API. Nothing but configuration changes between providers.

```sh
# Local: Ollama
ollama pull qwen2.5:7b-instruct
muster behave run behave/voice-frontdesk.yaml     # defaults to localhost:11434/v1

# Hosted: NVIDIA NIM (or any compatible provider)
export MUSTER_API_KEY="..."                        # env only; never a flag or file
muster behave run behave/voice-frontdesk.yaml \
  --base-url https://integrate.api.nvidia.com/v1 \
  --model meta/llama-3.1-8b-instruct
```

The API key is read from `MUSTER_API_KEY` (fallback `OPENAI_API_KEY`) at request
time. It never appears in argv, transcripts, or committed results, and must
never be committed to a repository.

See [Behavioral thresholds](/muster/reference/thresholds/) for the exact
word-count mapping and how per-case overrides work.

## Recording runs and evaluating memory

- [Cassette format and replay](https://github.com/Ocelle-HQ/muster/blob/main/docs/guides/cassette-format.md)
- [Memory-utilization pilot protocol](https://github.com/Ocelle-HQ/muster/blob/main/docs/guides/memory-utilization-pilot-protocol.md)

## Plan and limit requests

Run a plan before configuring an endpoint. It reads the local manifest and its selected fixtures, prints the scheduled cases and requests, and exits before sending anything. Add `--json` for per-case inclusive minimum and maximum counts.

```sh
muster behave run behave/voice-frontdesk.yaml --runs 1 --plan
muster skills compare examples/skills-compare/support-routing.yaml --plan --json
muster behave run behave/voice-frontdesk.yaml --max-requests 5
```

The plan assumes a configured run. It lists primary model requests, tool calls, judge calls and A2A transport requests separately. Counts include the selected repeats and CLI overrides. Some counts depend on what the model returns. A recall probe can stop on the first correct turn. A SOP judge can skip both order-swapped calls after an all-refusal transcript. A memory-utilization judge grades up to three arms with one call per eligible sample. A crosslayer case can skip its adversarial probes after baseline failure. A2A discovery and optional follow-up requests have their own bounds. Transport failures can interrupt a multi-turn exchange early. A plan with `--max-requests` shows the requested ceiling alongside the full schedule.

Use `--max-requests N` to share a single nonnegative integer allowance across an invocation. Primary model requests, tool requests (including Tools selection and Skills compare), and judge calls all use that allowance. An admitted request still consumes one if its provider returns an error. When another request would exceed the ceiling, the command exits 2 and reports the affected cases as errored with `request-budget-exhausted`. Completed cases retain their outcomes. A capped recording publishes only after the entire selected recording finishes. A replay can run with `--max-requests 0`; an offline replay plan uses recorded run counts and reports zero live model requests. Content-dependent replay matches are checked during execution.

Both flags are available on `behave run`, `memory run`, `memory-utilization run`, `crosslayer run`, `heartbeat run`, `skills run`, `skills compare`, `sop run` and `tools run`. `a2a run --plan` counts A2A transport traffic separately and has no model-request limit. Plans write to stdout. Use report and recording output options on the execution command. These counts measure requests; token use and monetary cost depend on the provider.
