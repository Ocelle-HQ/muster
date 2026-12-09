import { isAlias, isMap, isPair, isScalar, isSeq, parseDocument, visit } from "yaml";
import { portableComponents } from "../report/finding-policy.js";
import type { Level } from "../report/types.js";
import { matchesRulePackPath, type FrontMatterSchema, type RulePackRule } from "./format.js";
import type { LoadedPackRule } from "./load.js";

export const MAX_RULE_PACK_MARKDOWN_BYTES = 1024 * 1024;
const MAX_FRONT_MATTER_DEPTH = 16;
const MAX_FRONT_MATTER_NODES = 4096;
const MAX_SCHEMA_WORK = 100000;
const MAX_TEXT_WORK = 64 * 1024 * 1024;

export interface RulePackFinding {
  ruleId: string;
  level: Level;
  citation: string;
  sha256: string;
  message: string;
  logicalPath?: string;
  line?: number;
}

/** Decode once so RFC checking can reuse the original text while matchers normalize their own view. */
export function decodeRulePackMarkdown(bytes: Buffer): string {
  if (bytes.length > MAX_RULE_PACK_MARKDOWN_BYTES) throw new Error("Rule pack Markdown exceeds the 1 MiB size limit.");
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    throw new Error("Rule pack Markdown must be valid UTF-8.");
  }
}

function codePoints(text: string): number {
  let count = 0;
  for (const _ of text) count++;
  return count;
}

interface Span {
  start: number;
  end: number;
}

interface Section extends Span {
  line: number;
  level: number;
}

interface MarkdownBody {
  body: Span;
  firstLine: number;
  frontMatter?: string;
  unclosedFrontMatter?: boolean;
}

function markdownBody(source: string): MarkdownBody {
  const opening = /^---[ \t]*(?:\n|$)/u.exec(source);
  if (!opening) return { body: { start: 0, end: source.length }, firstLine: 1 };

  let start = opening[0].length;
  let line = 2;
  while (start < source.length) {
    const newline = source.indexOf("\n", start);
    const end = newline === -1 ? source.length : newline;
    const text = source.slice(start, end);
    if (/^(?:---|\.\.\.)[ \t]*$/u.test(text)) {
      return {
        body: { start: newline === -1 ? end : end + 1, end: source.length }, firstLine: line + 1,
        frontMatter: source.slice(opening[0].length, start),
      };
    }
    start = end + 1;
    line++;
  }
  return { body: { start: source.length, end: source.length }, firstLine: line, unclosedFrontMatter: true };
}

function headingTitle(raw: string): string {
  const title = raw.trim();
  let end = title.length;
  while (end > 0 && title[end - 1] === "#") end--;
  const before = title[end - 1];
  return end === 0 || before === " " || before === "\t" ? title.slice(0, end).trimEnd() : title;
}

function scanFence(text: string) {
  let start = 0;
  while (start < 3 && text[start] === " ") start++;
  const marker = text[start];
  if (marker !== "`" && marker !== "~") return undefined;

  let end = start + 1;
  while (text[end] === marker) end++;
  const length = end - start;
  if (length < 3) return undefined;
  return { marker, length, tail: text.slice(end) };
}

