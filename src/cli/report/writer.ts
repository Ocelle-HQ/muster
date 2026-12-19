import { caseFileName } from "../../core/cassette/store.js";
import { projectReportArtifacts, replayCassetteDigest, type ReportInputObservation } from "../../core/report/binding.js";
import { lookupReportAuthority } from "../../core/report/authority.js";
import type { ReportExecutionObservation } from "../../core/report/executions.js";
import type { ExecutionMethod, ReportExecution, ReportExecutionModel, ReportSuiteBinding, Rule } from "../../core/report/types.js";
import type { StaticProjection } from "./static.js";
import { createHash, randomUUID } from "node:crypto";
import { constants, type BigIntStats } from "node:fs";
import { link, lstat, mkdir, open, readFile, rename, stat, unlink, type FileHandle } from "node:fs/promises";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

import { canonicalJson } from "../../core/canonical-json.js";
import { renderJUnit, renderSARIF, validateReport, type ReportV1 } from "../../core/report/index.js";
import { hasMarkdownIdentity, renderMarkdown } from "../../core/report/markdown.js";

import { hasJUnitIdentity } from "../../core/report/projections/junit.js";

import { hasSARIFIdentity } from "../../core/report/projections/sarif.js";

export const reportFormats = ["json", "md", "junit", "sarif"] as const;
export type ReportFormat = typeof reportFormats[number];

export const reportSuffix: Record<ReportFormat, string> = { json: ".json", md: ".md", junit: ".junit.xml", sarif: ".sarif" };
const serializers: Record<ReportFormat, (report: ReportV1) => string> = {
  json: canonicalJson, md: renderMarkdown, junit: renderJUnit, sarif: renderSARIF,
};

export interface ReportIdentity {
  layer: string;
  command: string;
  inputId: string;
  filename: string;
  sourcePath: string;
}

