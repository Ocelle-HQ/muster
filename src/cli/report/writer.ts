import { createHash, randomUUID } from "node:crypto";
import { constants, type BigIntStats } from "node:fs";
import { link, lstat, mkdir, open, readFile, rename, stat, unlink, type FileHandle } from "node:fs/promises";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

import { canonicalJson } from "../../core/canonical-json.js";
import { validateReport, type ReportV1 } from "../../core/report/index.js";

export interface ReportIdentity {
  layer: string;
  command: string;
  inputId: string;
  filename: string;
  sourcePath: string;
}

export interface ReportWriteRequest {
  directory: string;
  identity: ReportIdentity;
  report: ReportV1;
}

function sha256(value: string | Buffer): string {
  return createHash("sha256").update(value).digest("hex");
}

function safeLabel(label: string): string {
  const result = label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (result === "") throw new Error("report layer and command must have a filename label");
  return result;
}

function reportFilename(layer: string, command: string, inputId: string): string {
  return `${safeLabel(layer)}-${safeLabel(command)}-${sha256(canonicalJson([layer, command, inputId]))}.json`;
}

function hasCode(error: unknown, code: string): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === code;
}

/**
 * In-root input IDs use the full lexical path relative to the project root
 * (the invocation cwd by default). Same basenames in distinct project
 * directories remain distinct. Outside the root, use only an encoded basename
 * and digest of the source bytes. Equal external names and bytes share a report.
 * Each identity binds its layer and an explicit project/external namespace.
 * A missing external source has its own identity for an already-failed command.
 */
export async function identifyReportInput(
  layer: string,
  command: string,
  inputPath: string,
  projectRoot = process.cwd(),
  isPrivatePath: (value: string) => boolean = () => false
): Promise<ReportIdentity> {
  const sourcePath = resolve(projectRoot, inputPath);
  const withinRoot = relative(resolve(projectRoot), sourcePath);
  const identityLayer = encodeURIComponent(layer);
  let inputId = `${identityLayer}:project:${withinRoot.split(sep).join("/") || "."}`;
  let privateInput: boolean;
  if (isAbsolute(withinRoot) || withinRoot === ".." || withinRoot.startsWith(`..${sep}`)) {
    let digest = "missing";
    try {
      digest = sha256(await readFile(sourcePath));
    } catch (error) {
      if (!hasCode(error, "ENOENT")) throw error;
    }
    const name = basename(sourcePath);
    const encodedName = encodeURIComponent(name);
    inputId = `${identityLayer}:external:${encodedName}:${digest}`;
    privateInput = isPrivatePath(name) || isPrivatePath(encodedName);
  } else {
    privateInput = isPrivatePath(withinRoot.split(sep).join("/"));
  }
  if (privateInput) {
    inputId = `${identityLayer}:private:${sha256(inputId)}`;
  }
  return { layer, command, inputId, filename: reportFilename(layer, command, inputId), sourcePath };
}

async function inspect(path: string): Promise<BigIntStats | undefined> {
  try {
    return await lstat(path, { bigint: true });
  } catch (error) {
    if (hasCode(error, "ENOENT")) return undefined;
    throw error;
  }
}

async function ensureReportDirectory(path: string): Promise<void> {
  const parent = dirname(path);
  if (parent !== path) await ensureReportDirectory(parent);
  let info = await inspect(path);
  if (info === undefined) {
    try {
      await mkdir(path);
    } catch (error) {
      if (!hasCode(error, "EEXIST")) throw error;
    }
    info = await inspect(path);
  }
  if (!info?.isDirectory()) throw new Error(`report output path is not a real directory: ${path}`);
}

async function acquireLock(path: string): Promise<FileHandle> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await open(path, "wx", 0o600);
    } catch (error) {
      if (!hasCode(error, "EEXIST")) throw error;
      if (attempt >= 99) throw new Error("report destination is busy");
      await delay(10);
    }
  }
}

