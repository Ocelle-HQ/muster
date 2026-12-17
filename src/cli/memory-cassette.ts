import { readReportInputSync } from "../core/report/binding.js";
import { createHash, randomUUID } from "node:crypto";
import {
  closeSync, constants, fstatSync, linkSync, lstatSync, mkdirSync, mkdtempSync, openSync, readFileSync, readdirSync, statSync, type BigIntStats,
  renameSync, rmdirSync, unlinkSync, writeFileSync,
} from "node:fs";
import { domainToASCII } from "node:url";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { InvalidArgumentError, type Command } from "commander";
import { budgetClient, type RequestBudget } from "../core/behavioral/request-budget.js";
import type { ChatClient, EndpointConfig } from "../core/behavioral/types.js";
import {
  CassetteIntegrityError, CassetteMissError, computeExchangeDigest, computeRequestHash, isExchangeDigestFormatValid, makeCassetteClient, SCHEMA_VERSION, verifyExchangeDigest, type CassetteCaseFile, type CassetteExchange, type CassetteSuiteIndex,
} from "../core/cassette/index.js";
import { canonicalJson } from "../core/canonical-json.js";
import { resolveExecutionSource } from "../core/execution-source.js";
import {assertCassetteTargets, fileName, forceDescription, forceDiscipline, indexName} from "./cassette-publication.js";

export interface MemoryCassetteOptions {
  budget?: RequestBudget;
  cassette?: string;
  force?: boolean;
  record?: boolean;
  replay?: boolean;
  runs?: number;
}

export function registerMemoryCassette(command: Command, positiveInt: (value: string) => number): Command {
  return command.option("--cassette <dir>", "cassette directory for --record or --replay")
    .option("--record", "record behavioral exchanges into the cassette; with no eligible cases the command records nothing — memory, crosslayer and sop runs print one stderr diagnostic and preserve the verdict and exit code; memory-utilization run rejects an empty manifest as a usage error")
    .option("--replay", "replay behavioral exchanges without a live endpoint")
    .option("--force", forceDescription)
    .option("--runs <n>", "override behavioral runs; replay must match recorded counts", value => {
      const runs = positiveInt(value);
      if (!positive(runs)) throw new InvalidArgumentError("--runs must be a positive safe integer");
      return runs;
    });
}

export function validateMemoryCassette(opts: MemoryCassetteOptions): void {
  if (opts.runs !== undefined && !positive(opts.runs)) throw new Error("--runs must be a positive safe integer");
  if (opts.record && opts.replay) throw new Error("--record and --replay are mutually exclusive");
  if (opts.cassette?.trim() === "" || (opts.cassette !== undefined) !== Boolean(opts.record || opts.replay)) {
    throw new Error("--cassette <dir> requires exactly one of --record or --replay");
  }
  if (opts.force && !opts.record) throw new Error(forceDiscipline);
}

function optionalFile(path: string): unknown {
  let data: Buffer;
  try { data = readReportInputSync(path,"cassette"); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw new CassetteIntegrityError("io", `Cannot read cassette metadata: ${path}`);
  }
  try { return JSON.parse(new TextDecoder("utf-8", {fatal:true, ignoreBOM:true}).decode(data)); }
  catch { throw new CassetteIntegrityError("corrupt", `Invalid cassette JSON: ${path}`); }
}

const object = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const positive = (n: unknown): n is number => typeof n === "number" && Number.isSafeInteger(n) && n > 0;

/** Version errors name the failing surface's re-record invocation; this seam's
 *  loaders serve the memory family (memory / memory-utilization / crosslayer /
 *  sop runs), all of which record with `--record`. */
function versionError(got: unknown): CassetteIntegrityError {
  return new CassetteIntegrityError("version",
    `unsupported cassette schema version "${got}": expected "${SCHEMA_VERSION}"; this cassette predates digest support — re-record with the surface's --record (e.g. "memory run --record"; add --force for an existing directory)`);
}

function validateIds(ids: string[]): void {
  const seen = new Set([indexName]);
  for (const id of ids) {
    if (!id || seen.has(fileName(id))) throw new CassetteIntegrityError("shape", "Ambiguous cassette case identity");
    seen.add(fileName(id));
  }
}

