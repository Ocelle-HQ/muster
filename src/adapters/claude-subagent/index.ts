import { lstat, readdir } from "node:fs/promises";
import { join, parse, resolve, sep } from "node:path";
import { readReportInput } from "../../core/report/binding.js";
import { isMap, isScalar, parseDocument } from "yaml";

const rubric = "https://github.com/Ocelle-HQ/muster/blob/main/docs/rubric/claude-subagent.md";
const knownFields = new Set([
  "name", "description", "tools", "disallowedTools", "model", "permissionMode",
  "maxTurns", "autoCompactWindow", "skills", "mcpServers", "hooks", "memory",
  "background", "omitClaudeMd", "effort", "isolation", "color", "initialPrompt",
  "experimental",
]);

const enums = {
  permissionMode: {
    rule: "permission-mode",
    values: ["default", "acceptEdits", "auto", "dontAsk", "bypassPermissions", "plan", "manual"],
  },
  memory: { rule: "memory", values: ["user", "project", "local"] },
  effort: { rule: "effort", values: ["low", "medium", "high", "xhigh", "max"] },
  isolation: { rule: "isolation", values: ["worktree"] },
  color: { rule: "color", values: ["red", "blue", "green", "yellow", "purple", "orange", "pink", "cyan"] },
} as const;

type Rule =
  | "encoding" | "frontmatter" | "yaml" | "name-required" | "description-required"
  | "name-leading-dash" | "name-colon" | "name-length" | "unknown-field" | "duplicate-name"
  | (typeof enums)[keyof typeof enums]["rule"];

export interface ClaudeSubagentFinding {
  rule: Rule;
  helpUri: string;
  severity: "error" | "warning";
  path: string;
  message: string;
  field?: string;
  relatedPaths?: string[];
}

function compare(left: string, right: string): number {
  if (left < right) return -1;
  if (left > right) return 1;
  return 0;
}

function finding(
  path: string,
  rule: Rule,
  severity: ClaudeSubagentFinding["severity"],
  message: string,
  field?: string,
): ClaudeSubagentFinding {
  return { path, rule, severity, helpUri: `${rubric}#${rule}`, message, ...(field === undefined ? {} : { field }) };
}

async function resolveDirectory(directory: string): Promise<string> {
  if (directory.trim() === "") throw new Error("An explicit agent directory is required.");
  const absolute = resolve(directory);
  const { root } = parse(absolute);
  let current = root;
  for (const segment of absolute.slice(root.length).split(sep).filter(Boolean)) {
    current = join(current, segment);
    if (!(await lstat(current)).isDirectory()) {
      throw new Error("The agent directory must be a directory without symbolic links.");
    }
  }
  return absolute;
}

async function markdownPaths(directory: string): Promise<string[]> {
  const paths: string[] = [];
  const pending = [""];
  while (pending.length > 0) {
    const current = pending.pop();
    if (current === undefined) break;
    for (const entry of await readdir(join(directory, current), { withFileTypes: true })) {
      if (!entry.isDirectory() && !(entry.isFile() && entry.name.endsWith(".md"))) continue;
      const path = current ? `${current}/${entry.name}` : entry.name;
      const stat = await lstat(join(directory, path));
      if (stat.isDirectory()) pending.push(path);
      if (stat.isFile() && entry.name.endsWith(".md")) paths.push(path);
    }
  }
  return paths.sort(compare);
}

function checkName(path: string, name: unknown, findings: ClaudeSubagentFinding[]): string | undefined {
  if (typeof name !== "string" || name.trim().length === 0) {
    findings.push(finding(path, "name-required", "error", "Expected a nonempty name.", "name"));
    return undefined;
  }
  const startingCount = findings.length;
  if (name.startsWith("-")) {
    findings.push(finding(path, "name-leading-dash", "error", "The name starts with a dash.", "name"));
  }
  if (name.includes(":")) {
    findings.push(finding(path, "name-colon", "error", "The name contains a colon.", "name"));
  }
  if (Array.from(name).length > 256) {
    findings.push(finding(path, "name-length", "error", "The name exceeds 256 characters.", "name"));
  }
  return findings.length === startingCount ? name : undefined;
}

function checkFields(path: string, fields: ReadonlyMap<string, unknown>, findings: ClaudeSubagentFinding[]): string | undefined {
  const name = checkName(path, fields.get("name"), findings);
  const description = fields.get("description");
  if (typeof description !== "string" || description.trim().length === 0) {
    findings.push(finding(path, "description-required", "error", "Expected a nonempty description.", "description"));
  }
  for (const field of fields.keys()) {
    if (!knownFields.has(field)) {
      findings.push(finding(path, "unknown-field", "warning", `Unrecognized frontmatter field "${field}".`, field));
    }
  }
  for (const [field, { rule, values }] of Object.entries(enums)) {
    if (fields.has(field) && !values.some((value) => value === fields.get(field))) {
      findings.push(finding(path, rule, "warning", `Field "${field}" must use one of: ${values.join(", ")}.`, field));
    }
  }
  return name;
}

function checkDocument(path: string, bytes: Buffer, findings: ClaudeSubagentFinding[]): string | undefined {
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    findings.push(finding(path, "encoding", "error", "Expected a UTF-8 Markdown file."));
    return undefined;
  }

  const lines = text.split(/\r?\n/u);
  const closing = lines.indexOf("---", 1);
  if (lines[0] !== "---" || closing < 0) {
    findings.push(finding(path, "frontmatter", "error", "Expected YAML frontmatter between literal delimiter lines at the top of the file."));
    return undefined;
  }

  const document = parseDocument(lines.slice(1, closing).join("\n"), { uniqueKeys: true });
  const fields = new Map<string, unknown>();
  const invalidYaml = "Expected a YAML mapping with distinct string keys.";
  if (document.errors.length > 0 || !isMap(document.contents)) {
    findings.push(finding(path, "yaml", "error", invalidYaml));
    return undefined;
  }
  // Read scalar AST nodes directly. Alias expansion and body evaluation are unnecessary.
  for (const { key, value } of document.contents.items) {
    if (!isScalar(key) || typeof key.value !== "string") {
      findings.push(finding(path, "yaml", "error", invalidYaml));
      return undefined;
    }
    fields.set(key.value, isScalar(value) ? value.value : undefined);
  }

  return checkFields(path, fields, findings);
}

/** Check Markdown definitions in a stable local directory tree. Filesystem failures reject the check. */
export async function checkClaudeSubagentDirectory(directory: string): Promise<ClaudeSubagentFinding[]> {
  const root = await resolveDirectory(directory);
  const findings: ClaudeSubagentFinding[] = [];
  const byName = new Map<string, string[]>();

  for (const path of await markdownPaths(root)) {
    const name = checkDocument(path, await readReportInput(join(root, path), "checked-file"), findings);
    if (name !== undefined) {
      const paths = byName.get(name) ?? [];
      paths.push(path);
      byName.set(name, paths);
    }
  }
  for (const paths of byName.values()) {
    const [path] = paths;
    if (path !== undefined && paths.length > 1) {
      findings.push({
        ...finding(path, "duplicate-name", "error", `Multiple files declare the same name: ${paths.join(", ")}.`, "name"),
        relatedPaths: paths,
      });
    }
  }

  return findings.sort((left, right) =>
    compare(left.path, right.path) || compare(left.rule, right.rule) || compare(left.field ?? "", right.field ?? ""),
  );
}