function sameFile(a: BigIntStats, b: BigIntStats): boolean {
  return a.ino === b.ino && a.dev === b.dev;
}

function unchanged(a: BigIntStats, b: BigIntStats | undefined): boolean {
  return b !== undefined && sameFile(a, b) && a.size === b.size &&
    a.mtimeNs === b.mtimeNs && a.ctimeNs === b.ctimeNs && a.nlink === b.nlink;
}

async function sourceStats(sourcePath: string): Promise<BigIntStats | undefined> {
  try {
    return await stat(sourcePath, { bigint: true });
  } catch (error) {
    if (hasCode(error, "ENOENT")) return undefined;
    throw error;
  }
}

function matchesIdentity(value: unknown, identity: ReportIdentity): boolean {
  return typeof value === "object" && value !== null &&
    "command" in value && value.command === identity.command &&
    "inputId" in value && value.inputId === identity.inputId;
}

async function checkExisting(destination: string, identity: ReportIdentity): Promise<BigIntStats | undefined> {
  const existing = await inspect(destination);
  if (existing === undefined) return undefined;
  if (!existing.isFile() || existing.nlink !== 1n) {
    throw new Error("report destination is not an unaliased regular file");
  }
  const source = await sourceStats(identity.sourcePath);
  if (source && sameFile(existing, source)) throw new Error("report destination aliases the source input");

  const file = await open(destination, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
  try {
    if (!unchanged(existing, await file.stat({ bigint: true }))) {
      throw new Error("report destination changed before validation");
    }
    let value: unknown;
    try {
      value = JSON.parse(await file.readFile("utf8"));
    } catch {
      throw new Error("existing report destination is not valid JSON");
    }
    if (!matchesIdentity(value, identity) || !validateReport(value).valid) {
      throw new Error("existing destination is not a valid report for this input and command");
    }
    return existing;
  } finally {
    await file.close();
  }
}

async function closeAndRemove(handle: FileHandle, path: string): Promise<void> {
  try {
    await handle.close();
  } finally {
    await unlink(path);
  }
}

/**
 * Cooperating processes serialize on an exclusive destination lock. The
 * no-clobber link also protects an initially absent path from an unrelated
 * creator. Existing files are rechecked before atomic replacement; portable
 * Node filesystem APIs have no conditional overwrite against an unrelated
 * process concurrently replacing the same existing pathname. A terminated
 * writer may leave a sibling .lock; remove it only after stopping or
 * confirming the absence of all writers for that destination.
 */
export async function writeReport({ directory, identity, report }: ReportWriteRequest): Promise<void> {
  if (identity.filename !== reportFilename(identity.layer, identity.command, identity.inputId) ||
      !matchesIdentity(report, identity)) {
    throw new Error("report identity does not match its destination");
  }
  if (!validateReport(report).valid) throw new Error("report failed v1 validation");
  const targetDirectory = resolve(directory);
  const destination = join(targetDirectory, identity.filename);
  if (relative(identity.sourcePath, destination) === "") {
    throw new Error("report destination is the source input");
  }
  const bytes = canonicalJson(report);
  await ensureReportDirectory(targetDirectory);

  const lockPath = join(targetDirectory, `.${identity.filename}.lock`);
  const lock = await acquireLock(lockPath);
  try {
    const existing = await checkExisting(destination, identity);
    const tempPath = join(targetDirectory, `.${identity.filename}.${randomUUID()}.tmp`);
    const temp = await open(tempPath, "wx", 0o600);
    let publishedByRename = false;
    try {
      await temp.writeFile(bytes, { encoding: "utf8" });
      await temp.close();
      if (existing === undefined) {
        await link(tempPath, destination);
      } else {
        if (!unchanged(existing, await inspect(destination))) {
          throw new Error("report destination changed before publication");
        }
        await rename(tempPath, destination);
        publishedByRename = true;
      }
    } finally {
      if (!publishedByRename) await closeAndRemove(temp, tempPath);
    }
  } finally {
    await closeAndRemove(lock, lockPath);
  }
}
