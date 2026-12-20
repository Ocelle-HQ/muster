# muster examples

Ready-to-run examples for every `muster` conformance layer. All commands are run from the **repo root**.

Static-path examples exit 0 with no environment set. memory-utilization is the sole exit-1, all-refuse example: with no reachable endpoint it does not skip gracefully — every run errors with a connection-class failure, the all-refuse guard fires, and the suite exits 1 (baseline-invalid); see the operator guide §3 for the per-adapter exit-code table. behave and skills-compare also exit non-zero without an endpoint (behave: exit 2, operator guide §1.3; skills-compare: exit 2 with `Status: not_configured`), so memory-utilization is unique in its exit-1, all-refuse shape — not in refusing to exit 0. What happens when *every* run of a live suite fails (endpoint unreachable) differs by adapter — see the operator guide's per-adapter exit-code table (`../docs/guides/spec-kitty-conformance.md`, §3): `behave` and `a2a` treat total endpoint failure as an execution fault and exit 2; `skills` and `sop` have no such special case and count it as an ordinary failed run, exiting 1 instead. Exit 2 is also returned by every adapter for a manifest read/parse error or an unexpected internal error, independent of this divergence.

## Commands

| Layer | Command | Description | Mode | Live / Static |
|---|---|---|---|---|
| soul (check) | `node dist/cli/index.js check examples/soul/Soul.md` | RFC-1 static conformance check on a Soul.md document | static-only | static-only |
| soul (resolve) | `node dist/cli/index.js resolve examples/soul/Soul.md --output-format yaml` | Print the effective Soul.md configuration after full resolution | static-only | static-only |
| cts | `node dist/cli/index.js cts run examples/cts/manifest.yaml` | CTS-1 fixture suite: Soul.md static validation cases | static-only | static-only |
| behave | `node dist/cli/index.js behave run examples/behave/manifest.yaml` | Behavioral grading: multi-turn verbosity and refusal checks | needs endpoint | live-capable |
| memory | `node dist/cli/index.js memory run examples/memory/manifest.json` | Memory adapter: staleness and contradiction lint on MEMORY.md / USER.md | static-only | static-only |
| heartbeat | `node dist/cli/index.js heartbeat run examples/heartbeat/manifest.json` | Heartbeat adapter: static lint on a HEARTBEAT.md checklist | static-only | static-only |
| a2a | `node dist/cli/index.js a2a run examples/a2a/manifest.json` | A2A Agent Card adapter: static card lint; live behavioral probes run the behavioral yamls (`examples/a2a/behavioral-explicit.yaml`, `behavioral-persona.yaml`) and need `MUSTER_A2A_ENDPOINT` | static-only | live-capable |
| crosslayer | `node dist/cli/index.js crosslayer run examples/crosslayer/manifest.yaml` | Cross-layer composition lint: persona + SOP layer stack | static-only | static-only |
| skills | `node dist/cli/index.js skills run examples/skills/manifest.yaml` | Agent Skills adapter: static SKILL.md conformance lint | static + behavioral (2 cases; needs endpoint) | live-capable |
| sop | `node dist/cli/index.js sop run examples/sop/manifest.yaml` | OpenClaw SOP adapter: static AGENTS.md rule-text lint | static-only | static-only |
| tools | `node dist/cli/index.js tools run examples/tools/manifest.json` | Tools adapter: static TOOLS.md conformance lint | static-only | static-only |
| memory-utilization | `node dist/cli/index.js memory-utilization run examples/memory-utilization/manifest.json` | Learning-lift adapter: no-memory / with-memory / scrambled-memory arms with paired lift statistics | needs endpoint | live-capable |
| skprofile | `node dist/cli/index.js skprofile run examples/skprofile/manifest.yaml` | Agent-profile schema and doctrine-reference check (offline) | static-only | static-only |
| skills-compare | `node dist/cli/index.js skills compare examples/skills-compare/support-routing.yaml` | Route labeled queries among competing skills and grade against expected labels | needs endpoint | live-capable |
| skills-diff | `node dist/cli/index.js skills diff saved/baseline-tuning.json saved/revision-tuning.json --splits tuning-splits.json` | Offline diff of two saved skills-routing captures; run from inside `examples/skills-diff/` | static-only | static-only |
| repo-run | copy `examples/repo-run/` to a tempdir, then `muster init` + `muster run` there | End-to-end repo flow: init generates the CTS/Skills/Tools manifests plus `muster.yaml`; run grades the tree (copy-to-tempdir keeps the checked-in files untouched) | static-only | static-only |
| rule-pack | `node dist/cli/index.js check "$work/AGENTS.md" --adapter markdown --rule-pack "$work/rules.yaml"` | Declarative rule-pack flow: copy `examples/rule-pack/` inputs to a tempdir, then check them against the rule pack | static-only | static-only |
| resolve-field-provenance | `node dist/cli/index.js resolve examples/resolve-field-provenance/Soul.md --explain voice.verbosity` | Resolve a Soul.md with field-provenance explanation for one resolved field | static-only | static-only |
| baseline-and-waivers | `node dist/cli/index.js check "$work/HEARTBEAT.md" --adapter heartbeat --write-baseline … / --baseline …` | Baseline-and-waivers flow over `examples/baseline-and-waivers/HEARTBEAT.md`: write a baseline, then re-check with `--baseline` | static-only | static-only |
| claude-subagent | `node dist/cli/index.js claude-subagent check examples/claude-subagent/agents` | Offline check of local Claude subagent definitions (front matter, duplicate names) | static-only | static-only |
| cursor-rules | `node dist/cli/index.js cursor-rules check examples/cursor-rules/rules` | Offline check of local Cursor project rules (activation, file format) | static-only | static-only |

