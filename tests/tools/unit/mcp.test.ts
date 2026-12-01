import { describe, expect, it } from "vitest";
import { buildMcpPin, validateMcpDescriptor } from "../../../src/adapters/tools/mcp.js";
import { canonicalJson } from "../../../src/core/canonical-json.js";

const inputSchema = { type: "object" };
const search = { name: "search", description: "Find a record.", inputSchema };

function pin(...tools: unknown[]) {
  const result = buildMcpPin({ tools });
  if (!result.ok) throw new Error(JSON.stringify(result.findings));
  return result.pin;
}

describe("MCP Tool shape", () => {
  it("accepts a string-valued empty name as shape, with the separate pin policy citation", () => {
    const descriptor = { tools: [{ name: "", inputSchema }] };
    expect(validateMcpDescriptor(descriptor)).toMatchObject({ ok: true, tools: [{ name: "" }] });
    expect(buildMcpPin(descriptor)).toEqual({
      ok: false,
      findings: [{
        kind: "mcp-pin-empty-name", index: 0, toolName: "", field: "name",
        message: "Muster pins require a nonempty tool name.",
        citedRubric: "docs/rubric/tools-mcp-pinning.md#pin-format",
      }],
    });
  });

  it("accepts valid schema surface fields and unconstrained nested schema data", () => {
    expect(validateMcpDescriptor({ tools: [{
      name: "search tool",
      inputSchema: { type: "object", properties: { query: { type: "string" } }, required: ["query"], additionalProperties: false },
      outputSchema: { type: "object", properties: { count: { type: "integer" } }, required: ["count"] },
    }] })).toMatchObject({ ok: true });
  });

  it.each([
    [null, "tool", "mcp-tool-shape"],
    [{ inputSchema }, "name", "mcp-tool-name"],
    [{ ...search, name: 7 }, "name", "mcp-tool-name"],
    [{ ...search, description: null }, "description", "mcp-tool-description"],
    [{ name: "search" }, "inputSchema", "mcp-input-schema"],
    [{ ...search, inputSchema: [] }, "inputSchema", "mcp-input-schema"],
    [{ ...search, inputSchema: { type: "array" } }, "inputSchema.type", "mcp-input-schema"],
    [{ ...search, inputSchema: { type: "object", properties: { query: true } } }, "inputSchema.properties", "mcp-input-schema"],
    [{ ...search, inputSchema: { type: "object", required: [1] } }, "inputSchema.required", "mcp-input-schema"],
    [{ ...search, outputSchema: null }, "outputSchema", "mcp-output-schema"],
    [{ ...search, outputSchema: {} }, "outputSchema.type", "mcp-output-schema"],
    [{ ...search, outputSchema: { type: "object", properties: [] } }, "outputSchema.properties", "mcp-output-schema"],
    [{ ...search, outputSchema: { type: "object", required: "result" } }, "outputSchema.required", "mcp-output-schema"],
  ])("rejects malformed %j at %s with the pinned schema citation", (tool, field, kind) => {
    expect(validateMcpDescriptor({ tools: [tool] })).toEqual({
      ok: false,
      findings: [expect.objectContaining({
        field, kind, index: 0,
        citedRubric: "https://github.com/modelcontextprotocol/modelcontextprotocol/blob/f5ccad944fdf2b7d9cc70cf817f66ca5a8aa03a4/schema/2025-06-18/schema.json",
      })],
    });
  });

  it("reports one duplicate-name finding with the versioned identity clause", () => {
    expect(validateMcpDescriptor({ tools: [search, search, search] })).toEqual({
      ok: false,
      findings: [expect.objectContaining({
        kind: "mcp-tool-name-duplicate", toolName: "search", field: "name",
        citedRubric: "https://modelcontextprotocol.io/specification/2025-06-18/server/tools#tool",
      })],
    });
  });

  it("rejects wrappers other than a local tools object", () => {
    expect(() => validateMcpDescriptor([])).toThrow('with a "tools" array');
    expect(() => validateMcpDescriptor({ result: { tools: [] } })).toThrow('with a "tools" array');
  });
});

describe("canonical MCP pins", () => {
  const searchWithQuery = {
    ...search,
    inputSchema: { type: "object", properties: { query: { type: "string", minLength: 2 } } },
  };

  it("sorts tools and canonicalizes nested object keys", () => {
    const list = { name: "list", inputSchema };
    const reorderedSearch = {
      ...searchWithQuery,
      inputSchema: { properties: { query: { minLength: 2, type: "string" } }, type: "object" },
    };
    const first = pin(searchWithQuery, list);
    expect(first.tools.map(({ name }) => name)).toEqual(["list", "search"]);
    expect(canonicalJson(pin(list, reorderedSearch))).toBe(canonicalJson(first));
  });

  it("hashes the complete input schema independently of description and excludes output schema", () => {
    const [original] = pin(searchWithQuery).tools;
    const [description] = pin({ ...searchWithQuery, description: "Find a record!" }).tools;
    const [schema] = pin({
      ...searchWithQuery,
      inputSchema: { ...searchWithQuery.inputSchema, properties: { query: { type: "string", minLength: 3 } } },
    }).tools;
    expect(description.inputSchemaSha256).toBe(original.inputSchemaSha256);
    expect(description.descriptionSha256).not.toBe(original.descriptionSha256);
    expect(schema.inputSchemaSha256).not.toBe(original.inputSchemaSha256);
    expect(schema.descriptionSha256).toBe(original.descriptionSha256);
    expect(pin({ ...searchWithQuery, outputSchema: { type: "object" } })).toEqual(pin(searchWithQuery));
  });

  it("keeps an absent description distinct from an empty string", () => {
    const [absent] = pin({ name: "search", inputSchema }).tools;
    const [empty] = pin({ name: "search", inputSchema, description: "" }).tools;
    expect(absent.descriptionSha256).not.toBe(empty.descriptionSha256);
  });
});