function recordedCounts(directory: string): Map<string, number> {
  const data = optionalFile(join(directory, indexName));
  if (data === undefined) return new Map();
  if (!object(data)) throw new CassetteIntegrityError("shape", "Invalid cassette suite index");
  if (data.schemaVersion !== SCHEMA_VERSION) throw versionError(data.schemaVersion);
  if (typeof data.suiteId !== "string" || typeof data.recordedAt !== "string" || !Array.isArray(data.cases))
    throw new CassetteIntegrityError("shape", "Invalid cassette suite index");
  const counts = new Map<string, number>();
  const ids: string[] = [];
  for (const item of data.cases) {
    if (!object(item) || typeof item.id !== "string" || !positive(item.runs)) throw new CassetteIntegrityError("shape", "Invalid cassette case count");
    ids.push(item.id);
    counts.set(item.id, item.runs);
  }
  validateIds(ids);
  return counts;
}

/** M16 stores WHATWG URL.host, including non-DNS service names and an optional port. */
function validRecordedHost(value: string): boolean {
  const match = /^(\[[^\]]+\]|[^:]+)(?::([0-9]{1,5}))?$/.exec(value);
  if (!match) return false;
  const [, hostname = "", port] = match;
  if (port !== undefined && Number(port) > 65535) return false;
  // Comparing the complete component also rejects a path or other text dropped during parsing.
  return domainToASCII(hostname) === hostname.toLowerCase();
}

function isChatExchange(value: unknown): value is Extract<CassetteExchange, {kind:"chat"}> {
  if (!object(value) || value.kind !== "chat" || typeof value.response !== "string" || !positive(value.ordinal) ||
      !object(value.request) || !object(value.request.opts) || !Array.isArray(value.request.messages) ||
      !object(value.provenance) || typeof value.provenance.hostname !== "string" || typeof value.provenance.model !== "string") return false;
  const temperature = value.request.opts.temperature;
  if (temperature !== undefined && (typeof temperature !== "number" || !Number.isFinite(temperature))) return false;
  if (value.durationMs !== undefined && (typeof value.durationMs !== "number" || !Number.isFinite(value.durationMs))) return false;
  const messages = value.request.messages;
  if (!messages.every(m => object(m) && typeof m.role === "string" && ["system", "user", "assistant"].includes(m.role) && typeof m.content === "string")) return false;
  return value.requestHash === computeRequestHash({messages, opts:value.request.opts});
}

function loadExchanges(directory: string, id: string): CassetteExchange[] {
  const data = optionalFile(join(directory, fileName(id)));
  if (data === undefined) return [];
  if (!object(data)) throw new CassetteIntegrityError("shape", "Invalid cassette case metadata");
  if (data.schemaVersion !== SCHEMA_VERSION) throw versionError(data.schemaVersion);
  if (data.caseId !== id || !Array.isArray(data.exchanges)) throw new CassetteIntegrityError("shape", "Invalid cassette case metadata");
  const seen = new Set<string>();
  for (const item of data.exchanges) {
    if (!isChatExchange(item)) throw new CassetteIntegrityError("shape", "Invalid cassette chat exchange");
    if (!isExchangeDigestFormatValid(item.exchangeDigest)) throw new CassetteIntegrityError("shape", "Missing or malformed cassette exchange digest");
    const key = item.requestHash + ":" + item.ordinal;
    if (seen.has(key)) throw new CassetteIntegrityError("shape", "Duplicate cassette exchange ordinal");
    seen.add(key);
  }
  for (const [index, exchange] of (data.exchanges as CassetteExchange[]).entries()) {
    verifyExchangeDigest(exchange, { caseId: id, index });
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
    const original = fstatSync(fd, {bigint:true});
    requireIdentity(witness, original);
    const alias = lstatSync(join(parent, ".memory-case-probe-a-" + suffix), {bigint:true, throwIfNoEntry:false});
    if (alias && !sameFile(original, alias)) throw new Error("Ambiguous cassette case-sensitivity probe");
    return alias !== undefined;
  } finally {
    try { requireIdentity(witness, fstatSync(fd, {bigint:true})); unlinkSync(witness); }
    finally { closeSync(fd); }
  }
}

type RecordTargets = Map<string, BigIntStats | undefined>;

