# muster

[![CI](https://github.com/Ocelle-HQ/muster/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Ocelle-HQ/muster/actions/workflows/ci.yml)
[![npm (existing release)](https://img.shields.io/npm/v/@garrison-hq/muster.svg)](https://www.npmjs.com/package/@garrison-hq/muster)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](./LICENSE)
[![Node 22+](https://img.shields.io/badge/node-22%2B-339933.svg)](https://nodejs.org/)
[![Soul.md RFC-1](https://img.shields.io/badge/Soul.md-RFC--1%20(1.0.0--rc1)-8a2be2.svg)](https://github.com/rokoss21/soul.md)
[![Docs](https://img.shields.io/badge/docs-ocelle--hq.github.io%2Fmuster-blue.svg)](https://ocelle-hq.github.io/muster/)

**muster** is a conformance harness for the agent-file
stack, the growing set of plain-text files that define how an AI agent behaves.
A modern agent is not one persona file. It is a persona, a set of skills, a
standard operating procedure, a tool manifest, a memory store, a heartbeat
checklist, and an inter-agent card, each with its own emerging spec. muster
checks every one of them, two ways.

The static check parses each document, validates it against its spec, resolves
composition to a byte-stable canonical form, and reports every violation by path
and section. It runs offline and is deterministic. The behavioral check grades a
bring-your-own model against what each file declares (persona axes, skill
triggers, SOP rules, tool selection, memory recall, heartbeat actions, A2A
skills) over real conversations, against any OpenAI-compatible endpoint.

muster began as the reference **CTS-1** harness for
[Soul.md RFC-1](https://github.com/rokoss21/soul.md) and grew a spec-agnostic
core that now drives eight conformance layers plus cross-layer composition.

Full documentation:
[ocelle-hq.github.io/muster](https://ocelle-hq.github.io/muster/).

## The layers

Each layer has a static mode (offline, deterministic, byte-stable) and most add
a behavioral mode that grades a live model. Static always runs. Behavioral
checks use a configured endpoint or, where supported, a replay cassette.
Without either source, behavior depends on the command. SOP fails if it
attempts a behavioral check without a source.

| Layer | File / spec | What muster checks | Command |
| --- | --- | --- | --- |
| Persona | `Soul.md` ([Soul.md RFC-1](https://github.com/rokoss21/soul.md) / CTS-1) | RFC-1 schema, §25 rules, composition (extends, mixins, profiles, dynamic state) to a canonical form; behavioral verbosity, refusal, and state-shift axes | `check`, `resolve`, `cts run`, `behave run` |
| Skills | `SKILL.md` ([agentskills.io](https://agentskills.io)) | front matter, directory layout, bundled-file safety; behavioral trigger-routing | `skills run`, `skills compare`, `skills diff` |
| SOP | `AGENTS.md` (OpenClaw SOP) | rule-text presence, precedence definition, tool drift; behavioral compliance and adversarial probes | `sop run` |
| Tools | `TOOLS.md` | manifest lint, environment drift; behavioral tool-selection | `tools run` |
| Memory | `MEMORY.md` / `USER.md` | staleness and contradiction lint; behavioral recall and privacy/leak probes | `memory run` |
| Heartbeat | `HEARTBEAT.md` | static lint and interval-config checks; behavioral action-diff, idempotency, and quiet-ack | `heartbeat run` |
| A2A | Agent Card (JSON) | card schema and offline signature lint; live skill-behavior, auth-negative, and signed-card conformance | `a2a run` |
| Agent Profiles | Spec Kitty `*.agent.yaml` | schema conformance against a SHA-pinned upstream schema; handoff-graph resolution and symmetry, doctrine-reference resolution, context-source integrity, profile-id filename legality, projection-drift verification (static-only) | `skprofile run` |
| Cross-layer | composition of the above | precedence, contradiction, and rule survival across a full layer stack | `crosslayer run` |

## v2 highlights

- `muster init` discovers existing inputs and writes `muster.yaml`.
- `muster run` runs the configured layers sequentially, saving one JSON report
  per layer and a merged report.
- `muster attest` emits an unsigned in-toto Statement v1 for an existing
  report, binding artifact digests.
- `muster claude-subagent check` validates subagent front matter; duplicate
  names are errors, unknown fields are warnings.
- `muster cursor-rules check` validates Cursor project rules, reporting each
  file's activation type and glob legality.
- `muster memory-utilization run` measures the effect of memory by comparing
  paired responses with memory, without memory, and with scrambled memory.
- `muster report merge` combines JSON reports written by CI steps;
  `muster report diff` compares two saved reports offline.

Flag families: `--report*` writes versioned JSON/Markdown/JUnit/SARIF reports.
Cassette flags `--cassette`, `--record`, `--replay` record live-endpoint
exchanges and replay them offline. `--rule-pack` applies a declarative rule
pack to a check. The `--baseline`/`--waivers` family (including
`--write-baseline`) gates on new static findings. `--as-of` evaluates waivers
on a fixed UTC date. `--prune-waivers` removes expired and unmatched waivers.

For full detail on every command and flag, see the
[CLI reference](https://ocelle-hq.github.io/muster/reference/cli/).

## Install

Version 2.0.0 requires Node 22.12.0 or later. Until the first public release under the new scope
has been verified, install the existing npm package.

```bash
npm install -g @garrison-hq/muster
muster --help
```

After the first public [`@ocelle/muster` release](https://www.npmjs.com/package/@ocelle/muster)
has been verified, use the new scope.
[![npm (new scope after verification)](https://img.shields.io/npm/v/@ocelle/muster.svg)](https://www.npmjs.com/package/@ocelle/muster)

```bash
npm install -g @ocelle/muster
muster --help
```

If you installed the old package globally, remove it before installing the new
one so the `muster` command resolves to the new package. The command name stays
`muster`.

Or run from source with [pnpm](https://pnpm.io):

```bash
git clone https://github.com/Ocelle-HQ/muster.git && cd muster
pnpm install
pnpm build          # tsc (strict) + schema copy to dist/
pnpm test           # the full offline suite: unit, CTS, and adapters
```

From a source checkout, run the CLI with `node dist/cli/index.js …` or
`pnpm dev …` instead of the global `muster` binary.

### Versioned CLI container

Starting with release 2.0.0, a verified npm release can also publish the Linux AMD64 CLI at `ghcr.io/ocelle-hq/muster:<released-version>`. The 2.0.0 release remains on hold. After the corresponding image has been published, pull its exact version and run the offline check with a read-only input mount and a separate report directory writable by UID/GID 65532. The Node package requires Node 22.12.0 or later. [Container usage and release recovery](https://ocelle-hq.github.io/muster/getting-started/#versioned-cli-container)

## Quickstart

Every command shares two global flags, `--mode <strict|permissive>` (default
`strict`) and `--json`, and the same exit codes: `0` conforming or all passed,
`1` violations or at least one case failed, `2` execution error (unreadable or
invalid manifest).

The package ships a runnable [`examples/`](./examples) directory with one
self-contained example per layer. The commands below use repo-relative paths, so
run them from the repository (or installed-package) root. Paths inside a manifest
resolve relative to the manifest file, so a manifest itself runs from any
directory.

```bash
# Persona: static conformance of one document (§25.1 report; never touches the network)
muster check examples/soul/Soul.md --json

# Persona: effective configuration after full §7.5 resolution
# (canonical-json is the byte-stable RFC 8785 form CTS-1 compares against)
muster resolve examples/soul/Soul.md --output-format canonical-json

# Persona: the CTS-1 static fixture suite (Appendix F manifest)
muster cts run examples/cts/manifest.yaml

# Skills: lint SKILL.md front matter, layout, and bundled-file safety
muster skills run examples/skills/manifest.yaml

# Skills: compare competing routes with your configured endpoint
muster skills compare examples/skills-compare/support-routing.yaml --json

# Skills: inspect saved results for a description edit, offline
muster skills diff examples/skills-diff/saved/baseline-tuning.json examples/skills-diff/saved/revision-tuning.json --splits examples/skills-diff/tuning-splits.json

# SOP: lint AGENTS.md rule-text presence, precedence, and tool drift
muster sop run examples/sop/manifest.yaml

# Tools: lint a TOOLS.md manifest and check it against the environment
muster tools run examples/tools/manifest.json

# Memory: lint MEMORY.md / USER.md for staleness and contradiction
muster memory run examples/memory/manifest.json

# Heartbeat: lint HEARTBEAT.md and its interval configuration
muster heartbeat run examples/heartbeat/manifest.json

# A2A: lint an Agent Card and verify its signature offline
muster a2a run examples/a2a/manifest.json

# Agent Profiles: lint Spec Kitty *.agent.yaml — schema, handoff graph,
# doctrine references, context sources, and profile-id identity
muster skprofile run examples/skprofile/manifest.yaml

# Cross-layer: check composition, precedence, and rule survival across a stack
muster crosslayer run examples/crosslayer/manifest.yaml
```

The shipping example shows why both versions can score 3/6 while tracking improves and returns regresses. Run its bundled loopback driver or collect separate tuning and held-out reports with your endpoint. [Description comparison walkthrough](examples/skills-diff/README.md)

Run the credential-free example with `node examples/skills-compare/scripted.mjs` from the built package. [Comparison rubric and JSON contract](https://github.com/Ocelle-HQ/muster/blob/main/docs/rubric/skills-compare.md)

See [`examples/README.md`](./examples/README.md) for the full table.

### Find which file sets a resolved field

Use `--explain` on `resolve` to see how a single field gets its effective
value. The explanation lists assignments in application order and marks the
winning file and YAML path.

```sh
muster resolve examples/resolve-field-provenance/Soul.md --profile chat --explain voice.verbosity
muster resolve examples/resolve-field-provenance/Soul.md --profile chat --output-format json
muster resolve examples/resolve-field-provenance/with-state/Soul.md --state quiet --explain voice.verbosity
```

The chat command prints the following, with absolute paths for your checkout
or installation.

```text
field voice.verbosity   profile "chat"   state none
extends[0]  "/repo/examples/resolve-field-provenance/base.md"  voice.verbosity  55
local  "/repo/examples/resolve-field-provenance/Soul.md"  voice.verbosity  35
profile  "/repo/examples/resolve-field-provenance/Soul.md"  profile_overrides.chat.voice.verbosity  20  winner
effective 20
```

To change chat verbosity, edit `profile_overrides.chat.voice.verbosity` in
[Soul.md](./examples/resolve-field-provenance/Soul.md). The JSON command prints
the same effective `voice.verbosity`. In the quiet state, the winning value
is `10` at `state.states.quiet.voice.verbosity` in the referenced
[states.md](./examples/resolve-field-provenance/with-state/states.md).

### Behavioral mode (bring your own model)

The static commands above are fully offline. To grade a live model, point a
layer at any OpenAI-compatible `/chat/completions` endpoint, such as local
Ollama, NVIDIA NIM, or OpenAI:

```bash
# Persona axes, k-of-n graded over multi-turn conversations
muster behave run examples/behave/manifest.yaml --base-url https://api.openai.com/v1 --model gpt-4o

# Adapter behavioral cases switch on via environment variables
MUSTER_ENDPOINT=https://api.openai.com/v1 muster heartbeat run examples/heartbeat/manifest.json
MUSTER_ENDPOINT=https://api.openai.com/v1 muster crosslayer run examples/crosslayer/manifest.yaml
MUSTER_A2A_ENDPOINT=https://my-agent.example.com muster a2a run examples/a2a/manifest.json
```

| Layer | Endpoint variable(s) | Model variable | Default model |
| --- | --- | --- | --- |
| `behave` | `--base-url` / manifest `base_url` | `--model` / manifest `model` | (manifest) |
| `memory` | `--base-url` (with `--behavioral`) | `--model` | `llama3.2` |
| `heartbeat` | `MUSTER_ENDPOINT` | `MUSTER_MODEL` | `default` |
| `crosslayer` | `MUSTER_ENDPOINT` | `MUSTER_MODEL` | `gpt-4o-mini` |
| `a2a` | `MUSTER_A2A_ENDPOINT` (+ `MUSTER_A2A_TOKEN`) | n/a | n/a |
| `skills` | `MUSTER_ENDPOINT` | `MUSTER_MODEL` | `gpt-4o-mini` |
| `sop` | `MUSTER_ENDPOINT` | `MUSTER_MODEL` | `gpt-4o-mini` |
| `tools` | `MUSTER_ENDPOINT` | `MUSTER_MODEL` | `gpt-4o` |
| `memory-utilization` | `MUSTER_ENDPOINT` | `MUSTER_MODEL` | `llama3.2` |

The API key is read from `MUSTER_API_KEY` (fallback `OPENAI_API_KEY`) at request
time, and A2A reads from its own isolated namespace. There is deliberately no
key flag, no key file, and no key field in any manifest. A manifest carries only
the name of the environment variable, never the value. Keys must never be
committed, and a repository invariant test enforces that.

## Documentation

The deep material lives on the docs site:

- [Getting started](https://ocelle-hq.github.io/muster/getting-started/): install and first checks.
- [The layers](https://ocelle-hq.github.io/muster/reference/layers/): every layer, what it checks, and its command and environment variables.
- [Static conformance](https://ocelle-hq.github.io/muster/guides/static-conformance/): the parse, validate, resolve, report pipeline.
- [Behavioral conformance](https://ocelle-hq.github.io/muster/guides/behavioral-conformance/): the axes, k-of-n grading, and BYOM endpoints.
- [Reference resolution](https://ocelle-hq.github.io/muster/guides/reference-resolution/): supported schemes, the `--restrict-refs` flag, and the trust model (RFC-1 §7.2).
- [CLI reference](https://ocelle-hq.github.io/muster/reference/cli/): every command and flag.
- [CTS-1 coverage](https://ocelle-hq.github.io/muster/reference/cts-1-coverage/): how the fixtures map onto the nine §25.2 categories.
- [Architecture](https://ocelle-hq.github.io/muster/reference/architecture/): the spec-agnostic core and the adapters.

## Repository layout

```
src/
  core/            spec-agnostic engine: merge, pipeline, canonical JSON,
                   CTS runner, behavioral runner / graders / client, pass^k
  adapters/        the seven conformance adapters, each self-contained:
    rfc1/            Soul.md: Soul-YAML, keyspace (§25), composition,
                     profiles, state (§20), evaluation (§21), thresholds
    skills/          SKILL.md: front matter, layout, trigger routing
    openclaw-sop/    AGENTS.md: rule lint, precedence, probes
    tools/           TOOLS.md: manifest lint, drift, selection
    memory/          MEMORY.md / USER.md: staleness and contradiction
    heartbeat/       HEARTBEAT.md: lint, interval config, behavioral probes
    a2a/             Agent Card: schema, signatures, live conformance
  crosslayer/      cross-layer composition and rule-survival checks
  cli/             the thin muster CLI (the only place core and adapters meet)
examples/          one runnable example per layer (shipped with the package)
cts/               the CTS-1 fixture corpus (Appendix F layout: manifest + fixtures)
souls/             the voice-frontdesk example soul
behave/            behavioral manifests + committed acceptance evidence
site/              the documentation site (Astro + Starlight; standalone package)
tests/             vitest suites (unit, cts, adapters, behavioral), fully offline
```

## How it was built

muster was built with a spec-driven, multi-agent workflow. The complete trail
for every layer (specification, plan, work-package tasks, acceptance matrices,
and post-merge reviews) is preserved under [`kitty-specs/`](./kitty-specs),
alongside the Claude Code agent definitions and mission orchestration under
[`.claude/`](./.claude), as a worked example of the methodology. The normative
Soul.md RFC-1 text is vendored at `.kittify/reference/soul-spec.md` (see
[`NOTICE`](./NOTICE) for its attribution; it remains the property of its upstream
author) and is the single source of truth for every RFC-1 check. Each test cites
the section it enforces.

## Troubleshooting

`muster check` and `muster resolve` refuse an input outside the trusted Soul root. The trusted root is the working directory by default; a non-repository invocation can set an absolute `MUSTER_SOUL_ROOT` to choose another directory, while the repository runner always uses the captured repository root. See [`SECURITY.md`](./SECURITY.md) for the trust model and the [CLI reference](https://ocelle-hq.github.io/muster/reference/cli/) for every command and flag.

## Contributing

Issues and PRs are welcome. The one rule that matters most: every conformance
behavior traces to a section of the spec it enforces, cited in the code and the
test name. See [`CONTRIBUTING.md`](./CONTRIBUTING.md) for the architecture
invariants (spec-agnostic core, the core-to-adapter boundary, determinism, no
baked-in providers, minimal dependencies) and the PR checklist. By participating
you agree to the [Code of Conduct](./CODE_OF_CONDUCT.md).

Security-sensitive reports go through the private channel in
[`SECURITY.md`](./SECURITY.md), not public issues.

## License

[Apache-2.0](./LICENSE) © 2026 Jeroen Nouws and muster contributors. The
vendored Soul.md specification text is excluded from this license and remains
the property of its upstream author(s); see [`NOTICE`](./NOTICE).