function sectionsIn(source: string, document: MarkdownBody): Map<string, Section[]> {
  const sections = new Map<string, Section[]>();
  const openSections: Section[] = [];
  let fence: { marker: string; length: number } | undefined;
  let start = document.body.start;
  let line = document.firstLine;

  while (start < source.length) {
    const newline = source.indexOf("\n", start);
    const end = newline === -1 ? source.length : newline;
    const next = newline === -1 ? end : end + 1;
    const text = source.slice(start, end);
    const fenceLine = scanFence(text);
    if (fence) {
      if (fenceLine && fenceLine.marker === fence.marker && fenceLine.length >= fence.length &&
          /^[ \t]*$/u.test(fenceLine.tail)) fence = undefined;
    } else if (fenceLine && (fenceLine.marker === "~" || !fenceLine.tail.includes("`"))) {
      fence = { marker: fenceLine.marker, length: fenceLine.length };
    } else {
      const heading = /^ {0,3}(#{1,6})(?:[ \t]+(.*)|$)/su.exec(text);
      if (heading) {
        const level = heading[1]!.length;
        while (openSections.length && openSections.at(-1)!.level >= level) openSections.pop()!.end = start;
        const title = headingTitle(heading[2] ?? "");
        const section = { level, line, start: next, end: source.length };
        openSections.push(section);
        const matches = sections.get(title);
        if (matches) matches.push(section);
        else sections.set(title, [section]);
      }
    }
    start = next;
    line++;
  }
  return sections;
}

class FrontMatterLimit extends Error {}

type FrontMatter = { kind: "value"; value: unknown } | { kind: "missing" | "malformed" };

function frontMatterOf(document: MarkdownBody): FrontMatter {
  if (document.unclosedFrontMatter) return { kind: "malformed" };
  if (document.frontMatter === undefined) return { kind: "missing" };
  try {
    const parsed = parseDocument(document.frontMatter, { uniqueKeys: true, merge: false });
    if (parsed.errors.length || parsed.warnings.length) return { kind: "malformed" };
    let nodes = 0;
    visit(parsed, (_key, node, ancestry) => {
      const depth = ancestry.filter(parent => isMap(parent) || isSeq(parent)).length +
        Number(isMap(node) || isSeq(node));
      if (++nodes > MAX_FRONT_MATTER_NODES || depth > MAX_FRONT_MATTER_DEPTH) {
        throw new FrontMatterLimit("Rule pack front matter exceeds its depth or node limit.");
      }
      if (isAlias(node) || (isPair(node) && (!isScalar(node.key) || typeof node.key.value !== "string"))) {
        throw new Error("Unsupported YAML node.");
      }
    });
    return { kind: "value", value: parsed.toJS({ maxAliasCount: 0 }) };
  } catch (error) {
    if (error instanceof FrontMatterLimit) throw error;
    if (error instanceof RangeError) throw new FrontMatterLimit("Rule pack front matter exceeds its depth or node limit.");
    return { kind: "malformed" };
  }
}

function mapping(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && Object.getPrototypeOf(value) === Object.prototype;
}

function satisfies(value: unknown, schema: FrontMatterSchema, charge: (work?: number) => void): boolean {
  charge();
  switch (schema.type) {
    case "null": return value === null;
    case "number": return typeof value === "number" && Number.isFinite(value);
    case "integer": return typeof value === "number" && Number.isInteger(value);
    case "string":
    case "boolean": return typeof value === schema.type;
    case "array": return Array.isArray(value) && value.every(item => satisfies(item, schema.items, charge));
    case "object":
      if (!mapping(value)) return false;
      charge((schema.required?.length ?? 0) + Object.keys(schema.properties).length);
      return (schema.required ?? []).every(key => Object.hasOwn(value, key)) &&
        Object.entries(schema.properties).every(([key, member]) => !Object.hasOwn(value, key) || satisfies(value[key], member, charge));
  }
}

function memberPath(prefix: string, parts: readonly string[]): string {
  return prefix + parts.map(part => `[${JSON.stringify(part)}]`).join("");
}

function schemaFinding(
  parsed: FrontMatter, path: readonly string[], schema: FrontMatterSchema, charge: (work?: number) => void,
): string | undefined {
  if (parsed.kind !== "value") {
    return parsed.kind === "missing" ? "Selected front matter is missing." : "Malformed front matter.";
  }
  let value = parsed.value;
  for (const key of path) {
    charge();
    if (!mapping(value) || !Object.hasOwn(value, key)) return "Selected front matter property is missing.";
    value = value[key];
  }
  return satisfies(value, schema, charge) ? undefined : "Selected front matter does not match the declared schema.";
}

/** Evaluate one admitted file using only the supplied Markdown bytes and declared rules. */
export function evaluateRulePack(
  markdown: string, path: string, layer: RulePackRule["layer"], rules: readonly LoadedPackRule[],
): RulePackFinding[] {
  if (Buffer.byteLength(markdown, "utf8") > MAX_RULE_PACK_MARKDOWN_BYTES) throw new Error("Rule pack Markdown exceeds the 1 MiB size limit.");
  const parts = portableComponents(path);
  if (!parts || parts.length > 64 || codePoints(path) > 1024) throw new Error("Rule pack needs a bounded project-relative Markdown path.");

  const selected = rules.filter(({ rule }) => rule.layer === layer && matchesRulePackPath(rule.target.path, path))
    .sort((left, right) => left.rule.id < right.rule.id ? -1 : Number(left.rule.id > right.rule.id));
  if (selected.length === 0) return [];
  const source = markdown.replace(/^\uFEFF/u, "").replace(/\r\n?/gu, "\n");
  const document = markdownBody(source);
  const sections = sectionsIn(source, document);
  const lengths = new Map<Span, number>();
  let frontMatter: FrontMatter | undefined;
  let schemaWork = 0;
  let textWork = 0;
  const chargeSchema = (work = 1) => {
    schemaWork += work;
    if (schemaWork > MAX_SCHEMA_WORK) throw new Error("Rule pack front-matter schema exceeds its aggregate work limit.");
  };

  const findings: RulePackFinding[] = [];
  for (const { rule, sha256 } of selected) {
    const { matcher, target } = rule;
    const emit = (message: string, logicalPath?: string, line?: number) => {
      findings.push({ ruleId: rule.id, level: rule.level, citation: rule.citation, sha256, message,
        ...(logicalPath !== undefined && { logicalPath }), ...(line !== undefined && { line }) });
    };

    if (matcher.kind === "front-matter-schema") {
      frontMatter ??= frontMatterOf(document);
      const path = target.frontMatterPath ?? [];
      const message = schemaFinding(frontMatter, path, matcher.schema, chargeSchema);
      if (message) emit(message, memberPath("frontMatter", path), frontMatter.kind === "missing" ? undefined : 1);
      continue;
    }
    if (matcher.kind === "required-section") {
      const heading = matcher.heading.trim();
      if (!sections.has(heading)) emit("Required heading is missing.", memberPath("section", [heading]));
      continue;
    }
    const heading = target.section?.trim();
    const logicalPath = heading === undefined ? undefined : memberPath("section", [heading]);
    const matches = heading === undefined ? undefined : sections.get(heading);
    if (heading !== undefined && matches?.length !== 1) {
      emit(matches === undefined ? "Selected section is missing." : "Selected section is ambiguous.", logicalPath);
      continue;
    }
    const section = matches?.[0];
    const span = section ?? document.body;
    const body = source.slice(span.start, span.end);
    let length = lengths.get(span);
    if (length === undefined) {
      length = codePoints(body);
      lengths.set(span, length);
    }
    textWork += length;
    if (textWork > MAX_TEXT_WORK) throw new Error("Rule pack text matchers exceed their aggregate work limit.");
    if (matcher.kind === "max-length") {
      if (length > matcher.length) emit("Selected text exceeds the declared length.", logicalPath, section?.line);
    } else {
      const includes = body.includes(matcher.text.replace(/\r\n?/gu, "\n"));
      if (includes !== (matcher.kind === "required-text")) {
        emit(includes ? "Forbidden literal text is present." : "Required literal text is missing.", logicalPath, section?.line);
      }
    }
  }
  return findings;
}