## Endpoint setup (behave, memory-utilization, skills-compare, the a2a behavioral yamls, and behavioral cases in other adapters)

Behavioral grading requires an OpenAI-compatible endpoint. Supply credentials via environment variables only — never in manifest files:

```sh
export MUSTER_API_KEY="sk-..."          # or OPENAI_API_KEY as fallback
# then override endpoint via CLI flags:
node dist/cli/index.js behave run examples/behave/manifest.yaml \
  --base-url https://api.openai.com/v1 \
  --model gpt-4o-mini
```

For memory-utilization, skills-compare, and the a2a behavioral yamls (`examples/a2a/behavioral-explicit.yaml`, `examples/a2a/behavioral-persona.yaml` — their live probes read `MUSTER_A2A_ENDPOINT`), and for crosslayer, skills, heartbeat, and SOP behavioral cases:

```sh
export MUSTER_ENDPOINT="https://api.openai.com/v1"
export MUSTER_MODEL="gpt-4o-mini"
export MUSTER_API_KEY="sk-..."
# the a2a behavioral probes read their own endpoint: the base URL of the deployed A2A agent
export MUSTER_A2A_ENDPOINT="https://my-agent.example.com"
```

## File layout

```
examples/
  a2a/            manifest.json + cards/ + behavioral-explicit.yaml + behavioral-persona.yaml
  baseline-and-waivers/  HEARTBEAT.md                    # Baseline/waiver demo input
  behave/         manifest.yaml + Soul.md     # Behavioral manifest (needs endpoint)
  claude-subagent/ agents/                    # Claude subagent definitions
  crosslayer/     manifest.yaml + benign/     # Cross-layer composition
  cts/            manifest.yaml + fixtures/   # CTS-1 static fixture suite
  cursor-rules/   rules/                      # Cursor project rules
  heartbeat/      manifest.json + checklists/ + interval-configs/
  memory/         manifest.json + MEMORY.md + USER.md + labels.json
  memory-utilization/  manifest.json + MEMORY.md + USER.md + labels.json
  repo-run/       agents/ + skills/ + tools/  # Copy-to-tempdir init/run flow
  resolve-field-provenance/  Soul.md + base.md + with-state/
  rule-pack/      AGENTS.md + policy.md + rules.yaml
  skills/         manifest.yaml + valid/ + trigger-queries/
  skills-compare/ support-routing.yaml + scripted.mjs + manage-return/ + track-order/
  skills-diff/    saved/ + baseline/ + revision/ + tuning-splits.json + README.md
  skprofile/      manifest.yaml + profiles/ + doctrine/ + agent-profile.schema.yaml
  sop/            manifest.yaml + AGENTS.md   # OpenClaw SOP rules
  soul/           Soul.md                     # RFC-1 Soul.md for check/resolve
  tools/          manifest.json + TOOLS.md + mcp/
```

Recorded endpoint data lives under `fixtures/cassettes/` (seven adapter subdirs: crosslayer, discrimination-control, heartbeat, memory, memory-utilization, skills, sop); no example references a cassette.
