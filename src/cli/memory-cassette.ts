import { createHash, randomUUID } from "node:crypto";
import {
  closeSync, constants, linkSync, lstatSync, mkdirSync, mkdtempSync, openSync, readFileSync, readdirSync, statSync, type BigIntStats,
  renameSync, rmSync, unlinkSync,
} from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import type { Command } from "commander";
import type { ChatClient, EndpointConfig } from "../core/behavioral/types.js";
import {
  CassetteMissError, computeRequestHash, makeCassetteClient, SCHEMA_VERSION, writeCassetteCase,
  writeCassetteSuiteIndex, type CassetteCaseFile, type CassetteExchange, type CassetteSuiteIndex,
} from "../core/cassette/index.js";
import { resolveExecutionSource } from "../core/execution-source.js";

export interface MemoryCassetteOptions {
  cassette?: string;
  record?: boolean;
  replay?: boolean;
  runs?: number;
}

export function registerMemoryCassette(command: Command, positiveInt: (value: string) => number): Command {
  return command.option("--cassette <dir>", "cassette directory for --record or --replay")
    .option("--record", "record behavioral exchanges into the cassette")
    .option("--replay", "replay behavioral exchanges without a live endpoint")
    .option("--runs <n>", "override behavioral runs; replay must match recorded counts", positiveInt);
}

export function validateMemoryCassette(opts: MemoryCassetteOptions): void {
  if (opts.record && opts.replay) throw new Error("--record and --replay are mutually exclusive");
  if (opts.cassette?.trim() === "" || (opts.cassette !== undefined) !== Boolean(opts.record || opts.replay)) {
    throw new Error("--cassette <dir> requires exactly one of --record or --replay");
  }
}

const indexName = "_suite-index.json";
const fileName = (id: string) => id.replace(/[^A-Za-z0-9._-]/g, "_") + ".json";

function optionalFile(path: string): unknown {
  let data: string;
  try { data = readFileSync(path, "utf8"); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw new Error("Cannot read cassette metadata");
  }
  try { return JSON.parse(data); }
  catch { throw new Error("Invalid cassette JSON"); }
}

const object = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const positive = (n: unknown): n is number => typeof n === "number" && Number.isSafeInteger(n) && n > 0;

function validateIds(ids: string[]): void {
  const seen = new Set([indexName]);
  for (const id of ids) {
    if (!id || seen.has(fileName(id))) throw new Error("Ambiguous cassette case identity");
    seen.add(fileName(id));
  }
}

function recordedCounts(directory: string, expectedSuite?: string): Map<string, number> {
  const data = optionalFile(join(directory, indexName));
  if (data === undefined) return new Map();
  if (!object(data) || data.schemaVersion !== SCHEMA_VERSION || typeof data.suiteId !== "string" ||
      typeof data.recordedAt !== "string" || !Array.isArray(data.cases)) throw new Error("Invalid cassette suite index");
  if (expectedSuite !== undefined && data.suiteId !== expectedSuite) throw new Error("Cassette belongs to another suite");
  const counts = new Map<string, number>();
  const ids: string[] = [];
  for (const item of data.cases) {
    if (!object(item) || typeof item.id !== "string" || !positive(item.runs)) throw new Error("Invalid cassette case count");
    ids.push(item.id);
    counts.set(item.id, item.runs);
  }
  validateIds(ids);
  return counts;
}

function isChatExchange(value: unknown): value is Extract<CassetteExchange, {kind:"chat"}> {
  if (!object(value) || value.kind !== "chat" || typeof value.response !== "string" || !positive(value.ordinal) ||
      !object(value.request) || !object(value.request.opts) || !Array.isArray(value.request.messages) ||
      !object(value.provenance) || typeof value.provenance.hostname !== "string" || typeof value.provenance.model !== "string") return false;
  const temperature = value.request.opts.temperature;
  if (temperature !== undefined && (typeof temperature !== "number" || !Number.isFinite(temperature))) return false;
  if (value.durationMs !== undefined && (typeof value.durationMs !== "number" || !Number.isFinite(value.durationMs))) return false;
  const messages = value.request.messages;
  if (!messages.every(m => object(m) && ["system", "user", "assistant"].includes(String(m.role)) && typeof m.content === "string")) return false;
  return value.requestHash === computeRequestHash({messages, opts:value.request.opts});
}

function loadExchanges(directory: string, id: string): CassetteExchange[] {
  const data = optionalFile(join(directory, fileName(id)));
  if (data === undefined) return [];
  if (!object(data) || data.schemaVersion !== SCHEMA_VERSION || data.caseId !== id || !Array.isArray(data.exchanges)) {
    throw new Error("Invalid cassette case metadata");
  }
  const seen = new Set<string>();
  for (const item of data.exchanges) {
    if (!isChatExchange(item)) throw new Error("Invalid cassette chat exchange");
    const key = item.requestHash + ":" + item.ordinal;
    if (seen.has(key)) throw new Error("Duplicate cassette exchange ordinal");
    seen.add(key);
  }
  return data.exchanges;
}

