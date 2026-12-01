import { randomUUID } from "node:crypto";
import { constants, type BigIntStats } from "node:fs";
import { link, lstat, open, readdir, rename, unlink, type FileHandle } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { Command, Option } from "commander";
import { canonicalJson } from "../../core/canonical-json.js";
import { mergeReports, renderJUnit, renderSARIF, validateReport, type ReportMergeSource, type ReportV1 } from "../../core/report/index.js";

import { ensureReportDirectory } from "./writer.js";

interface MergeIo {
  out(text: string): void;
  errLine(text: string): void;
}

function code(error: unknown): string | undefined {
  if (error instanceof Error && "code" in error && typeof error.code === "string") return error.code;
  return undefined;
}

function sameFile(a: BigIntStats, b: BigIntStats): boolean {
  return a.dev === b.dev && a.ino === b.ino;
}

function unchanged(a: BigIntStats, b: BigIntStats | undefined): boolean {
  return b !== undefined && sameFile(a,b) && a.nlink === b.nlink && a.size === b.size &&
    a.mtimeNs === b.mtimeNs && a.ctimeNs === b.ctimeNs;
}

async function inspect(path: string): Promise<BigIntStats | undefined> {
  try { return await lstat(path, {bigint:true}); }
  catch (error) { if (code(error) === "ENOENT") return undefined; throw error; }
}

async function readJson(path: string, entry: BigIntStats, label = JSON.stringify(basename(path))): Promise<unknown> {
  if (!constants.O_NOFOLLOW) throw new Error("no-follow input reads are unavailable");
  let handle: FileHandle | undefined;
  try {
    handle = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    const opened = await handle.stat({bigint:true});
    if (!opened.isFile() || !unchanged(entry,opened)) throw new Error(`input changed: ${label}`);
    const bytes = await handle.readFile();
    if (!unchanged(opened, await handle.stat({bigint:true}))) throw new Error(`input changed: ${label}`);
    let decoded: string;
    try { decoded = new TextDecoder("utf-8",{fatal:true,ignoreBOM:true}).decode(bytes); }
    catch { throw new Error(`invalid UTF-8 in ${label}`); }
    try { return JSON.parse(decoded) as unknown; }
    catch { throw new Error(`invalid JSON in ${label}`); }
  } catch (error) {
    if (code(error)) throw new Error(`cannot read ${label} (${code(error)})`);
    throw error;
  } finally { await handle?.close(); }
}

const reportFields = ["schemaVersion","toolVersion","command","inputId","suites","rules","counts"];

function candidate(name: string, value: unknown): boolean {
  if (/-[a-f0-9]{64}\.json$/.test(name)) return true;
  return typeof value === "object" && value !== null && reportFields.some(field => Object.hasOwn(value,field));
}

async function discover(root: string, output: string | undefined, prior: BigIntStats | undefined, io: MergeIo, command = "merge", displayName: (name:string) => string = JSON.stringify): Promise<ReportMergeSource[]> {
  const sources: ReportMergeSource[] = [];
  const names = await readdir(root);
  names.sort((left, right) => {
    if (left < right) return -1;
    if (left > right) return 1;
    return 0;
  });
  for (const name of names) {
    if (name === output || (name.startsWith(".") && /\.(?:tmp|lock)$/.test(name))) continue;
    const path = join(root,name);
    const entry = await lstat(path, {bigint:true});
    if (prior && sameFile(prior,entry)) continue;
    if (entry.isFile() && name.endsWith(".json")) {
      const report = await readJson(path,entry,displayName(name));
      if (candidate(name,report)) {
        sources.push({filename:name, report});
        continue;
      }
    }
    io.errLine(`muster: report ${command} ignored ${displayName(name)}`);
  }
  return sources;
}

