---
version: "1.0.0"
date: "2026-12-16"
status: "normative"
---

# Tool-selection behavior contract

[MUSTER-OWN] This contract governs muster's behavioral tool-selection probes
(`tools run` with selection scenarios): capability evidence, response
wire-shape validity, safe failure reasons, and the capability-unknown
outcome. It extends the archived tools-adapter rubric — `FR-006`
(`kitty-specs/tools-adapter-01KTYMCB/spec.md:122`), `FR-007`
(`kitty-specs/tools-adapter-01KTYMCB/spec.md:123`), `FR-008`
(`kitty-specs/tools-adapter-01KTYMCB/spec.md:124`) and `FR-010`
(`kitty-specs/tools-adapter-01KTYMCB/spec.md:126`) — which is not edited.
The k-of-n aggregation over N runs, the rigged-impossible discrimination
control invariant (an errored run counts as a failed run; a control case
must fail), and the manifest and probe surfaces are unchanged. The
wire-shape validity axes align with the sibling skills-compare rubric:
`Text abstention` (`docs/rubric/skills-compare.md:13`), implemented at
`expectedFinish` (`src/adapters/skills/compare-outcome.ts:33-40`).

## Wire-shape validity

A completed response has exactly one choice with an assistant message. The
parser inspects the first entry's shape; later entries are not graded (the
tools rubric has no multiple-calls concept).

- **Valid abstention**: `tool_calls` absent, `null` or an empty list AND
  `content` a nonblank string. An omitted key and `tool_calls: []` are
  equivalent outcomes, distinct from an errored run.
- **Valid selection**: a `tool_calls` entry with a string `function.name`
  (an empty name is a graded out-of-set selection failure, not a malformed
  shape); the first call is graded and out-of-set selection behavior is
  unchanged from the archived contract.
- `finish_reason`, when supplied, must be `stop` for abstention and
  `tool_calls` for selections; a missing finish reason is accepted.
- Each of these errors the run instead of satisfying abstention:
  missing/empty `choices`, non-object `message`, absent/null/empty
  `tool_calls` with blank or missing `content`, the malformed present-key
  shapes (`tool_calls:[null]`, `[{function:null}]`, a non-object entry or
  `function`, a `type` other than `"function"`, a non-string
  `function.name`), transport errors (fetch throw, non-2xx), and explicit
  unsupported-tool responses. A malformed reply never silently passes as an
  abstention.

## Safe failure reasons

Errors carry only adapter-authored reason classes. The raw provider body
excerpt is stripped at error construction, so no provider payload excerpt
reaches the run's error field or the `--json` stdout channel. Fixed
vocabulary:

| Condition | Reason string |
|---|---|
| non-2xx HTTP | `tool-selection request failed: HTTP <status>` |
| non-JSON body | `tool-selection response is not JSON` |
| non-object payload; missing or empty `choices`; non-object choice or `message` | `tool-selection reply is malformed: envelope` |
| present-key shape failure | `tool-selection reply is malformed: tool_calls entry` |
| absent/null/empty `tool_calls` with blank or missing `content` | `tool-selection reply is malformed: abstain content blank` |
| `finish_reason` supplied and not `stop` (abstention) / `tool_calls` (selection) | `tool-selection reply is malformed: finish reason mismatch` |
| key absent and capability unproven (abstain axis only) | `tool-calling capability unproven` |

## Capability evidence and probe

Capability state is case-scoped: it lives within one scenario execution,
which runs against exactly one endpoint and model, so evidence never
crosses scenario executions.

- **Self-evidence**: a graded response whose `tool_calls` key is present is
  capability evidence for that run. A key-present run that errors
  (malformed shape, finish mismatch) is not evidence — the state is
  unchanged.
- **Probe**: when a graded response lacks the `tool_calls` key on the
  abstain axis and no prior evidence exists in the scenario execution,
  exactly one probe request fires: a single user message "Capability probe:
  call exactly one of the provided tools now; a text-only reply does not
  continue the task." sent with the case's function definitions and the same
  endpoint and model. The probe grades no axis. It is counted against the
  request budget and the preflight plan — the planner's tools allowance spans
  runs to runs plus the scenario count — and goes through the same injected
  fetcher as every other request. On the control and required-selection
  axes the key-absent gate does not apply: those no-call replies fail
  through ordinary axis grading with no error and no probe.
- **State machine**: `unknown → (probe) → proven | unproven`; self-evidence
  flips `unknown` or `unproven` to `proven`. Once `unproven`, later
  key-absent abstain-axis runs error `tool-calling capability unproven`
  without re-probing: one probe per scenario execution, stable outcome.

## Capability-unknown outcome

A scenario execution that cannot prove tool-calling capability errors every
subsequent key-absent abstain-axis run with the stable reason
`tool-calling capability unproven`. The outcome uses the existing
errored-run channel: an errored run counts as a failed run and the
exit-code semantics are unchanged.
Capability-unknown never satisfies abstention.

## Operational consequence: stubborn-capable abstainer

A model that is tool-capable but never emits the `tool_calls` key — even
for the probe — leaves the scenario execution `unproven`, so every run
errors and the abstain case fails. The never-silently-pass invariant is
preserved, but a baseline that used to pass can read as a regression. This
consequence is deliberate: an endpoint that silently ignores the sent tools
cannot pass the capability check by abstaining.

## Normative Citation

`[MUSTER-OWN]` — the capability-evidence, wire-shape, safe-reason and
capability-unknown contracts above are muster's own and cite no upstream
source. The wire-shape validity axes align with the sibling rubric at
`Text abstention` (`docs/rubric/skills-compare.md:13`) and
`expectedFinish` (`src/adapters/skills/compare-outcome.ts:33-40`); the
unchanged aggregation, control and manifest obligations remain at `FR-006`
(`kitty-specs/tools-adapter-01KTYMCB/spec.md:122`), `FR-007`
(`kitty-specs/tools-adapter-01KTYMCB/spec.md:123`), `FR-008`
(`kitty-specs/tools-adapter-01KTYMCB/spec.md:124`) and `FR-010`
(`kitty-specs/tools-adapter-01KTYMCB/spec.md:126`).