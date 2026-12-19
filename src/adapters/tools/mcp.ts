import { readReportInput } from "../../core/report/binding.js";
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

function compareToolNames(left: string, right: string): number {
  return left < right ? -1 : Number(left > right);
}

function digest(value: unknown): string {
  return createHash("sha256").update(canonicalJson(value), "utf8").digest("hex");
}

/** Build a pin only after both protocol shape and the narrower pin policy pass. */
export function buildMcpPin(value: unknown): McpPinResult {
  const descriptor = validateMcpDescriptor(value);
  return descriptor.ok ? pinValidatedTools(descriptor.tools) : descriptor;
}

function pinValidatedTools(validated: readonly McpTool[]): McpPinResult {
  const findings: McpFinding[] = [];
  for (const [index, tool] of validated.entries()) {
    if (tool.name === "") {
      findings.push({
        kind: "mcp-pin-empty-name", index, toolName: tool.name, field: "name",
        message: "Muster pins require a nonempty tool name.", citedRubric: PIN_NAME_POLICY,
      });
    }
  }
  if (findings.length) return { ok: false, findings };

  const tools = validated.map(({ name, description, inputSchema }) => ({
    name, descriptionSha256: digest(description ?? null), inputSchemaSha256: digest(inputSchema),
  }));
  tools.sort((left, right) => compareToolNames(left.name, right.name));
  return { ok: true, pin: { schemaVersion: 1, protocolVersion: "2025-06-18", tools } };
}

export interface McpPinFinding {
  kind: "mcp-pin-tool-added" | "mcp-pin-tool-removed" |
    "mcp-pin-description-changed" | "mcp-pin-input-schema-changed";
  toolName: string;
  field: "tool" | "description" | "inputSchema";
  message: string;
  citedRubric: string;
}

export type McpRunFinding = McpFinding | McpPinFinding;

/** Match the pin writer's strict decoding without changing legacy descriptor reads. */
export async function readMcpJson(path: string): Promise<unknown> {
  const bytes = await readReportInput(path, "fixture");
  const text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  return JSON.parse(text);
}

function hasFields(value: Record<string, unknown>, fields: readonly string[]): boolean {
  return Object.keys(value).length === fields.length && fields.every((field) => Object.hasOwn(value, field));
}

function isPinDigest(value: unknown): value is string {
  return typeof value === "string" && value.length === 64 && /^[a-f0-9]+$/u.test(value);
}

function isPinEntry(value: unknown): value is McpPinEntry {
  return isObject(value) &&
    hasFields(value, ["name", "descriptionSha256", "inputSchemaSha256"]) &&
    typeof value.name === "string" && value.name.length > 0 &&
    isPinDigest(value.descriptionSha256) && isPinDigest(value.inputSchemaSha256);
}

export function parseMcpPin(value: unknown): McpPin {
  if (!isObject(value) || !hasFields(value, ["schemaVersion", "protocolVersion", "tools"]) ||
      value.schemaVersion !== 1 || value.protocolVersion !== "2025-06-18" ||
      !Array.isArray(value.tools) || !value.tools.every(isPinEntry)) {
    throw new Error("Invalid MCP pin: expected a version 1 pin with valid tool names and digests.");
  }
  if (new Set(value.tools.map(({ name }) => name)).size !== value.tools.length) {
    throw new Error("Invalid MCP pin: duplicate tool names.");
  }
  return { schemaVersion: 1, protocolVersion: "2025-06-18", tools: value.tools };
}

function findToolChanges(
  name: string, before: McpPinEntry | undefined, after: McpPinEntry | undefined
): McpPinFinding[] {
  const context = { toolName: name, citedRubric: PIN_NAME_POLICY };
  if (before === undefined) {
    return [{ ...context, kind: "mcp-pin-tool-added", field: "tool", message: "Tool added." }];
  }
  if (after === undefined) {
    return [{ ...context, kind: "mcp-pin-tool-removed", field: "tool", message: "Tool removed." }];
  }

  const findings: McpPinFinding[] = [];
  if (before.descriptionSha256 !== after.descriptionSha256) {
    findings.push({
      ...context, kind: "mcp-pin-description-changed", field: "description", message: "Tool description changed.",
    });
  }
  if (before.inputSchemaSha256 !== after.inputSchemaSha256) {
    findings.push({
      ...context, kind: "mcp-pin-input-schema-changed", field: "inputSchema", message: "Tool input schema changed.",
    });
  }
  return findings;
}

export function compareMcpPin(validated: readonly McpTool[], approved: McpPin): McpRunFinding[] {
  const current = pinValidatedTools(validated);
  if (!current.ok) return current.findings;

  const before = new Map(approved.tools.map((tool) => [tool.name, tool]));
  const after = new Map(current.pin.tools.map((tool) => [tool.name, tool]));
  const names = [...new Set([...before.keys(), ...after.keys()])].sort(compareToolNames);
  return names.flatMap((name) => findToolChanges(name, before.get(name), after.get(name)));
}
