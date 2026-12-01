import { isAlias, isPair, isScalar, parseDocument, visit } from "yaml";
import { globComponents, matchPath, portableComponents } from "../report/finding-policy.js";
import type { Level } from "../report/types.js";

type PackLayer = "markdown" | "rfc1";
type ScalarType = "string" | "number" | "integer" | "boolean" | "null";

export type FrontMatterSchema =
  | { type: ScalarType }
  | { type: "array"; items: FrontMatterSchema }
  | { type: "object"; properties: Record<string, FrontMatterSchema>; required?: string[] };

export type RuleMatcher =
  | { kind: "required-section"; heading: string }
  | { kind: "required-text" | "forbidden-text"; text: string }
  | { kind: "front-matter-schema"; schema: FrontMatterSchema }
  | { kind: "max-length"; length: number };

export interface RulePackRule {
  id: string;
  layer: PackLayer;
  target: { kind: "markdown"; path: string; section?: string; frontMatterPath?: string[] };
  matcher: RuleMatcher;
  level: Level;
  citation: string;
}

export interface RulePackOverride {
  ruleId: string;
  level: Level;
}

export interface RulePackDefinition {
  schemaVersion: "1";
  id: string;
  extends: string[];
  rules: RulePackRule[];
  overrides: RulePackOverride[];
}

const slug = /^[a-z][a-z0-9-]{0,62}$/u;
const publicId = /^(?:org\.)?[a-z][a-z0-9-]{0,62}\/[a-z][a-z0-9-]{0,62}$/u;
const overrideId = /^rfc1\/§[1-9][0-9]*(?:\.[0-9]+)*$/u;
const scalars = ["string", "number", "integer", "boolean", "null"] as const;
const level = (value: unknown): value is Level => value === "error" || value === "warning" || value === "note";
const object = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function exact(value: Record<string, unknown>, required: readonly string[], optional: readonly string[] = []): boolean {
  return required.every(key => Object.hasOwn(value, key)) &&
    Object.keys(value).every(key => required.includes(key) || optional.includes(key));
}

function text(value: unknown, limit: number): value is string {
  return typeof value === "string" && value.trim() !== "" && Array.from(value).length <= limit;
}

function packGlob(path: unknown): string[] | undefined {
  if (!text(path, 256)) return undefined;
  const parts = globComponents(path);
  return parts && parts.length <= 64 ? parts : undefined;
}

export function matchesRulePackPath(glob: string, path: string): boolean {
  if (!text(path, 1024)) return false;
  const pattern = packGlob(glob);
  const parts = portableComponents(path);
  return pattern !== undefined && parts !== undefined && parts.length <= 64 && matchPath(pattern, parts);
}

