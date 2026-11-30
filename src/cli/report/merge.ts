import { randomUUID } from "node:crypto";
import { constants, type BigIntStats } from "node:fs";
import { link, lstat, open, readdir, rename, unlink, type FileHandle } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { Command, Option } from "commander";
import { canonicalJson } from "../../core/canonical-json.js";
import { mergeReports, validateReport, type ReportMergeSource } from "../../core/report/index.js";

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

async function readJson(path: string, entry: BigIntStats): Promise<unknown> {
  const label = JSON.stringify(basename(path));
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

async function discover(root: string, output: string | undefined, prior: BigIntStats | undefined, io: MergeIo): Promise<ReportMergeSource[]> {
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
      const report = await readJson(path,entry);
      if (candidate(name,report)) {
        sources.push({filename:name, report});
        continue;
      }
    }
    io.errLine(`muster: report merge ignored ${JSON.stringify(name)}`);
  }
  return sources;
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

export function registerMergeCommand(program: Command, io: MergeIo, setExit: (code: number) => void, version: string): void {
  program.command("report").description("Work with versioned report files")
    .command("merge <dir>").description("Combine direct-child reports into one v1 envelope")
    .addOption(new Option("--report-format <format>", "output format").choices(["json"]).default("json"))
    .option("--output <name.json>", "write to a direct child of the report directory")
    .action(async (directory: string, options: {output?: string}) => {
      try { setExit(await mergeDirectory(directory,options.output,io,version)); }
      catch (error) {
        const ioCode = code(error);
        const reason = ioCode ? `filesystem error for ${JSON.stringify(basename(resolve(directory)))} (${ioCode})`
          : (error instanceof Error ? error.message : "merge failed");
        io.errLine(`muster: report merge: ${reason}`);
        setExit(2);
      }
    });
}
