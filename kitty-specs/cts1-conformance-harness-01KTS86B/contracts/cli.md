# CLI Contract: `muster` (@garrison-hq/muster)

One binary, four subcommands. Global flags: `--mode <strict|permissive>` (default `strict`), `--json` (machine output to stdout, logs to stderr).

## Exit codes (uniform)
- `0` — command ran, result conforming / all cases passed
- `1` — command ran, violations found / ≥1 case failed
- `2` — execution error (unreadable file, bad manifest, endpoint unreachable for an entire run)

## `muster check <soul.md> [--profile <p>] [--state <s>]`
Static conformance of one document. Stdout: §25.1 ConformanceReport JSON (with `--json`) or human-readable summary. Never touches the network (NFR-003).

## `muster resolve <soul.md> [--profile <p>] [--state <s>] --output-format <canonical-json|json|yaml>`
Prints the effective configuration. `canonical-json` is the CTS-1-normative byte-stable form (Appendix F.2 requires this option to exist); `json` is pretty-printed; `yaml` is convenience, non-normative. Errors → report on stderr, exit 1.

## `muster cts run <manifest.yaml> [--filter <id-glob>]`
Runs the fixture suite. Per-case PASS/FAIL lines + aggregate; `--json` emits `CtsCaseResult[]`. Exit 1 if any case fails its expectation (including: expected-to-fail fixture that passes).

## `muster behave run <manifest.yaml> [--base-url <url>] [--model <m>] [--temperature <t>] [--runs <n>]`
Runs behavioral cases. Endpoint: `--base-url`/`--model` override manifest `endpoint` block; API key only from `MUSTER_API_KEY` (fallback `OPENAI_API_KEY`), never from a flag or file. Temperature default: omit field from request (model default), record `"default"` in transcripts. Output: per-case verdicts; `--json` emits `CaseVerdict[]` with full transcripts (FR-023). Endpoint unreachable mid-suite: case errors, remaining cases continue, exit 1.

## Non-goals
No `init`, no generators, no watch mode, no config file discovery — manifest paths are explicit arguments.

## Versioned report files

For a verdict-producing command, add `--report <directory>` to write a canonical JSON side file. This applies to `check` and the `run` commands for CTS, behave, memory, memory-utilization, crosslayer, A2A, heartbeat, skills, SOP, tools and skprofile. `resolve` produces a document and has no report flags. The optional format list currently accepts only `json`.

Legacy stdout, stderr and exit status retain their existing byte-level contract on successful writing, including replay wrappers, canonical adapter output and diagnostics. A write failure is diagnosed on stderr while preserving the command's verdict and exit status. The file carries top-level `schemaVersion` and `toolVersion`. Validate it with the published structural schema and semantic validator. `--report-include-transcripts` opts into sanitized transcript content. `--report-include-timing` enables the designated nondeterministic object. Endpoint and credential values remain excluded in both modes. The report contract and golden fixtures are documented in [the evidence model](../../../docs/rubric/report-evidence-model.md).
