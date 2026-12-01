# Local MCP validation and pin contract

## Input and command

`muster tools pin <descriptor.json> --out <pin.json>` reads a local JSON
object with a `tools` array. The same accepted descriptor shape supplies an
opted-in manifest case. No JSON-RPC envelopes, OpenAI registry arrays, network
fetches, schema dereferences or tool execution are part of the MCP check.

A tool has a string name and a required `inputSchema` object whose type is
`"object"`. When present, `outputSchema` has the same object-level shape.
When present, the schema's `properties` is an object of object values and
`required` is an array of strings. The optional description must be a string
when present. Cite the published release's Tool field definitions for these
checks, and the spec's uniqueness prose for duplicate exact names. Muster's
pin workflow additionally rejects an empty name so its identifier is meaningful
and compatible with existing drift handling. Do not assign a regex or length
limit to normative MCP. Additional description/schema content remains data.
This is surface-shape validation, not a deep JSON Schema meta-validator or
validation of a tool's output.

An existing `tools run` manifest case opts in with an `mcp` mapping:

```yaml
cases:
  - id: local-tool-review
    toolsFilePath: ../TOOLS.md
    envDescriptorPath: current-tools.json
    mcp:
      pinPath: tools.pin.json
```

Omit pinPath or set `mcp: {}` for shape validation only. Resolve pinPath
relative to the manifest. An opted-in case requires envDescriptorPath and
cannot configure selectionScenarioPaths. Non-opted cases keep their original
output and routing. A mixed manifest can still run existing legacy selection
cases under its existing conditions.

## Stable pin and comparison

`{schemaVersion:1,protocolVersion:"2025-06-18",tools:[...]}`. Each entry has
`name`, `descriptionSha256`, and `inputSchemaSha256`. Use lowercase
64-character SHA-256 of UTF-8 repository canonical JSON. Encode absent
description as JSON null, distinct from an empty string. Hash the entire input
schema with canonical object ordering. Arrays retain authored order. Output
schema is shape-checked and remains outside the pin. Sort tool names by UTF-16
code units, reject duplicates in descriptors and pins, and emit the existing
canonical UTF-8 serializer's bytes with no BOM or trailing newline. Pin
artifacts contain only names and hashes from the descriptor. No raw description,
schema, or machine path is copied into a pin.

Write a completed sibling temporary and publish atomically with an exclusive
destination claim. Refuse existing destinations, including aliases to inputs.
Clean temporary state on failure. Review a replacement by generating to a new
path, inspecting differences, and updating the approved pin separately.

Compare by exact name. Emit one added or removed finding per name and one
finding per changed covered field on shared names. A description-only change
and an input-only change have different rule IDs. Stable ordering uses name and
rule/field. Render name strings without injecting display controls. Findings
contain names, rule/field, safe message and the relevant normative or house
citation, without raw description/schema or pin hashes.

## Outcomes and report

Legacy lint and drift run as usual for valid opted-in descriptors. If valid JSON
contains malformed MCP tool entries, report those entries while retaining lint,
skip drift for the invalid descriptor, and make the case fail. MCP validation
or pin findings remain a failing gate even if legacy `expect: fail` is present.
Unsupported wrapper, unreadable/malformed files, invalid opt-in configuration,
malformed pin and output collisions are execution errors. `tools run` uses
0/1/2 for clean/findings/execution errors; `tools pin` uses 0 for a written pin,
1 for rejected Tool fields and 2 for execution failure. Error paths must not
write a new pin or alter any supplied file.

Add optional `mcpReport` only for opted-in native cases. Existing lint/drift
objects retain their fields and meaning. Use the existing report layer
`tools`, a stable rule ID per kind, and ordinary findings. For named findings,
base the stable discriminator on case ID, tool name, finding code and field,
with no array index, raw prefix, absolute path or content digest in fingerprints.
Use the case/descriptor pointer for unnamed invalid entries and document their
position-dependent identity. A pin issue cannot be a silent pass, and the
legacy report for a non-opted invocation remains byte-identical.
