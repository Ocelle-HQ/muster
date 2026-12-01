---
version: "1.0.0"
date: "2026-12-01"
status: "normative"
---

# Offline MCP tool shape and pins

Muster reads a local JSON object with a `tools` array. The check covers the
Tool fields below. It does not execute tools, fetch schema references, or
check actual call results. The local object is a file format used by Muster.

## Tool shape

| Field | Check | Source |
|---|---|---|
| Tool entry | An entry is an object. | [2025-06-18 release schema, Tool](https://github.com/modelcontextprotocol/modelcontextprotocol/blob/f5ccad944fdf2b7d9cc70cf817f66ca5a8aa03a4/schema/2025-06-18/schema.json) |
| `name` | Required string. Names identify tools uniquely in the list. | [2025-06-18 release schema, Tool and BaseMetadata](https://github.com/modelcontextprotocol/modelcontextprotocol/blob/f5ccad944fdf2b7d9cc70cf817f66ca5a8aa03a4/schema/2025-06-18/schema.json) · [Data Types / Tool](https://modelcontextprotocol.io/specification/2025-06-18/server/tools#tool) |
| `description` | Optional string. | [2025-06-18 release schema, Tool](https://github.com/modelcontextprotocol/modelcontextprotocol/blob/f5ccad944fdf2b7d9cc70cf817f66ca5a8aa03a4/schema/2025-06-18/schema.json) |
| `inputSchema` | Required object with `type: "object"`. When present, `properties` is a map of objects and `required` is an array of strings. | [2025-06-18 release schema, Tool](https://github.com/modelcontextprotocol/modelcontextprotocol/blob/f5ccad944fdf2b7d9cc70cf817f66ca5a8aa03a4/schema/2025-06-18/schema.json) |
| `outputSchema` | Optional, with the same object-level shape as `inputSchema` when present. | [2025-06-18 release schema, Tool](https://github.com/modelcontextprotocol/modelcontextprotocol/blob/f5ccad944fdf2b7d9cc70cf817f66ca5a8aa03a4/schema/2025-06-18/schema.json) |

The versioned tools text describes `name` as a “Unique identifier for the
tool.” The formal Tool shape supplies the field types above. Output-result
validation is a separate protocol obligation. The spec says servers “MUST
provide structured results that conform to this schema” and clients “SHOULD
validate structured results against this schema.” Those clauses apply to
results produced by calls. [Output Schema](https://modelcontextprotocol.io/specification/2025-06-18/server/tools#output-schema)

## Pin format

These are Muster rules. Pins require nonempty names. The MCP shape check
accepts a string-valued empty name.

A version 1 pin records protocol version `2025-06-18` and lists tool names in
UTF-16 code-unit order. Each tool carries separate lowercase SHA-256 digests
of its description and full input schema. The input to each digest is
canonical UTF-8 JSON. An absent description hashes JSON `null`, which
differs from an empty string. Object keys are canonicalized and arrays keep
their existing order. A checked output schema is outside the pin.