function inspectDirectory(directory: string): void {
  const parent = dirname(directory);
  if (directory !== parent) inspectDirectory(parent);
  const stat = lstatSync(directory, {throwIfNoEntry:false});
  if (stat && !stat.isDirectory()) throw new Error("Unsafe cassette directory");
}

function targetStat(path: string) {
  const stat = lstatSync(path, {throwIfNoEntry:false, bigint:true});
  if (stat && !stat.isFile()) throw new Error("Unsafe cassette publication target");
  return stat;
}

/** Project paths remain portable. For an external input, bind its name and content. */
function recordSuiteId(layer: string, manifest: string): string {
  const local = relative(process.cwd(), resolve(manifest));
  const outside = isAbsolute(local) || local === ".." || local.startsWith(".." + sep);
  const hash = createHash("sha256");
  if (outside) hash.update("external\0").update(basename(manifest)).update("\0").update(readFileSync(manifest));
  else hash.update("project\0").update(local.split(sep).join("/"));
  return layer + ":" + hash.digest("hex");
}

function sameFile(a: BigIntStats, b: BigIntStats): boolean {
  return a.dev === b.dev && a.ino === b.ino;
}

/** Check the actual target volume. Missing directories inherit their nearest parent's behavior. */
function foldsCase(directory: string): boolean {
  let parent = directory;
  while (!lstatSync(parent, {throwIfNoEntry:false})) parent = dirname(parent);
  const entries = new Set(readdirSync(parent));
  for (const name of entries) {
    const changed = name.replace(/[A-Za-z]/, c => c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase());
    if (name === changed) continue;
    if (entries.has(changed)) return false;
    const original = lstatSync(join(parent, name), {bigint:true});
    const alias = lstatSync(join(parent, changed), {bigint:true, throwIfNoEntry:false});
    if (alias && !sameFile(original, alias)) throw new Error("Cannot establish native cassette name identity");
    return alias !== undefined;
  }
  const suffix = randomUUID();
  const witness = join(parent, ".memory-case-probe-A-" + suffix);
  const fd = openSync(witness, constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW | constants.O_WRONLY, 0o600);
  try {
    const original = lstatSync(witness, {bigint:true});
    const alias = lstatSync(join(parent, ".memory-case-probe-a-" + suffix), {bigint:true, throwIfNoEntry:false});
    if (alias && !sameFile(original, alias)) throw new Error("Ambiguous cassette case-sensitivity probe");
    return alias !== undefined;
  } finally {
    closeSync(fd);
    unlinkSync(witness);
  }
}

type RecordTargets = Map<string, BigIntStats | undefined>;

function recordTargets(directory: string, ids: string[], suiteId: string, manifest: string): RecordTargets {
  inspectDirectory(directory);
  const names = [...ids.map(fileName), indexName];
  if (new Set(names.map(name => name.toLowerCase())).size !== names.length && foldsCase(directory)) {
    throw new Error("Cassette names alias on this filesystem");
  }
  const source = statSync(manifest, {bigint:true});
  const targets: RecordTargets = new Map();
  const files = new Set<string>();
  for (const name of names) {
    const stat = targetStat(join(directory, name));
    targets.set(name, stat);
    if (!stat) continue;
    const identity = stat.dev + ":" + stat.ino;
    if (sameFile(stat, source) || files.has(identity)) throw new Error("Cassette destination aliases another input or target");
    files.add(identity);
  }
  const prior = recordedCounts(directory, suiteId);
  for (const id of ids) {
    if (!targets.get(fileName(id))) continue;
    if (!prior.has(id)) throw new Error("Existing file is not owned by this cassette suite");
    loadExchanges(directory, id);
  }
  return targets;
}

function containsSecret(value: unknown, forbidden: string[]): boolean {
  if (typeof value === "string") return forbidden.some(token => token.length > 0 && value.includes(token));
  return value !== null && typeof value === "object" &&
    Object.values(value).some(item => containsSecret(item, forbidden));
}