/** Read-only snapshot for offline comparisons; use merge's direct-child discovery policy. */
export async function readReportDiffInput(input: string, io: MergeIo, displayName: (name:string) => string): Promise<ReportV1[]> {
  const path = resolve(input);
  const initial = await lstat(path, {bigint:true});
  let sources: ReportMergeSource[];
  if (initial.isDirectory()) {
    sources = await discover(path, undefined, undefined, io, "diff", displayName);
    if (!sameFile(initial, await lstat(path, {bigint:true}))) throw new Error("input directory changed");
  } else if (initial.isFile()) {
    sources = [{filename:basename(path),report:await readJson(path,initial,displayName(basename(path)))}];
  } else throw new Error("input must be a regular report file or directory");
  if (!sources.length) throw new Error("no reports in input directory");
  return sources.map(({report,filename}) => {
    const validation = validateReport(report);
    if (!validation.valid) {
      const details = validation.issues.map(issue => (issue.path || "/") + " " + issue.message);
      throw new Error(`invalid report ${displayName(filename)}: ${details.join("; ")}`);
    }
    return report as ReportV1;
  });
}

async function priorOutput(destination: string): Promise<BigIntStats | undefined> {
  const existing = await inspect(destination);
  if (!existing) return undefined;
  if (!existing.isFile() || existing.nlink !== 1n) throw new Error("output must be an unaliased regular file");
  const value = await readJson(destination,existing);
  if (typeof value !== "object" || value === null || !("command" in value) || value.command !== "report merge" ||
      !("inputId" in value) || typeof value.inputId !== "string" || !/^merge:[a-f0-9]{64}$/.test(value.inputId) ||
      !validateReport(value).valid) {
    throw new Error(`refusing to overwrite unrelated output ${JSON.stringify(basename(destination))}`);
  }
  return existing;
}

async function releaseOwned(path: string, handle: FileHandle): Promise<void> {
  try {
    const entry = await inspect(path);
    if (entry && sameFile(await handle.stat({bigint:true}),entry)) await unlink(path);
  } finally { await handle.close(); }
}

async function cleanup(path: string, handle: FileHandle, published: boolean, kind: string, io: MergeIo): Promise<void> {
  try { await releaseOwned(path,handle); }
  catch (error) {
    if (!published) throw error;
    io.errLine(`muster: report merge: report published; ${kind} cleanup failed`);
  }
}

async function publish(destination: string, prior: BigIntStats | undefined, bytes: string, io: MergeIo): Promise<void> {
  const temporary = join(dirname(destination), `.${randomUUID()}.tmp`);
  const handle = await open(temporary,"wx",0o600);
  let published = false;
  try {
    await handle.writeFile(bytes,"utf8");
    if (!unchanged(await handle.stat({bigint:true}),await inspect(temporary))) throw new Error("temporary output changed");
    if (prior) {
      if (!unchanged(prior,await inspect(destination))) throw new Error("output changed before publication");
      await rename(temporary,destination);
    } else {
      await link(temporary,destination);
    }
    published = true;
  } finally { await cleanup(temporary,handle,published,"temporary file",io); }
}

async function mergeDirectory(directory: string, output: string | undefined, io: MergeIo, version: string) {
  if (output !== undefined && !/^[a-zA-Z0-9][a-zA-Z0-9._-]*\.json$/.test(output)) {
    throw new Error("--output must be a direct-child JSON filename");
  }
  const root = resolve(directory);
  const initial = await lstat(root,{bigint:true});
  if (!initial.isDirectory()) throw new Error("input must be a real directory");
  const destination = output === undefined ? undefined : join(root,output);
  const lockPath = join(root,`.${output}.lock`);
  const lock = destination === undefined ? undefined : await open(lockPath,"wx",0o600);
  let published = false;
  try {
    const prior = destination === undefined ? undefined : await priorOutput(destination);
    const report = mergeReports(await discover(root,output,prior,io),version);
    const bytes = canonicalJson(report);
    if (!sameFile(initial,await lstat(root,{bigint:true}))) throw new Error("input directory changed");
    if (destination === undefined) io.out(bytes);
    else {
      await publish(destination,prior,bytes,io);
      published = true;
    }
    return report.exitCode;
  } finally {
    if (lock) await cleanup(lockPath,lock,published,"lock",io);
  }
}