export function isLocalPackReference(value: unknown): value is string {
  if (!text(value, 1024) || !/\.ya?ml$/iu.test(value) || /[:*?"<>|]/u.test(value)) return false;
  const parts = portableComponents(value);
  return parts !== undefined && parts.length <= 64 &&
    parts.every(part => !/[ .]$/u.test(part) && !/^(?:con|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³])(?:\.|$)/iu.test(part));
}

function strings(value: unknown, maximum: number, length: number): value is string[] {
  return Array.isArray(value) && value.length <= maximum && value.every(item => text(item, length));
}

function schema(value: unknown, label: string, depth = 1): FrontMatterSchema {
  const invalid = () => new Error(`${label} has an invalid front-matter schema.`);
  if (depth > 16 || !object(value) || typeof value.type !== "string") throw invalid();
  const scalar = scalars.find(type => type === value.type);
  if (scalar && exact(value, ["type"])) return { type: scalar };
  if (value.type === "array" && exact(value, ["type", "items"])) {
    return { type: "array", items: schema(value.items, label, depth + 1) };
  }
  if (value.type === "object" && exact(value, ["type", "properties"], ["required"]) && object(value.properties)) {
    const properties = value.properties;
    const required = value.required;
    if (required !== undefined && (!strings(required, 1000, 256) ||
        new Set(required).size !== required.length || !required.every(key => Object.hasOwn(properties, key)))) {
      throw invalid();
    }
    const entries = Object.entries(properties);
    if (entries.length > 1000 || entries.some(([key]) => !text(key, 256))) throw invalid();
    return { type: "object", properties: Object.fromEntries(
      entries.map(([key, member]) => [key, schema(member, label, depth + 1)]),
    ), ...(required !== undefined && { required }) };
  }
  throw invalid();
}

function matcher(value: unknown, label: string): RuleMatcher {
  if (object(value)) {
    const { kind } = value;
    if (kind === "required-section" && exact(value, ["kind", "heading"]) && text(value.heading, 256)) {
      return { kind, heading: value.heading };
    }
    if ((kind === "required-text" || kind === "forbidden-text") && exact(value, ["kind", "text"]) && text(value.text, 4096)) {
      return { kind, text: value.text };
    }
    if (kind === "front-matter-schema" && exact(value, ["kind", "schema"])) {
      return { kind, schema: schema(value.schema, label) };
    }
    if (kind === "max-length" && exact(value, ["kind", "length"]) && typeof value.length === "number" &&
        Number.isSafeInteger(value.length) && value.length >= 0) return { kind, length: value.length };
  }
  throw new Error(`${label} has an unknown or invalid matcher.`);
}

function rule(value: unknown, index: number, pack: string): RulePackRule {
  const id = object(value) ? value.id : undefined;
  const label = `Rule ${typeof id === "string" && publicId.test(id) ? id : index + 1}`;
  if (!object(value) || !exact(value, ["id", "layer", "target", "matcher", "level", "citation"])) {
    throw new Error(`${label} needs exactly id, layer, target, matcher, level and citation.`);
  }
  const prefix = `org.${pack}/`;
  if (typeof id !== "string" || !id.startsWith(prefix) || !slug.test(id.slice(prefix.length))) {
    throw new Error(`${label} must use the declaring pack's org. namespace.`);
  }
  if ((value.layer !== "markdown" && value.layer !== "rfc1") || !level(value.level) || !text(value.citation, 4096)) {
    throw new Error(`${label} has an invalid layer, level or citation.`);
  }
  const at = value.target;
  if (!object(at) || !exact(at, ["kind", "path"], ["section", "frontMatterPath"]) || at.kind !== "markdown") {
    throw new Error(`${label} needs a Markdown target.`);
  }
  if (typeof at.path !== "string" || !packGlob(at.path)) throw new Error(`${label} has an invalid path glob.`);
  const test = matcher(value.matcher, label);
  const section = at.section;
  const frontMatterPath = at.frontMatterPath;
  if ((section !== undefined && (!text(section, 256) || test.kind === "required-section" || test.kind === "front-matter-schema")) ||
      (frontMatterPath !== undefined && (test.kind !== "front-matter-schema" ||
       !strings(frontMatterPath, 16, 256) || frontMatterPath.length === 0))) {
    throw new Error(`${label} has an invalid selector for its matcher.`);
  }
  return { id, layer: value.layer, level: value.level, citation: value.citation, matcher: test,
    target: { kind: "markdown", path: at.path, ...(section !== undefined && { section }),
      ...(frontMatterPath !== undefined && { frontMatterPath }) } };
}

function override(value: unknown, index: number): RulePackOverride {
  if (!object(value) || !exact(value, ["ruleId", "level"]) || !text(value.ruleId, 128) ||
      !overrideId.test(value.ruleId) || !level(value.level)) {
    throw new Error(`Override ${index + 1} needs an exact cited RFC rule ID and valid level.`);
  }
  return { ruleId: value.ruleId, level: value.level };
}

function packItems<T>(value: unknown, label: string, parse: (entry: unknown, index: number) => T): T[] {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 1000) throw new Error(`Rule pack ${label} must be a bounded array.`);
  return value.map((entry, index) => parse(entry, index));
}

export function parseRulePack(source: string): RulePackDefinition {
  let value: unknown;
  try {
    const parsed = parseDocument(source, { uniqueKeys: true, merge: false });
    if (parsed.errors.length || parsed.warnings.length) throw new Error("Unsupported YAML.");
    let nodes = 0;
    visit(parsed, (_key, node, path) => {
      if (++nodes > 100000 || path.length > 96 || isAlias(node)) throw new Error("Unsupported YAML.");
      // Native object conversion can collapse distinct YAML keys into the same string.
      if (isPair(node) && (!isScalar(node.key) || typeof node.key.value !== "string")) {
        throw new Error("YAML mapping keys must be strings.");
      }
    });
    value = parsed.toJS({ maxAliasCount: 0 });
  } catch {
    throw new Error("Invalid rule pack YAML. Use one bounded document with distinct string keys and no aliases or merges.");
  }
  if (!object(value) || !exact(value, ["schemaVersion", "id"], ["extends", "rules", "overrides"]) ||
      value.schemaVersion !== "1" || typeof value.id !== "string" || !slug.test(value.id)) {
    throw new Error("Rule pack needs schemaVersion 1 and a valid id with no unknown keys.");
  }
  const id = value.id;
  const extensions = value.extends === undefined ? [] : value.extends;
  if (!Array.isArray(extensions) || extensions.length > 64 || !extensions.every(isLocalPackReference)) {
    throw new Error("Rule pack extends must list relative local YAML paths.");
  }
  return { schemaVersion: "1", id, extends: extensions,
    rules: packItems(value.rules, "rules", (entry, index) => rule(entry, index, id)),
    overrides: packItems(value.overrides, "overrides", override) };
}