/** Commit an entire suite to cooperating writers; a failed replacement restores earlier file versions. */
function publish(directory: string, files: CassetteCaseFile[], index: CassetteSuiteIndex, targets: RecordTargets): void {
  const names = [...files.map(file => fileName(file.caseId)), indexName];
  inspectDirectory(directory);
  mkdirSync(directory, {recursive:true});
  const snapshots = names.map(name => targets.get(name));
  const lock = join(directory, ".memory-cassette.lock");
  const fd = openSync(lock, constants.O_CREAT | constants.O_EXCL | constants.O_WRONLY | constants.O_NOFOLLOW, 0o600);
  let stage: string | undefined;
  let published = 0;
  try {
    stage = mkdtempSync(join(directory, ".memory-cassette-stage-"));
    const backup = join(stage, "previous");
    mkdirSync(backup);
    for (const file of files) writeCassetteCase(stage, file);
    writeCassetteSuiteIndex(stage, index);
    for (const [i, name] of names.entries()) {
      inspectDirectory(directory);
      const destination = join(directory, name);
      const current = targetStat(destination);
      const saved = snapshots[i];
      if (saved?.ino !== current?.ino || saved?.dev !== current?.dev || saved?.mtimeNs !== current?.mtimeNs) {
        throw new Error("Cassette destination changed during publication");
      }
      if (current) {
        linkSync(destination, join(backup, name));
        renameSync(join(stage, name), destination);
      } else {
        // Atomically publish an absent destination without replacing an intervening file.
        linkSync(join(stage, name), destination);
      }
      published++;
    }
  } catch (error) {
    for (let i = published - 1; i >= 0 && stage; i--) {
      const name = names[i];
      const destination = join(directory, name);
      if (snapshots[i]) renameSync(join(stage, "previous", name), destination);
      else unlinkSync(destination);
    }
    throw error;
  } finally {
    try { if (stage) rmSync(stage, {recursive:true, force:true}); }
    finally { closeSync(fd); unlinkSync(lock); }
  }
}

export type StaleLookup = Pick<CassetteMissError, "caseId" | "kind" | "ordinal" | "requestHash">;

export interface MemoryCaseSession {
  client: ChatClient;
  runs: number;
  staleExchanges: StaleLookup[];
}

interface Source {
  endpoint: EndpointConfig;
  client: ChatClient;
}

/** A single command invocation; prepare all replay metadata before dispatching any cases. */
export class MemoryCassette {
  private readonly counts = new Map<string, number>();
  private readonly exchanges = new Map<string, CassetteExchange[]>();
  private readonly recorded: CassetteSuiteIndex["cases"] = [];
  private readonly directory: string;
  private readonly source?: Source;
  readonly replayed: boolean;
  private readonly suiteId?: string;
  private readonly targets?: RecordTargets;

  constructor(private readonly opts: MemoryCassetteOptions, ids: string[], input: {layer: string; manifest: string}, source: () => Source) {
    validateMemoryCassette(opts);
    this.directory = resolve(opts.cassette ?? ".");
    this.replayed = resolveExecutionSource({cassetteReplayConfigured:opts.replay}).source === "cassette";
    if (opts.cassette) validateIds(ids);
    if (this.replayed) {
      this.counts = recordedCounts(this.directory);
      validateIds([...new Set([...this.counts.keys(), ...ids])]);
      for (const id of ids) {
        const count = this.counts.get(id);
        if (count !== undefined && opts.runs !== undefined && opts.runs !== count) {
          throw new Error("--runs conflicts with recorded cassette case count");
        }
        this.exchanges.set(id, loadExchanges(this.directory, id));
      }
    } else {
      if (opts.record) {
        this.suiteId = recordSuiteId(input.layer, input.manifest);
        this.targets = recordTargets(this.directory, ids, this.suiteId, input.manifest);
      }
      this.source = source();
    }
  }

  start = (id: string, declared: number): MemoryCaseSession => {
    const runs = this.counts.get(id) ?? this.opts.runs ?? declared;
    const staleExchanges: StaleLookup[] = [];
    if (this.replayed) {
      const inert: ChatClient = {chat:async () => { throw new Error("Unexpected cassette transport"); }};
      const replay = makeCassetteClient(inert, {mode:"replay", caseId:id, replaySource:this.exchanges.get(id) ?? []});
      const client: ChatClient = { chat: async (messages, options) => {
        try { return await replay.chat(messages, options); }
        catch (error) {
          if (error instanceof CassetteMissError) {
            const {caseId, kind, ordinal, requestHash} = error;
            staleExchanges.push({caseId, kind, ordinal, requestHash});
          }
          throw error;
        }
      }};
      return {client, runs, staleExchanges};
    }
    if (!this.source) throw new Error("Memory run requires an execution source");
    if (!this.opts.record) return {client:this.source.client, runs, staleExchanges};
    const sink: CassetteExchange[] = [];
    this.exchanges.set(id, sink);
    this.recorded.push({id, runs});
    return {client:makeCassetteClient(this.source.client, {mode:"record", caseId:id, recordSink:sink, endpoint:this.source.endpoint}), runs, staleExchanges};
  };

  finish(): void {
    if (!this.suiteId || !this.targets || !this.source) return;
    const files = this.recorded.map(({id}) => ({schemaVersion:SCHEMA_VERSION, caseId:id, exchanges:this.exchanges.get(id)!}));
    const index = {schemaVersion:SCHEMA_VERSION, suiteId:this.suiteId, recordedAt:new Date().toISOString(), cases:this.recorded};
    const {baseUrl, apiKeyEnv} = this.source.endpoint;
    const forbidden = [baseUrl, process.env[apiKeyEnv] ?? ""];
    if (containsSecret([files, index], forbidden)) throw new Error("Unsafe cassette content; recording was not published");
    publish(this.directory, files, index, this.targets);
  }
}
