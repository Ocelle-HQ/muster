# Research and red feasibility

Base `0a224abb7d6d61912a01d916cd6e81285120e40e` builds tools drift from a reduced map. `src/adapters/tools/drift.ts:276–317` keeps a name and parameter properties/required list, dropping descriptions, raw input schema shape and output schema. The adapter runner in `src/adapters/tools/index.ts:239–277` then runs lint/drift and optional selection. The CLI's `doToolsRun` serializes results and invokes the current report projector. These are sufficient offline seams.

## Observed red

In an isolated archive of the base, a scratch manifest pointed at the existing well-formed TOOLS.md and matching MCP descriptor. Under pinned Node 22.23.5 and a fetch-denying preload, the actual source CLI emitted byte-identical stdout and stderr with exit 0 for (1) unchanged descriptor, (2) changed description, and (3) inputSchema type set to array. All invocations used identical paths. `tools pin ... --out ...` returned exit 2 with “unknown command”. Raw captures are in evidence/. This establishes absent opt-in functionality without claiming a legacy defect.

## Normative source and exact boundaries

- [2025-06-18 Tools, Data Types / Tool](https://modelcontextprotocol.io/specification/2025-06-18/server/tools#tool) defines “`name`: Unique identifier for the tool”, “`inputSchema`: JSON Schema defining expected parameters” and “`outputSchema`: Optional JSON Schema defining expected output structure.”
- The official [release-tag schema JSON](https://github.com/modelcontextprotocol/modelcontextprotocol/blob/f5ccad944fdf2b7d9cc70cf817f66ca5a8aa03a4/schema/2025-06-18/schema.json) has Tool.required = inputSchema/name, name.type = string, required inputSchema.type = object, and the same object constraint for optional outputSchema. Its `properties` entries are objects and optional `required` items are strings. The pinned [TypeScript schema, Tool and BaseMetadata](https://github.com/modelcontextprotocol/modelcontextprotocol/blob/f5ccad944fdf2b7d9cc70cf817f66ca5a8aa03a4/schema/2025-06-18/schema.ts) corroborates. Tool.description is optional and a string when present in the schema. No normative name character set or nonempty length was found in that pinned shape. Uniqueness follows the prose; do not invent a name regex.
- [2025-06-18 Tools, Output Schema](https://modelcontextprotocol.io/specification/2025-06-18/server/tools#output-schema) says servers “MUST provide structured results that conform to this schema” and clients “SHOULD validate structured results against this schema.” Those clauses apply to actual tool results. The offline check verifies the schema field shape, not live conformance. The pinned formal schema, rather than a fabricated prose MUST, grounds the required-name/type checks.
- Bare `{tools:[...]}` is the accepted local projection of a tool list, not a JSON-RPC envelope. Pin encoding/version, digests, stable ordering and file-only behavior are Muster policy. No runtime upstream document/schema fetch is required.

## Fixture prerequisites

The existing report fixture generator feeds tools.json to Markdown and JUnit parity gates and the twelve-source merged stack. The latter pins aggregate counts. A changed tools producer must update tools.json, tools.md, tools.junit.xml, merged/stack.json and merged/stack.junit.xml, with the exact stack count checked by tests/report/merge-release.test.ts. Preserve other fixture bytes. The base already has Markdown, JUnit and merger support. The change remains distinct from release repair #143 and report binding #144.