function recordTargets(directory: string, ids: string[], manifest: string, force: boolean): RecordTargets {
  inspectDirectory(directory);
  const names = [...ids.map(fileName), indexName];
  assertCassetteTargets(directory, names, force);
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
  return targets;
}

function endpointHref(value: string): string | undefined {
  try { return new URL(value).href; }
  catch { return undefined; }
}

function echoesEndpoint(text: string, configured: string): boolean {
  // Match URL tokens separately, including an endpoint nested in another URL's query.
  for (const fragment of text.split(/(?=https?:\/\/)/i)) {
    const token = /^https?:\/\/[^\s<>"`|]+/i.exec(fragment)?.[0];
    if (!token) continue;
    const href = endpointHref(token);
    if (href?.startsWith(configured) && /^[.,;:!?')}\]]*$/.test(href.slice(configured.length))) return true;
    // Surrounding prose can add punctuation even to a bare origin or an IPv6 literal.
    let end = token.length;
    while (end > 0 && ".,;:!?')}".includes(token.charAt(end - 1))) end--;
    if (end < token.length && endpointHref(token.slice(0, end)) === configured) return true;
  }
  return false;
}

function containsSecret(value: unknown, forbidden: string[], endpoint: string | undefined): boolean {
  if (typeof value === "string") {
    return forbidden.some(token => token.length > 0 && value.includes(token)) ||
      (endpoint !== undefined && echoesEndpoint(value, endpoint));
  }
  return value !== null && typeof value === "object" &&
    Object.values(value).some(item => containsSecret(item, forbidden, endpoint));
}

function filesystemOperation<T>(label: string, operation: () => T): T {
  try { return operation(); }
  catch (error) {
    if (object(error) && typeof error.code === "string") throw new Error("Cannot " + label);
    throw error;
  }
}

function identity(path: string) {
  return lstatSync(path, {bigint:true, throwIfNoEntry:false});
}

function matches(path: string, expected: BigIntStats): boolean {
  const actual = identity(path);
  return actual !== undefined && sameFile(actual, expected) && actual.birthtimeNs === expected.birthtimeNs;
}

function requireIdentity(path: string, expected: BigIntStats): void {
  if (!matches(path, expected)) throw new Error("Cassette publication entry changed");
}

const exclusive = constants.O_CREAT | constants.O_EXCL | constants.O_WRONLY | constants.O_NOFOLLOW;

interface StagedEntry {
  name: string;
  fd: number;
  written: BigIntStats;
  prior?: BigIntStats;
  keepBackup?: boolean;
  published?: boolean;
}

interface Publication {
  directory: string;
  stage: string;
  previous: string;
  entries: StagedEntry[];
  checkStage: () => void;
  checkLock: () => void;
}

function publishEntry(pub: Publication, data: CassetteCaseFile | CassetteSuiteIndex, targets: RecordTargets): void {
  pub.checkStage();
  pub.checkLock();
  const isCase = "caseId" in data;
  const name = isCase ? fileName(data.caseId) : indexName;
  const staged = join(pub.stage, name);
  const fd = openSync(staged, exclusive, 0o600);
  const entry: StagedEntry = {name, fd, written:fstatSync(fd, {bigint:true})};
  pub.entries.push(entry);
  // Stamp at the serialization choke point (data-model "Writer seams"): the
  // capped-behave publish path calls neither writeCassetteCase nor finish().
  if (isCase) for (const exchange of data.exchanges) exchange.exchangeDigest = computeExchangeDigest(exchange);
  writeFileSync(fd, canonicalJson(data));

  const destination = join(pub.directory, name);
  const saved = targets.get(name);
  pub.checkStage();
  pub.checkLock();
  requireIdentity(staged, entry.written);
  const current = targetStat(destination);
  if (current?.mtimeNs !== saved?.mtimeNs || (saved && !matches(destination, saved))) {
    throw new Error("Cassette destination changed during publication");
  }
  if (saved) {
    const backup = join(pub.previous, name);
    linkSync(destination, backup);
    requireIdentity(backup, saved);
    entry.prior = saved;
    requireIdentity(destination, saved);
    renameSync(staged, destination);
  } else {
    linkSync(staged, destination);
  }
  entry.published = true;
  requireIdentity(destination, entry.written);
}

function restoreEntries(pub: Publication): void {
  // Preserve a displaced prior file in previous/ when its destination is occupied by another owner.
  for (const entry of pub.entries.filter(item => item.published).reverse()) {
    entry.keepBackup = true;
    try {
      pub.checkStage();
      const destination = join(pub.directory, entry.name);
      const current = identity(destination);
      if (current && !matches(destination, entry.written)) continue;
      if (entry.prior) {
        const backup = join(pub.previous, entry.name);
        requireIdentity(backup, entry.prior);
        if (current) renameSync(backup, destination);
        else linkSync(backup, destination);
        requireIdentity(destination, entry.prior);
      } else if (current) unlinkSync(destination);
      entry.keepBackup = false;
    } catch { /* A displaced entry must not prevent restoration of independently owned entries. */ }
  }
}

function removeStagedFiles(pub: Publication): void {
  for (const entry of pub.entries) {
    pub.checkStage();
    const file = join(pub.stage, entry.name);
    if (matches(file, entry.written)) unlinkSync(file);
    const backup = join(pub.previous, entry.name);
    if (entry.prior && !entry.keepBackup && matches(backup, entry.prior)) unlinkSync(backup);
  }
}

// Directory cleanup is non-recursive so an unexpected child always survives.
function removeEmptyOwnedDirectory(path: string, id: BigIntStats): void {
  requireIdentity(path, id);
  if (readdirSync(path).length === 0) rmdirSync(path);
}

function publishLocked(directory: string, data: (CassetteCaseFile | CassetteSuiteIndex)[], targets: RecordTargets,
  checkRoot: () => void, checkLock: () => void, markCommitted: () => void): void {
  checkRoot();
  checkLock();
  const stage = mkdtempSync(join(directory, ".memory-cassette-stage-"));
  const stageId = lstatSync(stage, {bigint:true});
  const previous = join(stage, "previous");
  const entries: StagedEntry[] = [];
  const checkParent = () => { checkRoot(); requireIdentity(stage, stageId); };
  try {
    checkParent();
    mkdirSync(previous, {mode:0o700});
    const previousId = lstatSync(previous, {bigint:true});
    const checkStage = () => { checkParent(); requireIdentity(previous, previousId); };
    const pub: Publication = {directory, stage, previous, entries, checkStage, checkLock};
    try {
      for (const item of data) publishEntry(pub, item, targets);
      checkStage();
      checkLock();
      for (const entry of entries) {
        requireIdentity(join(directory, entry.name), entry.written);
        if (entry.prior) requireIdentity(join(previous, entry.name), entry.prior);
      }
      // Every case and the index are now verified at their public destinations.
      markCommitted();
    } catch (error) {
      restoreEntries(pub);
      throw error;
    } finally {
      removeStagedFiles(pub);
      checkParent();
      removeEmptyOwnedDirectory(previous, previousId);
    }
  } finally {
    try {
      checkRoot();
      removeEmptyOwnedDirectory(stage, stageId);
    } finally {
      for (const entry of entries) closeSync(entry.fd);
    }
  }
}

/** Serialize cooperating writers and pin each generated inode until publication or restoration completes. */
function publish(directory: string, files: CassetteCaseFile[], index: CassetteSuiteIndex, targets: RecordTargets,
  markCommitted: () => void): void {
  inspectDirectory(directory);
  mkdirSync(directory, {recursive:true});
  const root = lstatSync(directory, {bigint:true});
  const checkRoot = () => { inspectDirectory(directory); requireIdentity(directory, root); };
  const lock = join(directory, ".memory-cassette.lock");
  const lockFd = openSync(lock, exclusive, 0o600);
  try {
    const lockId = fstatSync(lockFd, {bigint:true});
    const checkLock = () => requireIdentity(lock, lockId);
    try { publishLocked(directory, [...files, index], targets, checkRoot, checkLock, markCommitted); }
    finally {
      checkRoot();
      checkLock();
      unlinkSync(lock);
    }
  } finally { closeSync(lockFd); }
}

/** The publisher returned by prepareCappedBehaveRecording: publishes staged case files and the suite index. */
export type CappedBehaveRecording = (files: CassetteCaseFile[], index: CassetteSuiteIndex, warn: (message: string) => void) => void;

/** Capped behave recording: refuses existing targets unless --force. */
export function prepareCappedBehaveRecording(directory: string, ids: string[], manifest: string, force: boolean): CappedBehaveRecording {
  validateIds(ids);
  const targets = recordTargets(directory, ids, manifest, force);
  return (files: CassetteCaseFile[], index: CassetteSuiteIndex, warn: (message: string) => void) => {
    let committed = false;
    try {
      filesystemOperation("publish cassette", () => publish(directory, files, index, targets, () => {committed = true;}));
    } catch (error) {
      if (!committed) throw error;
      warn("muster: cassette recorded, but cleanup of temporary files or the recording lock was incomplete");
    }
  };
}

/** Validate read-only enrollment metadata without constructing a replay client or consuming an exchange. */
export function readMemoryReplay(directory: string, ids: string[], override?: number) {
  validateIds(ids);
  const counts = recordedCounts(directory);
  validateIds([...new Set([...counts.keys(), ...ids])]);
  const exchanges = new Map<string, CassetteExchange[]>();
  for (const id of ids) {
    const recorded = counts.get(id);
    if (recorded !== undefined && override !== undefined && recorded !== override) {
      throw new Error("--runs conflicts with recorded cassette case count");
    }
    exchanges.set(id, loadExchanges(directory, id));
  }
  return {counts, exchanges};
}

export function recordedSessionProvenance(records: readonly CassetteExchange[]): CassetteExchange["provenance"] | undefined {
  const source = records[0]?.provenance;
  if (!source) return undefined;
  if (!validRecordedHost(source.hostname) ||
      records.some(record => record.provenance.hostname !== source.hostname || record.provenance.model !== source.model)) {
    throw new CassetteIntegrityError("shape", "Invalid or inconsistent recorded case provenance");
  }
  return {hostname:source.hostname, model:source.model};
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
      const tape = readMemoryReplay(this.directory, ids, opts.runs);
      this.counts = tape.counts;
      this.exchanges = tape.exchanges;
    } else {
      if (opts.record) {
        const suiteId = filesystemOperation("identify cassette input", () => recordSuiteId(input.layer, input.manifest));
        this.suiteId = suiteId;
        this.targets = filesystemOperation("inspect cassette targets", () => recordTargets(this.directory, ids, input.manifest, opts.force === true));
      }
      const live = source();
      this.source = opts.budget ? {...live, client: budgetClient(live.client, opts.budget)} : live;
    }
  }

  recordedProvenance(id: string): CassetteExchange["provenance"] | undefined {
    const records = this.exchanges.get(id) ?? [];
    return recordedSessionProvenance(records);
  }

  hasRecorded(): boolean { return this.recorded.length > 0; }

  start = (id: string, declared: number): MemoryCaseSession => {
    const runs = this.counts.get(id) ?? this.opts.runs ?? declared;
    if (!positive(runs)) throw new Error("Cassette run count must be a positive safe integer");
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

  finish(warn?: (message: string) => void): void {
    if (!this.suiteId || !this.targets || !this.source) return;
    // BD-004: an empty recording publishes nothing (mirrors the heartbeat tape no-op).
    if (this.recorded.length === 0) return;
    const files = this.recorded.map(({id}) => ({schemaVersion:SCHEMA_VERSION, caseId:id, exchanges:this.exchanges.get(id)!}));
    // Stamp at the serialization choke point (data-model "Writer seams"):
    // in place, before publishEntry serializes; idempotent.
    for (const file of files) for (const exchange of file.exchanges) exchange.exchangeDigest = computeExchangeDigest(exchange);
    const index = {schemaVersion:SCHEMA_VERSION, suiteId:this.suiteId, recordedAt:new Date().toISOString(), cases:this.recorded};
    const {baseUrl, apiKeyEnv} = this.source.endpoint;
    const normalized = endpointHref(baseUrl);
    const forbidden = [baseUrl, normalized ?? "", process.env[apiKeyEnv] ?? ""];
    if (containsSecret([files, index], forbidden, normalized)) throw new Error("Unsafe cassette content; recording was not published");
    const targets = this.targets;
    let committed = false;
    try {
      filesystemOperation("publish cassette", () => publish(this.directory, files, index, targets, () => { committed = true; }));
    } catch (error) {
      if (!committed) throw error;
      warn?.("muster: cassette recorded, but cleanup of temporary files or the recording lock was incomplete");
    }
  }
}
