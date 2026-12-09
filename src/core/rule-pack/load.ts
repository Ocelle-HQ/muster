import { createHash } from "node:crypto";
import { constants, type BigIntStats } from "node:fs";
import { lstat, open, realpath } from "node:fs/promises";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { isLocalPackReference, parseRulePack, type RulePackOverride, type RulePackRule } from "./format.js";

const MAX_FILE_BYTES = 1024 * 1024;
const MAX_FILES = 64;
const MAX_DEPTH = 16;
const MAX_ENTRIES = 1000;

export interface LoadedPackRule {
  rule: RulePackRule;
  sha256: string;
}

export interface LoadedRulePack {
  rules: LoadedPackRule[];
  overrides: RulePackOverride[];
}

export type ObserveRulePackInput = (path: string, bytes: Buffer) => void;

function sameFile(left: BigIntStats, right: BigIntStats): boolean {
  return left.dev === right.dev && left.ino === right.ino;
}

function unchanged(original: BigIntStats, current: BigIntStats): boolean {
  return sameFile(original, current) && current.isFile() && current.nlink === 1n &&
    current.size === original.size && current.ctimeNs === original.ctimeNs && current.mtimeNs === original.mtimeNs;
}

async function checkedPath(root: string, path: string, label: string): Promise<BigIntStats> {
  const relativePath = relative(root, path);
  if (!isLocalPackReference(relativePath.split(sep).join("/"))) {
    throw new Error(`${label} must be a local YAML file.`);
  }
  let current = root;
  let info: BigIntStats;
  for (const part of relativePath.split(sep)) {
    current = join(current, part);
    try {
      info = await lstat(current, { bigint: true });
    } catch {
      throw new Error(`${label} could not be located.`);
    }
    if (info.isSymbolicLink()) throw new Error(`${label} cannot use a symbolic link.`);
    if (current !== path && !info.isDirectory()) throw new Error(`${label} needs local parent directories.`);
  }
  const file = info!;
  if (!file.isFile() || file.nlink !== 1n) throw new Error(`${label} must be a regular file without aliases.`);
  if (file.size > BigInt(MAX_FILE_BYTES)) throw new Error(`${label} exceeds the 1 MiB size limit.`);
  if (await realpath(path).catch(() => undefined) !== path) throw new Error(`${label} changed location before reading.`);
  return file;
}

async function readPack(root: string, path: string, label: string): Promise<Buffer> {
  const original = await checkedPath(root, path, label);
  const fd = await open(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0))
    .catch(() => { throw new Error(`${label} could not be opened.`); });
  try {
    if (!unchanged(original, await fd.stat({ bigint: true }))) throw new Error(`${label} changed before reading.`);
    const bytes = Buffer.alloc(Number(original.size) + 1);
    let offset = 0;
    while (offset < bytes.length) {
      const { bytesRead } = await fd.read(bytes, offset, bytes.length - offset, null);
      if (bytesRead === 0) break;
      offset += bytesRead;
    }
    if (offset !== Number(original.size) || !unchanged(original, await fd.stat({ bigint: true })) ||
        !unchanged(original, await checkedPath(root, path, label))) throw new Error(`${label} changed while reading.`);
    return bytes.subarray(0, offset);
  } finally {
    await fd.close();
  }
}

function decode(bytes: Buffer, label: string): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new Error(`${label} must be valid UTF-8.`);
  }
}

const compare = (left: string, right: string) => left < right ? -1 : Number(left > right);

/** Read only the explicit file and its declared local YAML dependencies. */
export async function loadRulePack(entry: string, observe?: ObserveRulePackInput): Promise<LoadedRulePack> {
  const explicit = resolve(entry);
  const root = await realpath(dirname(explicit)).catch(() => { throw new Error("Rule pack directory could not be located."); });
  const packIds = new Set<string>();
  const rules = new Map<string, LoadedPackRule>();
  const overrides = new Map<string, RulePackOverride>();
  const active = new Set<string>();
  const heights = new Map<string, number>();
  let opened = 0;

  async function visit(path: string, label: string, depth: number): Promise<number> {
    if (active.has(path)) throw new Error(`${label} has an extends cycle.`);
    const knownHeight = heights.get(path);
    if (depth + (knownHeight ?? 1) - 1 > MAX_DEPTH) throw new Error("Rule pack exceeds the extends depth limit.");
    if (knownHeight !== undefined) return knownHeight;
    if (++opened > MAX_FILES) throw new Error("Rule pack exceeds the extends file count limit.");
    active.add(path);
    const bytes = await readPack(root, path, label);
    const definition = parseRulePack(decode(bytes, label));
    if (packIds.has(definition.id)) throw new Error(`Rule pack has duplicate pack id ${definition.id}.`);
    packIds.add(definition.id);
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    observe?.(path, bytes);
    let height = 1;
    for (const [index, reference] of definition.extends.entries()) {
      const childPath = join(dirname(path), ...reference.split("/"));
      const childHeight = await visit(childPath, `Rule pack ${definition.id} extends entry ${index + 1}`, depth + 1);
      height = Math.max(height, 1 + childHeight);
    }
    for (const rule of definition.rules) {
      if (rules.has(rule.id)) throw new Error(`Rule pack has duplicate rule ${rule.id}.`);
      rules.set(rule.id, { rule, sha256 });
    }
    for (const override of definition.overrides) {
      if (overrides.has(override.ruleId)) throw new Error(`Rule pack has duplicate override ${override.ruleId}.`);
      overrides.set(override.ruleId, override);
    }
    if (rules.size + overrides.size > MAX_ENTRIES) throw new Error("Rule pack exceeds the aggregate rule and override limit.");
    active.delete(path);
    heights.set(path, height);
    return height;
  }

  await visit(join(root, basename(explicit)), "Rule pack", 1);
  if (rules.size + overrides.size === 0) throw new Error("Rule pack needs at least one rule or override.");
  return {
    rules: [...rules.values()].sort((left, right) => compare(left.rule.id, right.rule.id)),
    overrides: [...overrides.values()].sort((left, right) => compare(left.ruleId, right.ruleId)),
  };
}