export interface ReportWriteRequest {
  directory: string;
  formats?: readonly ReportFormat[];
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
  isPrivatePath: (value: string) => boolean = () => false,
  observedDigest?: string,
): Promise<ReportIdentity> {
  const sourcePath = resolve(projectRoot, inputPath);
  const withinRoot = relative(resolve(projectRoot), sourcePath);
  const identityLayer = encodeURIComponent(layer);
  let inputId = `${identityLayer}:project:${withinRoot.split(sep).join("/") || "."}`;
  let privateInput: boolean;
  if (isAbsolute(withinRoot) || withinRoot === ".." || withinRoot.startsWith(`..${sep}`)) {
    let digest = observedDigest;
    if (digest === undefined) {
      try {
        digest = sha256(await readFile(sourcePath));
      } catch (error) {
        if (!hasCode(error, "ENOENT")) throw error;
        digest = "missing";
      }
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

export async function ensureReportDirectory(path: string): Promise<void> {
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

interface PreparedOutput {
  format: ReportFormat;
  filename: string;
  destination: string;
  bytes: string;
}

async function checkExisting(
  { destination, format }: PreparedOutput,
  identity: ReportIdentity,
  report: ReportV1
): Promise<BigIntStats | undefined> {
  const existing = await inspect(destination);
  if (existing === undefined) return undefined;
  if (!existing.isFile() || existing.nlink !== 1n) {
    throw new Error("report destination is not an unaliased regular file");
  }
  const source = await sourceStats(identity.sourcePath);
  if (source && sameFile(existing, source)) throw new Error("report destination aliases the source input");

  const file = await open(destination,
    constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0));
  try {
    if (!unchanged(existing, await file.stat({ bigint: true }))) {
      throw new Error("report destination changed before validation");
    }
    if (format === "md") {
      if (!hasMarkdownIdentity(await file.readFile(), report)) {
        throw new Error("existing destination is not an intact Markdown report for this input and command");
      }
      return existing;
    }
    if (format === "junit") {
      if (!hasJUnitIdentity(await file.readFile(), report)) {
        throw new Error("existing destination is not an intact JUnit report for this input and command");
      }
      return existing;
    }
    if (format === "sarif") {
      if (!hasSARIFIdentity(await file.readFile(), report)) {
        throw new Error("existing destination is not an intact SARIF report for this input and command");
      }
      return existing;
    }
    let value: unknown;
    try {
      const bytes = await file.readFile();
      value = JSON.parse(new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes));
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

interface OwnedFile {
  path: string;
  handle: FileHandle;
}

async function stillOwned({ handle, path }: OwnedFile): Promise<boolean> {
  const opened = await handle.stat({ bigint: true });
  const current = await inspect(path);
  return current !== undefined && sameFile(opened, current);
}

async function closeAndRemove(file: OwnedFile): Promise<void> {
  try {
    if (await stillOwned(file)) await unlink(file.path);
  } finally {
    await file.handle.close();
  }
}

async function cleanup(files: readonly OwnedFile[]): Promise<void> {
  const results = await Promise.allSettled(files.map(closeAndRemove));
  const failure = results.find(result => result.status === "rejected");
  if (failure) throw failure.reason;
}

interface StagedOutput {
  file: OwnedFile;
  lock: OwnedFile;
  snapshot: BigIntStats;
  destination: string;
  existing: BigIntStats | undefined;
}

async function publish(staged: StagedOutput): Promise<void> {
  const { file, lock, snapshot, destination, existing } = staged;
  if (!await stillOwned(lock)) throw new Error("report lock changed before publication");
  if (existing !== undefined && !unchanged(existing, await inspect(destination))) {
    throw new Error("report destination changed before publication");
  }
  if (!unchanged(snapshot, await file.handle.stat({ bigint: true })) || !unchanged(snapshot, await inspect(file.path))) {
    throw new Error("staged report changed before publication");
  }
  if (existing === undefined) await link(file.path, destination);
  else await rename(file.path, destination);
}

/**
 * Cooperating processes serialize on exclusive destination locks. Each
 * sibling is preflighted and staged before publishing any format.
 * The no-clobber link protects initially absent paths from racing creators.
 * Open handles pin staged files and locks through publication and cleanup.
 * The identity checks assume a trusted directory: Node has no conditional
 * link, rename or unlink when an unrelated process can exchange pathnames.
 * After a crash, remove an abandoned lock only when
 * all writers for its destination have stopped.
 */
export async function writeReport({ directory, identity, report, formats = ["json"] }: ReportWriteRequest): Promise<void> {
  if (identity.filename !== reportFilename(identity.layer, identity.command, identity.inputId) ||
      !matchesIdentity(report, identity)) {
    throw new Error("report identity does not match its destination");
  }
  if (!validateReport(report).valid) throw new Error("report failed v1 validation");

  const targetDirectory = resolve(directory);
  const selected = reportFormats.filter(format => formats.includes(format));
  if (selected.length === 0) throw new Error("report has no output format");
  const outputs = selected.map((format): PreparedOutput => {
    const filename = identity.filename.slice(0, -5) + reportSuffix[format];
    const destination = join(targetDirectory, filename);
    if (relative(identity.sourcePath, destination) === "") {
      throw new Error("report destination is the source input");
    }
    return { format, filename, destination, bytes: serializers[format](report) };
  });
  await ensureReportDirectory(targetDirectory);

  const locked: { output: PreparedOutput; lock: OwnedFile }[] = [];
  const temporaries: OwnedFile[] = [];
  try {
    for (const output of outputs) {
      const path = join(targetDirectory, `.${output.filename}.lock`);
      locked.push({ output, lock: { path, handle: await acquireLock(path) } });
    }

    const checked = [];
    for (const { output, lock } of locked) {
      checked.push({ output, lock, existing: await checkExisting(output, identity, report) });
    }

    const staged: StagedOutput[] = [];
    for (const { output, lock, existing } of checked) {
      const path = join(targetDirectory, `.${output.filename}.${randomUUID()}.tmp`);
      const handle = await open(path, "wx", 0o600);
      const file = { path, handle };
      temporaries.push(file);
      await handle.writeFile(output.bytes, { encoding: "utf8" });
      const snapshot = await handle.stat({ bigint: true });
      staged.push({ file, lock, snapshot, destination: output.destination, existing });
    }

    for (const entry of staged) await publish(entry);
  } finally {
    try {
      await cleanup(temporaries);
    } finally {
      await cleanup(locked.map(({ lock }) => lock));
    }
  }
}

/** Assemble evidence while the originating case order and private read paths remain available. */
export function bindOriginalSuite(
  suite: StaticProjection["suites"][number], identity: ReportIdentity, root: string,
  producer: {toolName:string; toolVersion:string}, rules: readonly Rule[],
  inputs: readonly ReportInputObservation[], observations: readonly ReportExecutionObservation[],
  privateText: (value:string)=>boolean, allowModel: (value:string)=>boolean, includeModel: boolean, verifiedProfileSchema?: string,
  packRevisions?: ReadonlyMap<string, string>,
): ReportSuiteBinding {
  const artifacts = projectReportArtifacts(inputs, input => {
    // A symlink followed by ".." can reach a different file than lexical normalization.
    if (input.path.split(sep).includes("..")) return "opaque:"+input.sha256;
    const path = relative(root,input.path).split(sep).join("/");
    if (path && !isAbsolute(path) && path !== ".." && !path.startsWith("../") && !privateText(path)) return path;
    if (resolve(input.path) === identity.sourcePath) return identity.inputId;
    const name = basename(input.path);
    return !privateText(name) && path.startsWith("../") ? "external:"+encodeURIComponent(name)+":"+input.sha256
      : "private:"+input.sha256;
  });
  const grouped = new Map<string,{row:ReportExecution; files:Set<string>; models:Map<string,ReportExecutionModel>}>();
  const methods = new Set<ExecutionMethod>();
  for (const event of observations) {
    const {caseIndex,method,model} = event;
    if (caseIndex !== undefined && (!suite.cases[caseIndex] || suite.cases[caseIndex].status === "skipped")) continue;
    methods.add(method);
    if (caseIndex === undefined) continue;
    const key = canonicalJson([caseIndex,method]);
    const entry = grouped.get(key) ?? {row:{caseIndex,method},files:new Set<string>(),models:new Map<string,ReportExecutionModel>()};
    grouped.set(key,entry);
    if (method === "replay" && event.cassetteLookup && event.cassetteCaseId) entry.files.add(caseFileName(event.cassetteCaseId));
    if (includeModel && model) {
      const requestedModel = model.requestedModel && allowModel(model.requestedModel) ? model.requestedModel : undefined;
      const sampling = model.sampling && Object.fromEntries(Object.entries(model.sampling).filter(([k,v]) =>
        ["temperature","topP","seed"].includes(k) && typeof v === "number" && Number.isFinite(v) && (k !== "seed" || Number.isSafeInteger(v))));
      const kept = {role:model.role, ...(requestedModel && {requestedModel}), ...(sampling && Object.keys(sampling).length && {sampling})};
      if (kept.requestedModel || kept.sampling) entry.models.set(canonicalJson(kept),kept);
    }
  }
  const cmp = (a:string,b:string) => a < b ? -1 : Number(a > b);
  const executions = [...grouped.values()].map(({row,files,models}) => {
    if (row.method === "replay") {
      const pairs = inputs.filter(i => i.role === "cassette" && (basename(i.path) === "_suite-index.json" || files.has(basename(i.path))))
        .map(i=>[basename(i.path),i.sha256] as const);
      const digest = replayCassetteDigest(pairs);
      if (digest) row.cassetteSha256 = digest;
    }
    if (models.size) row.models = [...models.values()].sort((a,b)=>cmp(a.role,b.role)||cmp(canonicalJson(a),canonicalJson(b)));
    return row;
  }).sort((a,b)=>a.caseIndex-b.caseIndex||cmp(a.method,b.method));
  const packRules = packRevisions && new Set(suite.cases.flatMap(item =>
    item.evidence.layer === "rule-pack" ? (item.evidence.findings ?? []).map(finding => finding.ruleId) : []));
  const ruleRevisions = rules.flatMap(rule => {
    if (rule.layer === "rule-pack") {
      const digest = packRevisions?.get(rule.id);
      return digest !== undefined && packRules?.has(rule.id) ? [{ ruleId: rule.id, rulePackSha256: digest }] : [];
    }
    let reference = lookupReportAuthority(rule.shortDescription) ?? (rule.helpUri ? lookupReportAuthority(rule.helpUri) : undefined);
    if (!reference && ["cts","rfc1","behave"].includes(rule.layer)) {
      const rfc = lookupReportAuthority("src/adapters/rfc1/schema.json");
      if (rule.name === "Appendix E") reference = rfc;
      else if (rule.name.startsWith("§") && rfc?.specVersion) reference = {specVersion:rfc.specVersion};
    }
    if (verifiedProfileSchema && rule.id === "skprofile/schema-conformance-violation") {
      const checked = inputs.find(i => i.role === "fixture" && resolve(i.path) === resolve(verifiedProfileSchema));
      if (checked) reference = {...reference,schemaSha256:checked.sha256};
    }
    return reference ? [{ruleId:rule.id,...reference}] : [];
  }).sort((a,b)=>cmp(a.ruleId,b.ruleId));
  return {inputId:identity.inputId,...producer,artifacts,
    ...(methods.size === 1 && {method:[...methods][0]}),
    ...(executions.length && {executions}), ...(ruleRevisions.length && {ruleRevisions})};
}
