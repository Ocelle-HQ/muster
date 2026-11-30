import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { parse } from "yaml";
import { parseSkill } from "./index.js";
import type { ToolDefinition } from "./types.js";
import { validateNameAndDescription } from "./validate.js";

interface CompareCandidate {
  name: string;
  description: string;
  descriptionSha256: string;
}

interface CompareQuery {
  id: string;
  text: string;
  expected: string;
}

export interface CompareManifest {
  candidates: CompareCandidate[];
  tools: ToolDefinition[];
  queries: CompareQuery[];
  runs: number;
}

export class CompareManifestError extends Error {}

const reservedLabels = new Set(["none", "ambiguous"]);
const manifestKeys = new Set(["version", "candidates", "queries", "runs"]);
const queryKeys = new Set(["id", "text", "expected"]);

function requireMapping(value: unknown, context: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new CompareManifestError(`${context} must be a mapping`);
  }
  return value as Record<string, unknown>;
}

function rejectUnknownKeys(
  mapping: Record<string, unknown>,
  allowed: ReadonlySet<string>,
  context: string
): void {
  for (const key of Object.keys(mapping)) {
    if (!allowed.has(key)) {
      throw new CompareManifestError(`${context} has unknown key ${JSON.stringify(key)}`);
    }
  }
}

function requireNonblankString(value: unknown, context: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new CompareManifestError(`${context} must be a nonblank string`);
  }
  return value;
}

function readManifest(path: string, context: string): unknown {
  let yaml: string;
  try {
    yaml = readFileSync(path, "utf8");
  } catch (cause) {
    throw new CompareManifestError(`${context} could not read: ${(cause as Error).message}`, { cause });
  }
  try {
    return parse(yaml);
  } catch (cause) {
    throw new CompareManifestError(`${context} has invalid YAML: ${(cause as Error).message}`, { cause });
  }
}

function readCandidate(skillDir: string, context: string): CompareCandidate {
  let doc;
  try {
    doc = parseSkill(skillDir);
  } catch (cause) {
    throw new CompareManifestError(`${context} could not load SKILL.md: ${(cause as Error).message}`, { cause });
  }

  const frontmatter = requireMapping(doc.frontmatter, `${context} frontmatter`);
  const violation = validateNameAndDescription(frontmatter, doc.skillDir)[0];
  if (violation) {
    throw new CompareManifestError(`${context} ${violation.path}: ${violation.message}`);
  }

  // The shared validation guarantees both raw field values are strings.
  const { name, description } = frontmatter as { name: string; description: string };
  if (reservedLabels.has(name)) {
    throw new CompareManifestError(`${context} uses reserved name ${JSON.stringify(name)}`);
  }
  return {
    name,
    description,
    descriptionSha256: createHash("sha256").update(description, "utf8").digest("hex"),
  };
}

/** Load and validate all comparison inputs before any request is dispatched. */
export function loadCompareManifest(path: string): CompareManifest {
  const absolutePath = resolve(path);
  const context = `manifest ${JSON.stringify(absolutePath)}`;
  const manifest = requireMapping(readManifest(absolutePath, context), context);
  rejectUnknownKeys(manifest, manifestKeys, context);

  if (manifest.version !== 1) {
    throw new CompareManifestError(`${context} version must be 1`);
  }
  if (!Array.isArray(manifest.candidates) || manifest.candidates.length < 2) {
    throw new CompareManifestError(`${context} candidates must be a list of at least two directories`);
  }
  if (!Array.isArray(manifest.queries) || manifest.queries.length === 0) {
    throw new CompareManifestError(`${context} queries must be a nonempty list`);
  }
  const runs = manifest.runs === undefined ? 3 : manifest.runs;
  if (typeof runs !== "number" || !Number.isSafeInteger(runs) || runs < 1) {
    throw new CompareManifestError(`${context} runs must be a positive safe integer`);
  }

  if (BigInt(runs) * BigInt(manifest.queries.length) > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new CompareManifestError(`${context} runs × queries must not exceed ${Number.MAX_SAFE_INTEGER}`);
  }

  const candidateNames = new Set<string>();
  const manifestDir = dirname(absolutePath);
  const candidates = manifest.candidates.map((value: unknown, index): CompareCandidate => {
    const field = `${context} candidates[${index + 1}]`;
    const directory = requireNonblankString(value, field);
    const candidateContext = `${field} (${JSON.stringify(directory)})`;
    const candidate = readCandidate(resolve(manifestDir, directory), candidateContext);
    if (candidateNames.has(candidate.name)) {
      throw new CompareManifestError(`${candidateContext} has duplicate name ${JSON.stringify(candidate.name)}`);
    }
    candidateNames.add(candidate.name);
    return candidate;
  });

  const queryIds = new Set<string>();
  const queries = manifest.queries.map((value: unknown, index): CompareQuery => {
    const field = `${context} queries[${index + 1}]`;
    const query = requireMapping(value, field);
    rejectUnknownKeys(query, queryKeys, field);
    const id = requireNonblankString(query.id, `${field}.id`);
    const text = requireNonblankString(query.text, `${field}.text`);
    const expected = requireNonblankString(query.expected, `${field}.expected`);
    if (queryIds.has(id)) {
      throw new CompareManifestError(`${field}.id has duplicate query ID ${JSON.stringify(id)}`);
    }
    if (!candidateNames.has(expected) && !reservedLabels.has(expected)) {
      throw new CompareManifestError(`${field} (${JSON.stringify(id)}) has unknown expected route ${JSON.stringify(expected)}`);
    }
    queryIds.add(id);
    return { id, text, expected };
  });

  const tools: ToolDefinition[] = candidates.map(({ name, description }) => ({
    type: "function",
    function: { name, description },
  }));
  return { candidates, tools, queries, runs };
}