interface MergeOptions {
  reportFormat: "json" | "junit" | "sarif";
  output?: string;
  report?: string;
}

async function publishProjection(label: string, directory: string, directoryIdentity: BigIntStats, name: string, bytes: string, io: MergeIo) {
  const destination = join(directory, name);
  const lockPath = join(directory, `.${name}.lock`);
  const lock = await open(lockPath, "wx", 0o600);
  let published = false;
  try {
    if (await inspect(destination)) {
      throw new Error(`refusing to overwrite ${label} output ${JSON.stringify(name)}`);
    }
    if (!sameFile(directoryIdentity, await lstat(directory, {bigint:true}))) {
      throw new Error(`${label} output directory changed`);
    }
    await publish(destination, undefined, bytes, io);
    published = true;
  } finally {
    await cleanup(lockPath, lock, published, "lock", io);
  }
}

async function mergeProjection(directory: string, {output, report: sideDirectory, reportFormat}: MergeOptions, io: MergeIo, version: string) {
  if (sideDirectory !== undefined && (sideDirectory.trim() === "" || output !== undefined)) {
    throw new Error("--report requires a nonempty directory and cannot be combined with --output");
  }
  const isSarif = reportFormat === "sarif";
  const label = isSarif ? "SARIF" : "JUnit";
  const suffix = isSarif ? ".sarif" : ".junit.xml";
  if (output !== undefined && (!/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/u.test(output) || !output.endsWith(suffix))) {
    throw new Error(`--output must be a direct-child ${suffix} filename`);
  }

  const root = resolve(directory);
  const initial = await lstat(root, {bigint:true});
  if (!initial.isDirectory()) throw new Error("input must be a real directory");
  const target = sideDirectory !== undefined ? resolve(sideDirectory) : output !== undefined ? root : undefined;
  let targetIdentity: BigIntStats | undefined;
  if (target !== undefined) {
    await ensureReportDirectory(target);
    targetIdentity = await lstat(target, {bigint:true});
    if (!targetIdentity.isDirectory()) throw new Error(`${label} output must be a real directory`);
  }

  const report = mergeReports(await discover(root, output, undefined, io), version);
  const bytes = isSarif ? renderSARIF(report) : renderJUnit(report);
  if (!sameFile(initial, await lstat(root, {bigint:true}))) throw new Error("input directory changed");
  if (target === undefined || targetIdentity === undefined) {
    io.out(bytes);
  } else {
    const name = output ?? `report-merge-${report.inputId.slice("merge:".length)}${suffix}`;
    await publishProjection(label, target, targetIdentity, name, bytes, io);
  }
  return report.exitCode;
}

export function registerMergeCommand(group: Command, io: MergeIo, setExit: (code: number) => void, version: string): void {
  group.command("merge <dir>").description("Combine direct-child reports into one v1 envelope")
    .addOption(new Option("--report-format <format>", "json envelope, junit status or sarif static findings projection").choices(["json", "junit", "sarif"]).default("json"))
    .option("--output <filename>", "write to a direct child of the report directory (.json, .junit.xml or .sarif)")
    .option("--report <dir>", "write a deterministic side file with --report-format junit or sarif")
    .action(async (directory: string, options: MergeOptions) => {
      try {
        if (options.reportFormat !== "json") {
          setExit(await mergeProjection(directory, options, io, version));
        } else {
          if (options.report !== undefined) throw new Error("--report requires --report-format junit or sarif");
          setExit(await mergeDirectory(directory,options.output,io,version));
        }
      } catch (error) {
        const ioCode = code(error);
        const reason = ioCode ? `filesystem error for ${JSON.stringify(basename(resolve(directory)))} (${ioCode})`
          : (error instanceof Error ? error.message : "merge failed");
        io.errLine(`muster: report merge: ${reason}`);
        setExit(2);
      }
    });
}
