import { createHash } from "node:crypto";
import { canonicalJson } from "../../core/canonical-json.js";

const MCP_TOOL_SCHEMA = "https://github.com/modelcontextprotocol/modelcontextprotocol/blob/f5ccad944fdf2b7d9cc70cf817f66ca5a8aa03a4/schema/2025-06-18/schema.json";
const MCP_TOOL_IDENTITY = "https://modelcontextprotocol.io/specification/2025-06-18/server/tools#tool";
const PIN_NAME_POLICY = "docs/rubric/tools-mcp-pinning.md#pin-format";

export interface McpFinding {
  kind: "mcp-tool-shape" | "mcp-tool-name" | "mcp-tool-name-duplicate" |
    "mcp-tool-description" | "mcp-input-schema" | "mcp-output-schema" | "mcp-pin-empty-name";
  index: number;
  toolName?: string;
  field: string;
  message: string;
  citedRubric: string;
}

interface McpTool {
  name: string;
  description?: string;
  inputSchema: Record<string, unknown>;
}

type McpValidation =
  | { ok: true; tools: McpTool[] }
  | { ok: false; findings: McpFinding[] };

interface McpPinEntry {
  name: string;
  descriptionSha256: string;
  inputSchemaSha256: string;
}

interface McpPin {
  schemaVersion: 1;
  protocolVersion: "2025-06-18";
  tools: McpPinEntry[];
}

type McpPinResult =
  | { ok: true; pin: McpPin }
  | { ok: false; findings: McpFinding[] };

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function checkSchema(
  schema: unknown,
  field: "inputSchema" | "outputSchema",
  context: Pick<McpFinding, "index" | "toolName">,
  findings: McpFinding[]
): schema is Record<string, unknown> {
  const kind = field === "inputSchema" ? "mcp-input-schema" : "mcp-output-schema";
  const issue = (name: string, message: string) => {
    findings.push({ ...context, kind, field: name, message, citedRubric: MCP_TOOL_SCHEMA });
  };

  if (!isObject(schema)) {
    issue(field, "Expected a JSON Schema object.");
    return false;
  }
  if (schema.type !== "object") issue(field + ".type", 'Expected the schema type "object".');
  if (schema.properties !== undefined &&
      (!isObject(schema.properties) || !Object.values(schema.properties).every(isObject))) {
    issue(field + ".properties", "Expected an object with object-valued properties.");
  }
  if (schema.required !== undefined &&
      (!Array.isArray(schema.required) || !schema.required.every(value => typeof value === "string"))) {
    issue(field + ".required", "Expected an array of strings.");
  }
  return true;
}

function readTool(raw: unknown, index: number, findings: McpFinding[]): McpTool | undefined {
  if (!isObject(raw)) {
    findings.push({
      kind: "mcp-tool-shape", index, field: "tool", message: "Expected a tool object.",
      citedRubric: MCP_TOOL_SCHEMA,
    });
    return;
  }

  const name = typeof raw.name === "string" ? raw.name : undefined;
  const context = { index, ...(name !== undefined && { toolName: name }) };
  if (name === undefined) {
    findings.push({
      kind: "mcp-tool-name", index, field: "name", message: "Expected a tool name string.",
      citedRubric: MCP_TOOL_SCHEMA,
    });
  }

  const description = raw.description;
  if (description !== undefined && typeof description !== "string") {
    findings.push({
      ...context, kind: "mcp-tool-description", field: "description",
      message: "Expected a description string when present.", citedRubric: MCP_TOOL_SCHEMA,
    });
  }
  const inputSchema = raw.inputSchema;
  const hasInputSchema = checkSchema(inputSchema, "inputSchema", context, findings);
  if (raw.outputSchema !== undefined) checkSchema(raw.outputSchema, "outputSchema", context, findings);

  if (name !== undefined && hasInputSchema) {
    return { name, inputSchema, ...(typeof description === "string" && { description }) };
  }
}

function checkNames(entries: readonly unknown[], findings: McpFinding[]): void {
  const names = new Set<string>();
  const duplicateNames = new Set<string>();

  for (const [index, raw] of entries.entries()) {
    if (!isObject(raw) || typeof raw.name !== "string") continue;
    const name = raw.name;
    if (names.has(name) && !duplicateNames.has(name)) {
      duplicateNames.add(name);
      findings.push({
        index, toolName: name, kind: "mcp-tool-name-duplicate", field: "name",
        message: "Tool names must be unique.", citedRubric: MCP_TOOL_IDENTITY,
      });
    }
    names.add(name);
  }
}

/** Inspect the local Tool-list projection without resolving or evaluating schemas. */
export function validateMcpDescriptor(value: unknown): McpValidation {
  if (!isObject(value) || !Array.isArray(value.tools)) {
    throw new Error('Expected a local MCP descriptor object with a "tools" array.');
  }

  const findings: McpFinding[] = [];
  const tools: McpTool[] = [];
  for (const [index, raw] of value.tools.entries()) {
    const tool = readTool(raw, index, findings);
    if (tool !== undefined) tools.push(tool);
  }
  checkNames(value.tools, findings);
  return findings.length ? { ok: false, findings } : { ok: true, tools };
}

function digest(value: unknown): string {
  return createHash("sha256").update(canonicalJson(value), "utf8").digest("hex");
}

/** Build a pin only after both protocol shape and the narrower pin policy pass. */
export function buildMcpPin(value: unknown): McpPinResult {
  const descriptor = validateMcpDescriptor(value);
  if (!descriptor.ok) return descriptor;

  const findings: McpFinding[] = [];
  for (const [index, tool] of descriptor.tools.entries()) {
    if (tool.name === "") {
      findings.push({
        kind: "mcp-pin-empty-name", index, toolName: tool.name, field: "name",
        message: "Muster pins require a nonempty tool name.", citedRubric: PIN_NAME_POLICY,
      });
    }
  }
  if (findings.length) return { ok: false, findings };

  const tools = descriptor.tools.map(({ name, description, inputSchema }) => ({
    name, descriptionSha256: digest(description ?? null), inputSchemaSha256: digest(inputSchema),
  }));
  tools.sort((left, right) => left.name < right.name ? -1 : Number(left.name > right.name));
  return { ok: true, pin: { schemaVersion: 1, protocolVersion: "2025-06-18", tools } };
}
